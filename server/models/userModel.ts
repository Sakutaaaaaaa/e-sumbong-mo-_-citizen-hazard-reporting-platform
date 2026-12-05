import crypto from 'node:crypto';
import mongoose, { Schema } from 'mongoose';

export type AccountRole = 'citizen' | 'admin';

export interface UserDocument {
  _id?: mongoose.Types.ObjectId;
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: AccountRole;
  barangay: string;
  department: string;
  staffId: string;
  positionTitle: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<UserDocument, 'passwordHash'>;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const userSchema = new Schema<UserDocument>(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: '' },
    role: { type: String, enum: ['citizen', 'admin'], default: 'citizen' },
    barangay: { type: String, default: '' },
    department: { type: String, default: '' },
    staffId: { type: String, default: '' },
    positionTitle: { type: String, default: '' },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, collection: 'users' }
);

const UserModel =
  (mongoose.models.User as mongoose.Model<UserDocument>) ||
  mongoose.model<UserDocument>('User', userSchema);

const SEED_USERS = [
  {
    id: 1,
    name: 'Mahathir Kusain',
    email: 'kusainmatt@gmail.com',
    password: 'user1234',
    phone: '+63 917 555 4921',
    role: 'citizen' as AccountRole,
    barangay: 'Barangay San Jose',
    department: '',
    staffId: '',
    positionTitle: 'Montalban Resident & Community Watch',
  },
  {
    id: 2,
    name: 'Director Dennis Hernandez',
    email: 'mdrrmo.montalban@gmail.com',
    password: 'admin1234',
    phone: '+63 920 955 7241',
    role: 'admin' as AccountRole,
    barangay: '',
    department: 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)',
    staffId: 'MDRRMO-DISP-08',
    positionTitle: 'Lead Operations Triage Officer',
  },
  {
    id: 3,
    name: 'Engr. Armando V. San Jose',
    email: 'meo.montalban@gmail.com',
    password: 'admin1234',
    phone: '+63 918 432 1098',
    role: 'admin' as AccountRole,
    barangay: '',
    department: 'Montalban Municipal Engineering Office (MEO)',
    staffId: 'MEO-ENG-14',
    positionTitle: 'Municipal Works & Infrastructure Inspector',
  },
];

function toPublicUser(row: UserDocument): PublicUser {
  const { passwordHash: _removed, ...safeUser } = row;
  return safeUser;
}

function buildIdFilter(idOrObjectId: string | number) {
  const raw = String(idOrObjectId).trim();
  if (/^\d+$/.test(raw)) {
    return { id: Number.parseInt(raw, 10) };
  }
  if (mongoose.Types.ObjectId.isValid(raw)) {
    return { _id: raw };
  }
  return null;
}

export function normalizeRole(role?: string): AccountRole | null {
  if (!role) return null;
  const cleaned = role.trim().toLowerCase();
  if (cleaned === 'citizen' || cleaned === 'user') return 'citizen';
  if (cleaned === 'admin') return 'admin';
  return null;
}

export async function seedUsers(): Promise<void> {
  const count = await UserModel.countDocuments();
  if (count > 0) return;

  const now = new Date().toISOString();
  await UserModel.insertMany(
    SEED_USERS.map((item) => ({
      id: item.id,
      name: item.name,
      email: item.email.toLowerCase(),
      passwordHash: hashPassword(item.password),
      phone: item.phone,
      role: item.role,
      barangay: item.barangay,
      department: item.department,
      staffId: item.staffId,
      positionTitle: item.positionTitle,
      createdAt: now,
      updatedAt: now,
    }))
  );
}

export async function findAllUsers(filters?: {
  role?: string;
  search?: string;
}): Promise<PublicUser[]> {
  const query: Record<string, unknown> = {};

  if (filters?.role) {
    const normalized = normalizeRole(filters.role);
    if (normalized) query.role = normalized;
  }

  if (filters?.search && filters.search.trim()) {
    const regex = new RegExp(filters.search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { staffId: regex }];
  }

  const rows = await UserModel.find(query).sort({ id: 1 }).lean<UserDocument[]>();
  return rows.map(toPublicUser);
}

export async function findUserById(idOrObjectId: string | number): Promise<PublicUser | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;

  const row = await UserModel.findOne(filter).lean<UserDocument | null>();
  return row ? toPublicUser(row) : null;
}

export async function authenticateUserAccount(
  identifier: string,
  password: string,
  expectedRole?: AccountRole
): Promise<PublicUser | null> {
  const cleanId = identifier.trim();
  const escaped = cleanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactCaseInsensitive = new RegExp(`^${escaped}$`, 'i');

  const row = await UserModel.findOne({
    $or: [{ email: cleanId.toLowerCase() }, { staffId: exactCaseInsensitive }],
  }).lean<UserDocument | null>();

  if (!row) return null;
  if (expectedRole && row.role !== expectedRole) return null;
  if (!verifyPassword(password, row.passwordHash)) return null;

  return toPublicUser(row);
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: AccountRole;
  barangay?: string;
  department?: string;
  staffId?: string;
  positionTitle?: string;
}

export async function createUserRecord(input: CreateUserInput): Promise<PublicUser> {
  const last = await UserModel.findOne().sort({ id: -1 }).select('id').lean<{ id: number } | null>();
  const nextId = (last?.id ?? 0) + 1;
  const now = new Date().toISOString();
  const role: AccountRole = input.role ?? 'citizen';

  const created = await UserModel.create({
    id: nextId,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: hashPassword(input.password),
    phone: input.phone?.trim() ?? '',
    role,
    barangay: input.barangay?.trim() ?? (role === 'citizen' ? 'Barangay San Jose' : ''),
    department: input.department?.trim() ?? '',
    staffId: input.staffId?.trim() ?? '',
    positionTitle:
      input.positionTitle?.trim() ??
      (role === 'admin' ? 'Municipal Operations Officer' : 'Montalban Resident'),
    createdAt: now,
    updatedAt: now,
  });

  return toPublicUser(created.toObject());
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: AccountRole;
  barangay?: string;
  department?: string;
  staffId?: string;
  positionTitle?: string;
}

export async function updateUserRecord(
  idOrObjectId: string | number,
  input: UpdateUserInput
): Promise<PublicUser | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;

  const updates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (input.name !== undefined) updates.name = input.name.trim();
  if (input.email !== undefined) updates.email = input.email.trim().toLowerCase();
  if (input.password) updates.passwordHash = hashPassword(input.password);
  if (input.phone !== undefined) updates.phone = input.phone.trim();
  if (input.role !== undefined) updates.role = input.role;
  if (input.barangay !== undefined) updates.barangay = input.barangay.trim();
  if (input.department !== undefined) updates.department = input.department.trim();
  if (input.staffId !== undefined) updates.staffId = input.staffId.trim();
  if (input.positionTitle !== undefined) updates.positionTitle = input.positionTitle.trim();

  const updated = await UserModel.findOneAndUpdate(
    filter,
    { $set: updates },
    { new: true }
  ).lean<UserDocument | null>();

  return updated ? toPublicUser(updated) : null;
}

export async function deleteUserRecord(idOrObjectId: string | number): Promise<PublicUser | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;

  const deleted = await UserModel.findOneAndDelete(filter).lean<UserDocument | null>();
  return deleted ? toPublicUser(deleted) : null;
}