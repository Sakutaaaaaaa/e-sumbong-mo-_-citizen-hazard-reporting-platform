import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import {
  findAllUsers,
  findUserById,
  createUserRecord,
  updateUserRecord,
  deleteUserRecord,
  authenticateUserAccount,
  normalizeRole,
} from '../models/userModel.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseIdParam(rawId: string | string[] | undefined): string | null {
  if (typeof rawId !== 'string') return null;
  const trimmed = rawId.trim();
  if (/^\d+$/.test(trimmed) && Number.parseInt(trimmed, 10) > 0) return trimmed;
  if (mongoose.Types.ObjectId.isValid(trimmed)) return trimmed;
  return null;
}

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;
}

export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    if (role && !normalizeRole(role)) {
      res.status(400).json({
        success: false,
        error: 'Invalid role filter. Allowed values: citizen, admin.',
      });
      return;
    }

    const users = await findAllUsers({ role, search });
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (err) {
    next(err);
  }
}

export async function getAdmins(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const admins = await findAllUsers({ role: 'admin' });
    res.status(200).json({ success: true, count: admins.length, data: admins });
  } catch (err) {
    next(err);
  }
}

export async function getCitizens(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const citizens = await findAllUsers({ role: 'citizen' });
    res.status(200).json({ success: true, count: citizens.length, data: citizens });
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, error: 'Invalid user ID.' });
      return;
    }

    const user = await findUserById(id);
    if (!user) {
      res.status(404).json({ success: false, error: `Account with ID ${id} was not found.` });
      return;
    }

    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = normalizeRole(typeof body.role === 'string' ? body.role : 'citizen');

    const errors: string[] = [];
    if (!name || name.length < 3) errors.push('name is required (min 3 characters).');
    if (!email || !EMAIL_REGEX.test(email)) errors.push('A valid email address is required.');
    if (!password || password.length < 6) errors.push('password is required (min 6 characters).');
    if (!role) errors.push('Invalid role. Allowed values: citizen, admin.');

    if (errors.length > 0) {
      res.status(400).json({ success: false, error: errors.join(' '), details: errors });
      return;
    }

    const created = await createUserRecord({
      name,
      email,
      password,
      role: role!,
      phone: typeof body.phone === 'string' ? body.phone : undefined,
      barangay: typeof body.barangay === 'string' ? body.barangay : undefined,
      department: typeof body.department === 'string' ? body.department : undefined,
      staffId: typeof body.staffId === 'string' ? body.staffId : undefined,
      positionTitle: typeof body.positionTitle === 'string' ? body.positionTitle : undefined,
    });

    res.status(201).json({
      success: true,
      message: `${created.role === 'admin' ? 'Admin' : 'Citizen'} account created successfully.`,
      data: created,
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      return;
    }
    next(err);
  }
}

export async function loginUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier =
      typeof body.identifier === 'string'
        ? body.identifier.trim()
        : typeof body.email === 'string'
          ? body.email.trim()
          : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const expectedRole =
      typeof body.role === 'string' ? normalizeRole(body.role) ?? undefined : undefined;

    if (!identifier || !password) {
      res.status(400).json({
        success: false,
        error: 'email (or staffId/identifier) and password are required.',
      });
      return;
    }

    const user = await authenticateUserAccount(identifier, password, expectedRole);
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials or account role mismatch.',
      });
      return;
    }

    res.status(200).json({ success: true, message: `Logged in as ${user.role}.`, data: user });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, error: 'Invalid user ID.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (Object.keys(body).length === 0) {
      res.status(400).json({
        success: false,
        error: 'Request body must include at least one field to update.',
      });
      return;
    }

    const errors: string[] = [];
    if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim().length < 3)) {
      errors.push('name must be at least 3 characters.');
    }
    if (
      body.email !== undefined &&
      (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim()))
    ) {
      errors.push('email must be a valid email address.');
    }
    if (body.password !== undefined && (typeof body.password !== 'string' || body.password.length < 6)) {
      errors.push('password must be at least 6 characters.');
    }
    if (body.role !== undefined && !normalizeRole(String(body.role))) {
      errors.push('Invalid role. Allowed values: citizen, admin.');
    }

    if (errors.length > 0) {
      res.status(400).json({ success: false, error: errors.join(' '), details: errors });
      return;
    }

    const updated = await updateUserRecord(id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      email: typeof body.email === 'string' ? body.email : undefined,
      password: typeof body.password === 'string' ? body.password : undefined,
      phone: typeof body.phone === 'string' ? body.phone : undefined,
      role: typeof body.role === 'string' ? normalizeRole(body.role) ?? undefined : undefined,
      barangay: typeof body.barangay === 'string' ? body.barangay : undefined,
      department: typeof body.department === 'string' ? body.department : undefined,
      staffId: typeof body.staffId === 'string' ? body.staffId : undefined,
      positionTitle: typeof body.positionTitle === 'string' ? body.positionTitle : undefined,
    });

    if (!updated) {
      res.status(404).json({ success: false, error: `Account with ID ${id} was not found.` });
      return;
    }

    res.status(200).json({ success: true, message: 'Account updated successfully.', data: updated });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      return;
    }
    next(err);
  }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, error: 'Invalid user ID.' });
      return;
    }

    const deleted = await deleteUserRecord(id);
    if (!deleted) {
      res.status(404).json({ success: false, error: `Account with ID ${id} was not found.` });
      return;
    }

    res.status(200).json({ success: true, message: 'Account deleted successfully.', data: deleted });
  } catch (err) {
    next(err);
  }
}