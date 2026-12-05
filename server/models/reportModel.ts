import mongoose, { Schema } from 'mongoose';

export type ReportStatus = 'Pending' | 'Under Review' | 'In Progress' | 'Resolved';

export interface ReportDocument {
  _id?: mongoose.Types.ObjectId;
  id: number;
  fullName: string;
  email: string;
  contactNumber: string;
  hazardType: string;
  description: string;
  location: string;
  image: string;
  status: ReportStatus;
  dateReported: string;
  updatedAt: string;
  ticketNumber: string;
  title: string;
  severity: string;
  barangay: string;
  lat: number;
  lng: number;
  assignedDepartment: string;
  assignedCrew: string;
  dispatchNote: string;
  resolutionNote: string;
  resolvedAt: string;
  rating: number | null;
  feedbackComment: string;
  aiConfidence: number | null;
  duplicateCount: number;
}

const reportSchema = new Schema<ReportDocument>(
  {
    id: { type: Number, required: true, unique: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    contactNumber: { type: String, default: '' },
    hazardType: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    image: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Under Review', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    dateReported: { type: String, required: true },
    updatedAt: { type: String, required: true },
    ticketNumber: { type: String, default: '' },
    title: { type: String, default: '' },
    severity: { type: String, default: 'MEDIUM' },
    barangay: { type: String, default: 'Barangay Balite (Montalban)' },
    lat: { type: Number, default: 14.7176 },
    lng: { type: Number, default: 121.1444 },
    assignedDepartment: { type: String, default: '' },
    assignedCrew: { type: String, default: '' },
    dispatchNote: { type: String, default: '' },
    resolutionNote: { type: String, default: '' },
    resolvedAt: { type: String, default: '' },
    rating: { type: Number, default: null },
    feedbackComment: { type: String, default: '' },
    aiConfidence: { type: Number, default: null },
    duplicateCount: { type: Number, default: 0 },
  },
  { versionKey: false, collection: 'hazard_reports' }
);

const ReportModel =
  (mongoose.models.HazardReport as mongoose.Model<ReportDocument>) ||
  mongoose.model<ReportDocument>('HazardReport', reportSchema);

const SEED_REPORTS: ReportDocument[] = [
  {
    id: 1,
    fullName: 'Mahathir Kusain',
    email: 'kusainmatt@gmail.com',
    contactNumber: '+63 917 555 4921',
    hazardType: 'ROAD_HAZARD',
    description:
      'Hazardous deep pothole across the right lane of J.P. Rizal Ave. Public utility jeepneys and tricycle drivers swerve abruptly into oncoming traffic.',
    location: 'J.P. Rizal Avenue near Montalban Town Center',
    image: '/src/assets/images/hazard_pothole_road_1794389964775.jpg',
    status: 'In Progress',
    dateReported: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0042',
    title: 'Deep road crater and broken asphalt causing vehicle rim damage',
    severity: 'HIGH',
    barangay: 'Barangay Balite (Montalban)',
    lat: 14.7176,
    lng: 121.1444,
    assignedDepartment: 'Montalban Municipal Engineering Office (MEO)',
    assignedCrew: 'Montalban Road Maintenance Crew Alpha',
    dispatchNote: 'Asphalt patching crew dispatched with safety barriers along J.P. Rizal corridor.',
    resolutionNote: '',
    resolvedAt: '',
    rating: null,
    feedbackComment: '',
    aiConfidence: 0.94,
    duplicateCount: 2,
  },
  {
    id: 2,
    fullName: 'Jerome Tugadi',
    email: 'jerome.tugadi@gmail.com',
    contactNumber: '+63 928 412 8839',
    hazardType: 'FLOODING',
    description:
      'Stormwater reaching knee level along Wawa Road curb. Silted roadside canal overflowing, causing impassable access for pedestrians and tricycles.',
    location: 'Wawa Road near Mt. Pamitinan jump-off',
    image: '/src/assets/images/hazard_flooding_street_1794389965164.jpg',
    status: 'Under Review',
    dateReported: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0045',
    title: 'Severe gutter flood and clogged drainage after brief downpour',
    severity: 'HIGH',
    barangay: 'Barangay San Rafael (Montalban)',
    lat: 14.7295,
    lng: 121.1895,
    assignedDepartment: 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)',
    assignedCrew: '',
    dispatchNote: 'Under technical inspection by MDRRMO drainage rapid team.',
    resolutionNote: '',
    resolvedAt: '',
    rating: null,
    feedbackComment: '',
    aiConfidence: 0.92,
    duplicateCount: 0,
  },
  {
    id: 3,
    fullName: 'Katelyn Urbano',
    email: 'katelyn.urbano@gmail.com',
    contactNumber: '+63 919 782 1104',
    hazardType: 'ELECTRICAL_HAZARD',
    description:
      'Concrete electric pole leaning at ~25 degrees with sagging high-voltage secondary wires. Low cables hazard to cargo trucks passing Rodriguez Highway.',
    location: 'Rodriguez Highway corner MH Del Pilar St.',
    image: '/src/assets/images/hazard_electric_pole_1794389966584.jpg',
    status: 'Under Review',
    dateReported: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0039',
    title: 'Dangerously tilted utility pole with low tangled cables',
    severity: 'CRITICAL',
    barangay: 'Barangay Burgos (Montalban)',
    lat: 14.7238,
    lng: 121.1352,
    assignedDepartment: 'Rizal Electric & Municipal Lighting Division',
    assignedCrew: 'Montalban-Meralco Quick Response Team',
    dispatchNote: 'Area barricaded with hazard tape; joint utility emergency crew coordinated.',
    resolutionNote: '',
    resolvedAt: '',
    rating: null,
    feedbackComment: '',
    aiConfidence: 0.96,
    duplicateCount: 0,
  },
  {
    id: 4,
    fullName: 'John Carlo Cabral',
    email: 'jc.cabral@gmail.com',
    contactNumber: '+63 915 220 3341',
    hazardType: 'STREETLIGHT_DEFECT',
    description:
      'Busted sodium lamps along Kasiglahan 1 Village access spine. Total darkness at night increases safety risks for commuting factory workers and students.',
    location: 'Kasiglahan Main Spine Road near Phase 1 Market',
    image: '/src/assets/images/hazard_broken_streetlight_1794389966636.jpg',
    status: 'Resolved',
    dateReported: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0031',
    title: 'Non-functioning street lighting causing hazardous dark corridor',
    severity: 'MEDIUM',
    barangay: 'Barangay San Jose (Kasiglahan Village)',
    lat: 14.739,
    lng: 121.1275,
    assignedDepartment: 'Rizal Electric & Municipal Lighting Division',
    assignedCrew: 'Montalban Municipal Night Electrical Unit',
    dispatchNote: 'Night crew deployed to replace damaged lamp fixtures.',
    resolutionNote:
      'Replaced high-pressure sodium bulbs with energy-efficient 150W LED streetlights. Corridor illuminated.',
    resolvedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    rating: 5,
    feedbackComment:
      'Mabilis ang aksyon ng LGU Montalban! Ligtas na ang paglalakad ng mga taga-Kasiglahan tuwing gabi.',
    aiConfidence: 0.91,
    duplicateCount: 0,
  },
  {
    id: 5,
    fullName: 'Marky Cian Villagonzalo',
    email: 'marky.villagonzalo@gmail.com',
    contactNumber: '+63 920 901 4452',
    hazardType: 'WATER_LEAK',
    description:
      'Subterranean distribution pipe ruptured near bridge ramp, continuous pressurized stream of potable water eroding the road foundation.',
    location: 'Manggahan Bridge access road',
    image: '/src/assets/images/hazard_pothole_road_1794389964775.jpg',
    status: 'Pending',
    dateReported: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0048',
    title: 'Ruptured distribution water pipe flooding road shoulder',
    severity: 'MEDIUM',
    barangay: 'Barangay Manggahan (Montalban)',
    lat: 14.721,
    lng: 121.1408,
    assignedDepartment: '',
    assignedCrew: '',
    dispatchNote: '',
    resolutionNote: '',
    resolvedAt: '',
    rating: null,
    feedbackComment: '',
    aiConfidence: 0.88,
    duplicateCount: 0,
  },
  {
    id: 6,
    fullName: 'Danilo Ramos',
    email: 'danilo.ramos@gmail.com',
    contactNumber: '+63 908 777 2134',
    hazardType: 'ROAD_HAZARD',
    description:
      'Malaking butas sa kalsada J.P. Rizal avenue tapat ng palengke nagdudulot ng trapik at lubak',
    location: 'J.P. Rizal Ave, tapat ng Town Center',
    image: '/src/assets/images/hazard_pothole_road_1794389964775.jpg',
    status: 'Pending',
    dateReported: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    ticketNumber: 'IUM-2026-0049',
    title: 'Lubak sa tapat ng Montalban Town Center',
    severity: 'HIGH',
    barangay: 'Barangay Balite (Montalban)',
    lat: 14.7178,
    lng: 121.1446,
    assignedDepartment: '',
    assignedCrew: '',
    dispatchNote: '',
    resolutionNote: '',
    resolvedAt: '',
    rating: null,
    feedbackComment: '',
    aiConfidence: 0.95,
    duplicateCount: 0,
  },
];

