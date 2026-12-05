import type {
  CanonicalReportStatus,
  CreateReportInput,
  HazardCategory,
  HazardReport,
  MunicipalDepartment,
  ReportStats,
  SeverityLevel,
  UpdateReportInput,
} from '../types';

export interface ApiReportRow {
  id: number;
  fullName: string;
  email: string;
  contactNumber: string;
  hazardType: string;
  description: string;
  location: string;
  image: string;
  status: CanonicalReportStatus;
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

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  count?: number;
  message?: string;
  error?: string;
  details?: string[];
}

const KNOWN_CATEGORIES = new Set<HazardCategory>([
  'ROAD_HAZARD',
  'FLOODING',
  'ELECTRICAL_HAZARD',
  'STREETLIGHT_DEFECT',
  'WATER_LEAK',
  'FALLEN_DEBRIS',
  'OTHER',
]);

const KNOWN_SEVERITIES = new Set<SeverityLevel>(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

function toHazardCategory(raw: string): HazardCategory {
  const upper = raw.trim().toUpperCase().replace(/\s+/g, '_') as HazardCategory;
  return KNOWN_CATEGORIES.has(upper) ? upper : 'OTHER';
}

function toSeverityLevel(raw: string): SeverityLevel {
  const upper = raw.trim().toUpperCase() as SeverityLevel;
  return KNOWN_SEVERITIES.has(upper) ? upper : 'MEDIUM';
}

export function mapApiRowToHazardReport(row: ApiReportRow): HazardReport {
  return {
    id: String(row.id),
    ticketNumber: row.ticketNumber || `IUM-2026-${String(row.id + 49).padStart(4, '0')}`,
    title: row.title || `${row.hazardType.replace(/_/g, ' ')} at ${row.location}`,
    description: row.description,
    category: toHazardCategory(row.hazardType),
    severity: toSeverityLevel(row.severity || 'MEDIUM'),
    status: row.status,
    location: {
      lat: typeof row.lat === 'number' && Number.isFinite(row.lat) ? row.lat : 14.7176,
      lng: typeof row.lng === 'number' && Number.isFinite(row.lng) ? row.lng : 121.1444,
      barangay: row.barangay || 'Barangay Balite (Montalban)',
      streetOrLandmark: row.location,
    },
    citizenName: row.fullName,
    citizenEmail: row.email,
    citizenPhone: row.contactNumber || undefined,
    mediaUrl: row.image || '/src/assets/images/hazard_pothole_road_1794389964775.jpg',
    mediaType: 'photo',
    createdAt: row.dateReported,
    updatedAt: row.updatedAt,
    assignedDepartment: (row.assignedDepartment || undefined) as MunicipalDepartment | undefined,
    assignedCrew: row.assignedCrew || undefined,
    dispatchNote: row.dispatchNote || undefined,
    resolutionNote: row.resolutionNote || undefined,
    resolvedAt: row.resolvedAt || undefined,
    rating: typeof row.rating === 'number' ? row.rating : undefined,
    feedbackComment: row.feedbackComment || undefined,
    aiConfidence: typeof row.aiConfidence === 'number' ? row.aiConfidence : undefined,
    duplicateCount: typeof row.duplicateCount === 'number' ? row.duplicateCount : 0,
  };
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload || !payload.success || payload.data === undefined) {
    throw new Error(payload?.error || `Request failed with status ${response.status}`);
  }
  return payload.data;
}

export async function fetchReports(filters?: {
  status?: string;
  hazardType?: string;
  search?: string;
}): Promise<HazardReport[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters?.hazardType && filters.hazardType !== 'ALL')
    params.set('hazardType', filters.hazardType);
  if (filters?.search && filters.search.trim()) params.set('search', filters.search.trim());

  const query = params.toString();
  const res = await fetch(`/api/reports${query ? `?${query}` : ''}`);
  const rows = await parseJsonResponse<ApiReportRow[]>(res);
  return rows.map(mapApiRowToHazardReport);
}

export async function fetchReportById(id: string): Promise<HazardReport> {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`);
  const row = await parseJsonResponse<ApiReportRow>(res);
  return mapApiRowToHazardReport(row);
}

export async function fetchReportStats(): Promise<ReportStats> {
  const res = await fetch('/api/reports/stats');
  return parseJsonResponse<ReportStats>(res);
}

export async function createReportApi(input: CreateReportInput): Promise<HazardReport> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const row = await parseJsonResponse<ApiReportRow>(res);
  return mapApiRowToHazardReport(row);
}

export async function updateReportApi(
  id: string,
  input: UpdateReportInput
): Promise<HazardReport> {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const row = await parseJsonResponse<ApiReportRow>(res);
  return mapApiRowToHazardReport(row);
}

export async function deleteReportApi(id: string): Promise<HazardReport> {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const row = await parseJsonResponse<ApiReportRow>(res);
  return mapApiRowToHazardReport(row);
}
