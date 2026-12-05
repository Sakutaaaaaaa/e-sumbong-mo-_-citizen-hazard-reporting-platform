export type HazardCategory =
  | 'ROAD_HAZARD'
  | 'FLOODING'
  | 'ELECTRICAL_HAZARD'
  | 'STREETLIGHT_DEFECT'
  | 'WATER_LEAK'
  | 'FALLEN_DEBRIS'
  | 'OTHER';

export type CanonicalReportStatus =
  | 'Pending'
  | 'Under Review'
  | 'In Progress'
  | 'Resolved';

export type ReportStatus =
  | CanonicalReportStatus
  | 'SUBMITTED'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'MERGED_DUPLICATE';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type MunicipalDepartment =
  | 'Montalban Municipal Engineering Office (MEO)'
  | 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)'
  | 'Rodriguez Public Works & Infrastructure Office'
  | 'Montalban Traffic & Transport Management Division'
  | 'Rizal Electric & Municipal Lighting Division'
  | 'Montalban Environmental & Waste Management Office';

export interface LocationCoords {
  lat: number;
  lng: number;
  barangay: string;
  streetOrLandmark: string;
}

export interface HazardReport {
  id: string;
  ticketNumber: string; // e.g. IUM-2026-0050
  title: string;
  description: string;
  category: HazardCategory;
  severity: SeverityLevel;
  status: ReportStatus;
  location: LocationCoords;
  citizenName: string;
  citizenEmail: string;
  citizenPhone?: string;
  mediaUrl: string;
  mediaType: 'photo' | 'video';
  createdAt: string; // ISO date string (dateReported)
  updatedAt: string;
  assignedDepartment?: MunicipalDepartment;
  assignedCrew?: string;
  dispatchNote?: string;
  resolutionNote?: string;
  resolutionPhotoUrl?: string;
  resolvedAt?: string;
  rating?: number; // 1-5
  feedbackComment?: string;
  isDuplicateOf?: string; // id of master report
  duplicateCount?: number;
  aiSuggestedCategory?: HazardCategory;
  aiConfidence?: number;
}

export interface ReportStats {
  totalReports: number;
  pendingReports: number;
  underReview: number;
  inProgress: number;
  resolved: number;
}

export interface CreateReportInput {
  fullName: string;
  email: string;
  contactNumber?: string;
  hazardType: HazardCategory;
  description: string;
  location: string;
  image?: string;
  status?: CanonicalReportStatus;
  title?: string;
  severity?: SeverityLevel;
  barangay?: string;
  lat?: number;
  lng?: number;
  assignedDepartment?: MunicipalDepartment;
  assignedCrew?: string;
  dispatchNote?: string;
  aiConfidence?: number;
}

export interface UpdateReportInput {
  fullName?: string;
  email?: string;
  contactNumber?: string;
  hazardType?: HazardCategory;
  description?: string;
  location?: string;
  image?: string;
  status?: ReportStatus;
  title?: string;
  severity?: SeverityLevel;
  barangay?: string;
  lat?: number;
  lng?: number;
  assignedDepartment?: MunicipalDepartment;
  assignedCrew?: string;
  dispatchNote?: string;
  resolutionNote?: string;
  rating?: number;
  feedbackComment?: string;
  duplicateCount?: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'WEATHER' | 'ROAD_WORK' | 'BROWNOUT' | 'PUBLIC_SAFETY';
  priority: 'URGENT' | 'STANDARD';
  issuingDepartment: string;
  publishedAt: string;
  affectedBarangays: string[];
}

export interface EmergencyHotline {
  id: string;
  name: string;
  agency: string;
  number: string;
  category: 'National Emergency' | 'Disaster / Rescue' | 'Police' | 'Fire' | 'Medical' | 'Utilities';
  description: string;
  hours: string;
  isTollFree?: boolean;
}

export interface FilterState {
  category: string;
  status: string;
  severity: string;
  barangay: string;
  searchQuery: string;
}

export type UserRole = 'citizen' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  barangay?: string;
  department?: MunicipalDepartment;
  staffId?: string;
  positionTitle?: string;
}