const STATUS_MAP: Record<string, ReportStatus> = {
  pending: 'Pending',
  'under review': 'Under Review',
  'in progress': 'In Progress',
  resolved: 'Resolved',
};

export function normalizeStatus(status?: string): ReportStatus | null {
  if (!status) return null;
  return STATUS_MAP[status.trim().toLowerCase()] ?? null;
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

export async function seedReports(): Promise<void> {
  const count = await ReportModel.countDocuments();
  if (count > 0) return;
  await ReportModel.insertMany(SEED_REPORTS);
}

export async function findAllReports(filters?: {
  status?: string;
  hazardType?: string;
  search?: string;
}): Promise<ReportDocument[]> {
  const query: Record<string, unknown> = {};

  if (filters?.status) {
    const normalized = normalizeStatus(filters.status);
    if (normalized) query.status = normalized;
  }

  if (filters?.hazardType && filters.hazardType.trim()) {
    query.hazardType = new RegExp(`^${filters.hazardType.trim()}$`, 'i');
  }

  if (filters?.search && filters.search.trim()) {
    const regex = new RegExp(filters.search.trim(), 'i');
    query.$or = [
      { title: regex },
      { description: regex },
      { location: regex },
      { barangay: regex },
      { fullName: regex },
      { ticketNumber: regex },
    ];
  }

  return ReportModel.find(query).sort({ id: -1 }).lean<ReportDocument[]>();
}

export async function findReportById(
  idOrObjectId: string | number
): Promise<ReportDocument | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;
  return ReportModel.findOne(filter).lean<ReportDocument | null>();
}

