import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import {
  findAllReports,
  findReportById,
  createReportRecord,
  updateReportRecord,
  deleteReportRecord,
  getReportStatistics,
  normalizeStatus,
} from '../models/reportModel.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseReportId(rawId: string | string[] | undefined): string | null {
  if (typeof rawId !== 'string') return null;
  const trimmed = rawId.trim();
  if (/^\d+$/.test(trimmed) && Number.parseInt(trimmed, 10) > 0) {
    return trimmed;
  }
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return trimmed;
  }
  return null;
}

export async function getReports(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const hazardType = typeof req.query.hazardType === 'string' ? req.query.hazardType : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const reports = await findAllReports({ status, hazardType, search });
    res.status(200).json({
      success: true,
      count: reports.length,
      data: reports,
    });
  } catch (err) {
    next(err);
  }
}

export async function getReportById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseReportId(req.params.id);
    if (!id) {
      res.status(400).json({
        success: false,
        error: 'Invalid report ID. Expected a positive numeric ID or MongoDB ObjectId.',
      });
      return;
    }

    const report = await findReportById(id);
    if (!report) {
      res.status(404).json({
        success: false,
        error: `Hazard report with ID ${id} was not found.`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: report,
    });
  } catch (err) {
    next(err);
  }
}

export async function createReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const contactNumber = typeof body.contactNumber === 'string' ? body.contactNumber.trim() : '';
    const hazardType = typeof body.hazardType === 'string' ? body.hazardType.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';

    const errors: string[] = [];
    if (!fullName || fullName.length < 2) errors.push('fullName is required (min 2 characters).');
    if (!email || !EMAIL_REGEX.test(email)) errors.push('A valid email address is required.');
    if (!hazardType) errors.push('hazardType is required.');
    if (!description || description.length < 5)
      errors.push('description is required (min 5 characters).');
    if (!location || location.length < 3) errors.push('location is required (min 3 characters).');

    if (body.status !== undefined && !normalizeStatus(String(body.status))) {
      errors.push(
        'Invalid status. Allowed values: Pending, Under Review, In Progress, Resolved.'
      );
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        error: errors.join(' '),
        details: errors,
      });
      return;
    }

    const created = await createReportRecord({
      fullName,
      email,
      contactNumber,
      hazardType,
      description,
      location,
      image: typeof body.image === 'string' ? body.image : undefined,
      status:
        typeof body.status === 'string' ? normalizeStatus(body.status) ?? 'Pending' : 'Pending',
      title: typeof body.title === 'string' ? body.title : undefined,
      severity: typeof body.severity === 'string' ? body.severity : undefined,
      barangay: typeof body.barangay === 'string' ? body.barangay : undefined,
      lat: typeof body.lat === 'number' ? body.lat : undefined,
      lng: typeof body.lng === 'number' ? body.lng : undefined,
      assignedDepartment:
        typeof body.assignedDepartment === 'string' ? body.assignedDepartment : undefined,
      assignedCrew: typeof body.assignedCrew === 'string' ? body.assignedCrew : undefined,
      dispatchNote: typeof body.dispatchNote === 'string' ? body.dispatchNote : undefined,
      aiConfidence: typeof body.aiConfidence === 'number' ? body.aiConfidence : null,
    });

    res.status(201).json({
      success: true,
      message: 'Hazard report created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseReportId(req.params.id);
    if (!id) {
      res.status(400).json({
        success: false,
        error: 'Invalid report ID. Expected a positive numeric ID or MongoDB ObjectId.',
      });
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
    if (
      body.fullName !== undefined &&
      (typeof body.fullName !== 'string' || body.fullName.trim().length < 2)
    ) {
      errors.push('fullName must be at least 2 characters.');
    }
    if (
      body.email !== undefined &&
      (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim()))
    ) {
      errors.push('email must be a valid email address.');
    }
    if (
      body.description !== undefined &&
      (typeof body.description !== 'string' || body.description.trim().length < 5)
    ) {
      errors.push('description must be at least 5 characters.');
    }
    if (
      body.location !== undefined &&
      (typeof body.location !== 'string' || body.location.trim().length < 3)
    ) {
      errors.push('location must be at least 3 characters.');
    }
    if (body.status !== undefined && !normalizeStatus(String(body.status))) {
      errors.push(
        'Invalid status. Allowed values: Pending, Under Review, In Progress, Resolved.'
      );
    }
    if (
      body.rating !== undefined &&
      body.rating !== null &&
      (typeof body.rating !== 'number' || body.rating < 1 || body.rating > 5)
    ) {
      errors.push('rating must be a number between 1 and 5.');
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        error: errors.join(' '),
        details: errors,
      });
      return;
    }

    const updated = await updateReportRecord(id, {
      fullName: typeof body.fullName === 'string' ? body.fullName : undefined,
      email: typeof body.email === 'string' ? body.email : undefined,
      contactNumber: typeof body.contactNumber === 'string' ? body.contactNumber : undefined,
      hazardType: typeof body.hazardType === 'string' ? body.hazardType : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      location: typeof body.location === 'string' ? body.location : undefined,
      image: typeof body.image === 'string' ? body.image : undefined,
      status:
        typeof body.status === 'string' ? normalizeStatus(body.status) ?? undefined : undefined,
      title: typeof body.title === 'string' ? body.title : undefined,
      severity: typeof body.severity === 'string' ? body.severity : undefined,
      barangay: typeof body.barangay === 'string' ? body.barangay : undefined,
      lat: typeof body.lat === 'number' ? body.lat : undefined,
      lng: typeof body.lng === 'number' ? body.lng : undefined,
      assignedDepartment:
        typeof body.assignedDepartment === 'string' ? body.assignedDepartment : undefined,
      assignedCrew: typeof body.assignedCrew === 'string' ? body.assignedCrew : undefined,
      dispatchNote: typeof body.dispatchNote === 'string' ? body.dispatchNote : undefined,
      resolutionNote: typeof body.resolutionNote === 'string' ? body.resolutionNote : undefined,
      rating: typeof body.rating === 'number' || body.rating === null ? body.rating : undefined,
      feedbackComment:
        typeof body.feedbackComment === 'string' ? body.feedbackComment : undefined,
      duplicateCount: typeof body.duplicateCount === 'number' ? body.duplicateCount : undefined,
    });

    if (!updated) {
      res.status(404).json({
        success: false,
        error: `Hazard report with ID ${id} was not found.`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Hazard report updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseReportId(req.params.id);
    if (!id) {
      res.status(400).json({
        success: false,
        error: 'Invalid report ID. Expected a positive numeric ID or MongoDB ObjectId.',
      });
      return;
    }

    const deleted = await deleteReportRecord(id);
    if (!deleted) {
      res.status(404).json({
        success: false,
        error: `Hazard report with ID ${id} was not found.`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Hazard report deleted successfully.',
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await getReportStatistics();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
}