export async function createReportRecord(input: Partial<ReportDocument>): Promise<ReportDocument> {
  const last = await ReportModel.findOne().sort({ id: -1 }).select('id').lean<{ id: number } | null>();
  const nextId = (last?.id ?? 0) + 1;
  const now = new Date().toISOString();
  const status = normalizeStatus(input.status) ?? 'Pending';

  const created = await ReportModel.create({
    id: nextId,
    fullName: input.fullName ?? '',
    email: input.email ?? '',
    contactNumber: input.contactNumber ?? '',
    hazardType: input.hazardType ?? 'ROAD_HAZARD',
    description: input.description ?? '',
    location: input.location ?? '',
    image: input.image ?? '',
    status,
    dateReported: now,
    updatedAt: now,
    ticketNumber: `IUM-${new Date().getFullYear()}-${String(nextId).padStart(4, '0')}`,
    title: input.title ?? input.hazardType ?? 'Hazard Report',
    severity: input.severity ?? 'MEDIUM',
    barangay: input.barangay ?? 'Barangay Balite (Montalban)',
    lat: input.lat ?? 14.7176,
    lng: input.lng ?? 121.1444,
    assignedDepartment: input.assignedDepartment ?? '',
    assignedCrew: input.assignedCrew ?? '',
    dispatchNote: input.dispatchNote ?? '',
    resolutionNote: '',
    resolvedAt: status === 'Resolved' ? now : '',
    rating: null,
    feedbackComment: '',
    aiConfidence: input.aiConfidence ?? null,
    duplicateCount: 0,
  });

  return created.toObject();
}

export async function updateReportRecord(
  idOrObjectId: string | number,
  input: Partial<ReportDocument>
): Promise<ReportDocument | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;

  const updates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || key === 'id' || key === '_id') continue;
    if (key === 'status') {
      const normalized = normalizeStatus(String(value));
      if (normalized) updates.status = normalized;
    } else {
      updates[key] = value;
    }
  }

  if (updates.status === 'Resolved') {
    updates.resolvedAt = new Date().toISOString();
  }

  return ReportModel.findOneAndUpdate(
    filter,
    { $set: updates },
    { new: true }
  ).lean<ReportDocument | null>();
}

export async function deleteReportRecord(
  idOrObjectId: string | number
): Promise<ReportDocument | null> {
  const filter = buildIdFilter(idOrObjectId);
  if (!filter) return null;
  return ReportModel.findOneAndDelete(filter).lean<ReportDocument | null>();
}

export async function getReportStatistics() {
  const reports = await ReportModel.find().lean<ReportDocument[]>();
  const byStatus: Record<string, number> = {
    Pending: 0,
    'Under Review': 0,
    'In Progress': 0,
    Resolved: 0,
  };
  const byHazardType: Record<string, number> = {};

  for (const r of reports) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byHazardType[r.hazardType] = (byHazardType[r.hazardType] ?? 0) + 1;
  }

  return {
    total: reports.length,
    pending: byStatus.Pending,
    underReview: byStatus['Under Review'],
    inProgress: byStatus['In Progress'],
    resolved: byStatus.Resolved,
    byStatus,
    byHazardType,
  };
}