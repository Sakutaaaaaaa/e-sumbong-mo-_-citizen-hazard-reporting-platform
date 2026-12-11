import React, { useState } from 'react';
import {
  MapPin,
  Search,
  ArrowRight,
  Sparkles,
  Building2,
  BarChart3,
  LayoutDashboard,
  ClipboardList,
  Map as MapIcon,
  Megaphone,
  Award,
  X,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import {
  HazardReport,
  MunicipalDepartment,
  CanonicalReportStatus,
  SeverityLevel,
  HazardCategory,
  Announcement,
  ReportStats,
  UpdateReportInput
} from '../types';
import { MUNICIPAL_DEPARTMENTS, PROJECT_DETAILS } from '../data/mockData';
import { calculateSLAStatus } from '../utils/triage';
import { InteractiveMap } from './InteractiveMap';

interface AdminDashboardProps {
  reports: HazardReport[];
  stats: ReportStats;
  isLoading?: boolean;
  errorMessage?: string | null;
  announcements: Announcement[];
  onRefreshReports: () => Promise<void> | void;
  onInspectReport: (reportId: string) => Promise<HazardReport>;
  onUpdateReport: (reportId: string, updates: UpdateReportInput) => Promise<HazardReport>;
  onDeleteReport: (reportId: string) => Promise<void>;
  onPublishAnnouncement: (announcement: Announcement) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  reports,
  stats,
  isLoading = false,
  errorMessage = null,
  announcements,
  onRefreshReports,
  onInspectReport,
  onUpdateReport,
  onDeleteReport,
  onPublishAnnouncement,
}) => {
  const [adminTab, setAdminTab] = useState<'overview' | 'queue' | 'gis' | 'analytics' | 'announcements' | 'iso-audit'>('overview');
  const [selectedReport, setSelectedReport] = useState<HazardReport | null>(null);

  // Filter state for queue
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Individual Report Inspection Modal (GET /api/reports/:id)
  const [viewingReport, setViewingReport] = useState<HazardReport | null>(null);
  const [isLoadingView, setIsLoadingView] = useState(false);

  // Edit & Dispatch Modal State (PUT /api/reports/:id)
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [editContactNumber, setEditContactNumber] = useState('');
  const [editHazardType, setEditHazardType] = useState<HazardCategory>('ROAD_HAZARD');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSeverity, setEditSeverity] = useState<SeverityLevel>('MEDIUM');
  const [selectedDept, setSelectedDept] = useState<MunicipalDepartment>('Montalban Municipal Engineering Office (MEO)');
  const [crewName, setCrewName] = useState('Alpha Response Team');
  const [actionNote, setActionNote] = useState('');
  const [nextStatus, setNextStatus] = useState<CanonicalReportStatus>('Under Review');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete Confirmation Modal State (DELETE /api/reports/:id)
  const [deleteTarget, setDeleteTarget] = useState<HazardReport | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annType, setAnnType] = useState<'WEATHER' | 'ROAD_WORK' | 'BROWNOUT' | 'PUBLIC_SAFETY'>('WEATHER');
  const [annPriority, setAnnPriority] = useState<'URGENT' | 'STANDARD'>('URGENT');
  const [annDept, setAnnDept] = useState('Montalban Disaster Risk Reduction & Management Office (MDRRMO)');
  const [annBarangays, setAnnBarangays] = useState('All Montalban Barangays (San Jose, Balite, San Rafael, etc.)');

  // Live MongoDB KPI stats from GET /api/reports/stats
  const totalReports = stats.totalReports;
  const pendingReports = stats.pendingReports;
  const underReview = stats.underReview;
  const inProgress = stats.inProgress;
  const resolved = stats.resolved;
  const resolutionRate = totalReports ? Math.round((resolved / totalReports) * 100) : 0;

  const getStatusBadgeClass = (status: string) => {
    if (status === 'Resolved' || status === 'RESOLVED') return 'bg-[#21865B] text-white';
    if (status === 'In Progress' || status === 'IN_PROGRESS') return 'bg-[#0F7375] text-white';
    if (status === 'Under Review' || status === 'TRIAGED' || status === 'ASSIGNED') {
      return 'bg-[#805500] text-white';
    }
    return 'bg-[#D99516] text-white';
  };

  const toCanonicalStatus = (status: string): CanonicalReportStatus => {
    if (status === 'Resolved' || status === 'RESOLVED') return 'Resolved';
    if (status === 'In Progress' || status === 'IN_PROGRESS') return 'In Progress';
    if (status === 'Under Review' || status === 'TRIAGED' || status === 'ASSIGNED') {
      return 'Under Review';
    }
    return 'Pending';
  };

  // Filtered Queue
  const filteredReports = reports.filter((r) => {
    if (filterCategory !== 'ALL' && r.category !== filterCategory) return false;
    if (filterStatus !== 'ALL' && toCanonicalStatus(r.status) !== filterStatus) return false;
    if (filterSeverity !== 'ALL' && r.severity !== filterSeverity) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        r.ticketNumber.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.location.streetOrLandmark.toLowerCase().includes(q) ||
        r.citizenName.toLowerCase().includes(q) ||
        r.citizenEmail.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Dynamic Barangay Hotspots from live MongoDB records
  const barangayHotspots = Object.entries(
    reports.reduce<Record<string, number>>((acc, rep) => {
      const key = rep.location.barangay || 'Barangay Balite (Montalban)';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const handleOpenViewReport = async (report: HazardReport) => {
    setViewingReport(report);
    setIsLoadingView(true);
    try {
      const fresh = await onInspectReport(report.id);
      setViewingReport(fresh);
    } catch {
      // Keep already-loaded report visible if background refresh fails
    } finally {
      setIsLoadingView(false);
    }
  };

  const handleOpenEditModal = (report: HazardReport) => {
    setSelectedReport(report);
    setEditTitle(report.title);
    setEditFullName(report.citizenName);
    setEditContactNumber(report.citizenPhone || '');
    setEditHazardType(report.category);
    setEditLocation(report.location.streetOrLandmark);
    setEditDescription(report.description);
    setEditSeverity(report.severity);
    setSelectedDept(report.assignedDepartment || 'Montalban Municipal Engineering Office (MEO)');
    setCrewName(report.assignedCrew || 'Field Unit Bravo');
    setNextStatus(toCanonicalStatus(report.status));
    setActionNote(report.dispatchNote || report.resolutionNote || '');
    setEditError(null);
    setIsEditingModalOpen(true);
  };

  const handleExecuteEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || isSavingEdit) return;

    setEditError(null);
    setIsSavingEdit(true);
    try {
      await onUpdateReport(selectedReport.id, {
        title: editTitle.trim(),
        fullName: editFullName.trim(),
        contactNumber: editContactNumber.trim(),
        hazardType: editHazardType,
        location: editLocation.trim(),
        description: editDescription.trim(),
        severity: editSeverity,
        status: nextStatus,
        assignedDepartment: selectedDept,
        assignedCrew: crewName.trim(),
        dispatchNote: actionNote.trim(),
        resolutionNote: nextStatus === 'Resolved' ? actionNote.trim() : undefined,
      });
      setIsEditingModalOpen(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update hazard report.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await onDeleteReport(deleteTarget.id);
      if (viewingReport?.id === deleteTarget.id) {
        setViewingReport(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete hazard report.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;

    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: annTitle.trim(),
      content: annContent.trim(),
      type: annType,
      priority: annPriority,
      issuingDepartment: annDept,
      publishedAt: new Date().toISOString(),
      affectedBarangays: annBarangays.split(',').map((s) => s.trim()),
    };

    onPublishAnnouncement(newAnn);
    setAnnTitle('');
    setAnnContent('');
    setAdminTab('announcements');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Top Banner & Control Zone */}
      <div className="flex flex-col gap-3 sm:gap-4 border-b border-[#D7E0E8] pb-4 sm:pb-5">
        <div>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-[#0F7375]">
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="truncate">Municipality of Rodriguez (Montalban), Rizal · Operations Center</span>
          </div>
          <h1 className="text-2xl sm:text-[32px] sm:leading-[40px] font-bold text-[#163A5F] tracking-tight mt-1">
            iUlat Montalban Administrative Command Center
          </h1>
          <p className="text-[14px] leading-[20px] font-normal text-[#64748B] mt-1">
            AI-Assisted Triage, Duplicate Consolidation, Department Dispatch & Closed-Loop SLA Tracking
          </p>
        </div>

        {/* Desktop Tab Switcher */}
        <div className="hidden md:flex items-center gap-1.5 p-1 bg-[#FFFFFF] border border-[#D7E0E8] rounded-xl overflow-x-auto text-xs font-semibold shadow-2xs w-fit max-w-full">
          <button
            onClick={() => setAdminTab('overview')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
              adminTab === 'overview'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            Overview & KPIs
          </button>
          <button
            onClick={() => setAdminTab('queue')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
              adminTab === 'queue'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            <span>Triage Queue</span>
            {pendingReports > 0 && (
              <span className="px-1.5 py-0.2 bg-[#D99516] text-white rounded-full text-[10px] font-mono">
                {pendingReports}
              </span>
            )}
          </button>
          <button
            onClick={() => setAdminTab('gis')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
              adminTab === 'gis'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            GIS Hazard Map
          </button>
          <button
            onClick={() => setAdminTab('analytics')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
              adminTab === 'analytics'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            Analytics & SLA
          </button>
          <button
            onClick={() => setAdminTab('announcements')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
              adminTab === 'announcements'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            Broadcasts
          </button>
          <button
            onClick={() => setAdminTab('iso-audit')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
              adminTab === 'iso-audit'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
            }`}
          >
            ISO 25010 Audit & Team
          </button>
        </div>
      </div>

      {/* Mobile Ops Segmented Switcher (Broadcasts vs ISO Audit) */}
      {(adminTab === 'announcements' || adminTab === 'iso-audit') && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#FFFFFF] border border-[#D7E0E8] rounded-xl md:hidden text-xs font-bold shadow-2xs">
          <button
            type="button"
            onClick={() => setAdminTab('announcements')}
            className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              adminTab === 'announcements'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Broadcasts</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('iso-audit')}
            className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              adminTab === 'iso-audit'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>ISO Audit</span>
          </button>
        </div>
      )}

      {/* Error Banner if API unreachable */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 flex items-center justify-between gap-3 text-xs text-[#C62828]">
          <span className="font-semibold">{errorMessage}</span>
          <button
            type="button"
            onClick={() => onRefreshReports()}
            className="px-3 py-1.5 rounded-lg bg-[#C62828] text-white font-semibold shrink-0"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* OVERVIEW TAB */}
      {adminTab === 'overview' && (
        <div className="space-y-6">
          {/* 5 Live MongoDB KPI Cards Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Total Reports
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#163A5F]">
                {totalReports}
              </div>
              <div className="text-[11px] text-[#64748B]">Live MongoDB records</div>
            </div>

            <div className="p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D99516]">
                Pending Reports
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#D99516]">
                {pendingReports}
              </div>
              <div className="text-[11px] text-[#64748B]">Awaiting verification</div>
            </div>

            <div className="p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#805500]">
                Under Review
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#805500]">
                {underReview}
              </div>
              <div className="text-[11px] text-[#64748B]">Triage & assessment</div>
            </div>

            <div className="p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F7375]">
                In Progress
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0F7375]">
                {inProgress}
              </div>
              <div className="text-[11px] text-[#64748B]">Active municipal crews</div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#21865B]">
                Resolved
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[#21865B]">
                {resolved}
              </div>
              <div className="text-[11px] text-[#64748B]">{resolutionRate}% resolution rate</div>
            </div>
          </div>

          {/* Quick Split: Active Triage Table & Municipal Departments Status */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Incoming Critical Triage */}
            <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4">
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[18px] sm:text-[20px] leading-[28px] font-bold text-[#163A5F]">
                    Incoming Reports Triage Stream
                  </h3>
                  <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                    Live MongoDB hazard records — inspect, edit status, dispatch crews, or delete
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRefreshReports()}
                    title="Sync latest database records"
                    aria-label="Refresh reports from database"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#D7E0E8] text-[#64748B] hover:text-[#163A5F] hover:bg-[#F4F7FA] transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={() => setAdminTab('queue')}
                    className="text-xs font-semibold text-[#0F7375] hover:text-[#0B5A5C] hover:underline flex items-center gap-1 whitespace-nowrap min-h-[36px]"
                  >
                    <span className="sm:hidden">Full Queue</span>
                    <span className="hidden sm:inline">View Full Queue</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </div>

              {isLoading && reports.length === 0 && (
                <div className="p-8 text-center text-xs text-[#64748B]">
                  Loading hazard reports from MongoDB (esumbongmo)...
                </div>
              )}

              {/* Mobile Incoming Triage Cards (< md) */}
              <div className="md:hidden space-y-3">
                {reports.slice(0, 6).map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl border border-[#D7E0E8] bg-[#F4F7FA]/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#163A5F]">
                        {r.ticketNumber}
                      </span>
                      <span
                        className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md font-bold text-[10px] ${getStatusBadgeClass(
                          r.status
                        )}`}
                      >
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-bold text-[#172B3A] line-clamp-1">{r.title}</div>
                      <div className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-[#C62828] shrink-0" />
                        <span className="truncate">{r.location.streetOrLandmark}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-medium text-[#64748B] truncate">
                        {r.category.replace(/_/g, ' ')} · {r.citizenName.split(' ')[0]}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenViewReport(r)}
                          aria-label={`View ${r.ticketNumber}`}
                          className="min-h-[38px] px-2.5 py-1.5 border border-[#D7E0E8] bg-[#FFFFFF] text-[#172B3A] rounded-lg text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(r)}
                          className="min-h-[38px] px-3 py-1.5 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(r);
                          }}
                          aria-label={`Delete ${r.ticketNumber}`}
                          className="min-h-[38px] px-2.5 py-1.5 bg-[#C62828]/10 hover:bg-[#C62828] text-[#C62828] hover:text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D7E0E8] text-[#64748B] uppercase tracking-wider font-semibold">
                      <th className="py-2.5 px-3">Ticket ID</th>
                      <th className="py-2.5 px-3">Incident Title</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7E0E8]/60">
                    {reports.slice(0, 6).map((r) => (
                      <tr key={r.id} className="hover:bg-[#F4F7FA] transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-[#163A5F] whitespace-nowrap">
                          {r.ticketNumber}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#172B3A] line-clamp-1 max-w-[180px]">
                            {r.title}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            By {r.citizenName}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded-md bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] font-medium">
                            {r.category.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#64748B] max-w-[140px] truncate">
                          {r.location.streetOrLandmark}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md font-bold text-[10px] ${getStatusBadgeClass(
                              r.status
                            )}`}
                          >
                            {r.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenViewReport(r)}
                              title="View full report record"
                              aria-label={`View ${r.ticketNumber}`}
                              className="p-1.5 border border-[#D7E0E8] hover:border-[#0F7375] text-[#172B3A] hover:text-[#0F7375] rounded-md transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(r)}
                              className="px-2.5 py-1 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(r);
                              }}
                              title="Delete report"
                              aria-label={`Delete ${r.ticketNumber}`}
                              className="p-1.5 bg-[#C62828]/10 hover:bg-[#C62828] text-[#C62828] hover:text-white rounded-md transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Col: Municipal Department SLA & Workloads */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4">
              <div className="border-b border-[#D7E0E8] pb-3">
                <h3 className="text-[18px] sm:text-[20px] leading-[28px] font-bold text-[#163A5F]">
                  Municipal Department Status
                </h3>
                <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                  Active field units and SLA adherence
                </p>
              </div>

              <div className="space-y-3">
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <div
                    key={dept.name}
                    className="p-3 rounded-xl border border-[#D7E0E8] hover:border-[#0F7375]/50 bg-[#F4F7FA] space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#172B3A]">
                      <span>{dept.shortName}</span>
                      <span className="font-mono text-[#21865B]">{dept.slaRate}% SLA</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Head: {dept.head}</span>
                      <span className="font-mono text-[#163A5F] font-semibold">{dept.activeCrews} crews on-call</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUEUE TAB: Full table (desktop) & triage cards (mobile), filtering, duplicate grouping */}
      {adminTab === 'queue' && (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-[24px] sm:leading-[32px] font-bold text-[#163A5F]">
                Incident Triage & Task Management
              </h2>
              <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                Filter by department, status, severity, or search by ticket / keyword
              </p>
            </div>

            {/* Search Box */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket, street, or citizen..."
                className="w-full min-h-[44px] md:min-h-0 pl-9 pr-3 py-2 md:py-1.5 text-sm md:text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl md:rounded-lg focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              />
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 p-3 bg-[#F4F7FA] rounded-xl border border-[#D7E0E8] text-xs">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-[#64748B] font-semibold shrink-0">Category:</span>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 bg-[#FFFFFF] border border-[#D7E0E8] text-[#172B3A] rounded-lg sm:rounded-md px-2.5 py-1.5 sm:py-1 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#0F7375]"
              >
                <option value="ALL">All Categories</option>
                <option value="ROAD_HAZARD">Road Hazard</option>
                <option value="FLOODING">Flooding</option>
                <option value="ELECTRICAL_HAZARD">Electrical</option>
                <option value="STREETLIGHT_DEFECT">Streetlight</option>
                <option value="WATER_LEAK">Water Leak</option>
                <option value="FALLEN_DEBRIS">Fallen Debris</option>
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-[#64748B] font-semibold shrink-0">Status:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 bg-[#FFFFFF] border border-[#D7E0E8] text-[#172B3A] rounded-lg sm:rounded-md px-2.5 py-1.5 sm:py-1 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#0F7375]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-[#64748B] font-semibold shrink-0">Severity:</span>
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 bg-[#FFFFFF] border border-[#D7E0E8] text-[#172B3A] rounded-lg sm:rounded-md px-2.5 py-1.5 sm:py-1 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#0F7375]"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div className="sm:ml-auto text-[#64748B] font-mono text-[11px]">
              Showing {filteredReports.length} of {reports.length} reports
            </div>
          </div>

          {/* Mobile Triage Card List (< md) */}
          <div className="md:hidden space-y-3">
            {filteredReports.map((report) => {
              const sla = calculateSLAStatus(report);
              return (
                <div
                  key={report.id}
                  className="p-4 rounded-2xl border border-[#D7E0E8] bg-[#FFFFFF] shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#163A5F] whitespace-nowrap">
                        {report.ticketNumber}
                      </span>
                      <span
                        className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          report.severity === 'CRITICAL'
                            ? 'bg-[#C62828] text-white'
                            : report.severity === 'HIGH'
                            ? 'bg-[#D99516] text-white'
                            : 'bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A]'
                        }`}
                      >
                        {report.severity}
                      </span>
                    </div>

                    <span
                      className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-md font-bold text-[10px] ${getStatusBadgeClass(
                        report.status
                      )}`}
                    >
                      {report.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#172B3A] leading-snug">{report.title}</h3>
                    <p className="text-xs text-[#64748B] line-clamp-2">{report.description}</p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F4F7FA] border border-[#D7E0E8] text-[11px] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#172B3A] font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                      <span className="truncate">{report.location.streetOrLandmark}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[#64748B]">
                      <span className="truncate">{report.assignedDepartment || 'Pending Assignment'}</span>
                      <span className={`font-mono shrink-0 ${sla.isBreached ? 'text-[#C62828] font-bold' : ''}`}>
                        {sla.isBreached ? 'SLA Breached' : `${sla.hoursRemaining}h SLA`}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenViewReport(report)}
                      className="min-h-[42px] py-2 border border-[#D7E0E8] bg-[#F4F7FA] hover:bg-[#FFFFFF] text-[#172B3A] rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(report)}
                      className="min-h-[42px] py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(report);
                      }}
                      className="min-h-[42px] py-2 bg-[#C62828]/10 hover:bg-[#C62828] text-[#C62828] hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#D7E0E8] text-[#64748B] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3">Ticket / ID</th>
                  <th className="py-3 px-3">Subject / Description</th>
                  <th className="py-3 px-3">AI Triage / Dept</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Severity & SLA</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E0E8]/60">
                {filteredReports.map((report) => {
                  const sla = calculateSLAStatus(report);
                  return (
                    <tr key={report.id} className="hover:bg-[#F4F7FA] transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-[#163A5F] whitespace-nowrap">
                          {report.ticketNumber}
                        </span>
                        <div className="font-mono text-[10px] text-[#64748B]">
                          DB ID #{report.id}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-[#172B3A] line-clamp-1 max-w-xs">
                          {report.title}
                        </div>
                        <div className="text-[#64748B] text-[11px] line-clamp-1 max-w-xs">
                          {report.description}
                        </div>
                        <div className="text-[10px] text-[#64748B] mt-0.5">
                          Reporter: {report.citizenName} ({report.citizenEmail})
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#172B3A] whitespace-nowrap">
                          {report.category.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[#64748B] text-[11px] truncate max-w-[180px]">
                          {report.assignedDepartment || 'Pending Assignment'}
                        </div>
                        {report.aiConfidence && (
                          <div className="text-[10px] text-[#0F7375] font-semibold flex items-center gap-1 mt-0.5">
                            <Sparkles className="w-3 h-3" />
                            <span>AI Confidence: {Math.round(report.aiConfidence * 100)}%</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-medium text-[#172B3A]">
                          {report.location.streetOrLandmark}
                        </div>
                        <div className="text-[#64748B] text-[10px]">
                          {report.location.barangay}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md font-bold text-[10px] ${
                            report.severity === 'CRITICAL'
                              ? 'bg-[#C62828] text-white'
                              : report.severity === 'HIGH'
                              ? 'bg-[#D99516] text-white'
                              : 'bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A]'
                          }`}
                        >
                          {report.severity}
                        </span>
                        <div className="text-[10px] font-mono text-[#64748B] mt-1">
                          {sla.isBreached ? (
                            <span className="text-[#C62828] font-bold">SLA Breached</span>
                          ) : (
                            <span>{sla.hoursRemaining}h remaining</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-lg font-bold text-[10px] ${getStatusBadgeClass(
                            report.status
                          )}`}
                        >
                          {report.status.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenViewReport(report)}
                            title="View full record"
                            aria-label={`View ${report.ticketNumber}`}
                            className="p-1.5 border border-[#D7E0E8] hover:border-[#0F7375] text-[#172B3A] hover:text-[#0F7375] rounded-md transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(report)}
                            className="px-2.5 py-1 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-md text-[11px] font-semibold transition"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(report);
                            }}
                            title="Delete record"
                            aria-label={`Delete ${report.ticketNumber}`}
                            className="p-1.5 bg-[#C62828]/10 hover:bg-[#C62828] text-[#C62828] hover:text-white rounded-md transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GIS HAZARD MAP TAB */}
      {adminTab === 'gis' && (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-[24px] sm:leading-[32px] font-bold text-[#163A5F]">
                Montalban Municipal GIS Incident Command Map
              </h2>
              <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                Live spatial mapping of potholes, flooding points, electric hazards, and streetlighting in Rodriguez (Montalban), Rizal
              </p>
            </div>
            <div className="text-xs text-[#64748B] font-mono">
              Total Plotted Incidents: {reports.length}
            </div>
          </div>

          <InteractiveMap reports={reports} height="460px" />
        </div>
      )}

      {/* ANALYTICS & SLA TAB */}
      {adminTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4">
              <h3 className="text-base font-bold text-[#163A5F]">
                Reports by Hazard Category
              </h3>
              <div className="space-y-3">
                {[
                  { cat: 'ROAD_HAZARD', label: 'Road Hazards & Potholes', count: reports.filter((r) => r.category === 'ROAD_HAZARD').length, color: 'bg-[#163A5F]' },
                  { cat: 'FLOODING', label: 'Flooding & Gutter Inlets', count: reports.filter((r) => r.category === 'FLOODING').length, color: 'bg-[#0F7375]' },
                  { cat: 'ELECTRICAL_HAZARD', label: 'Electrical & Fallen Posts', count: reports.filter((r) => r.category === 'ELECTRICAL_HAZARD').length, color: 'bg-[#D99516]' },
                  { cat: 'STREETLIGHT_DEFECT', label: 'Streetlight Defects', count: reports.filter((r) => r.category === 'STREETLIGHT_DEFECT').length, color: 'bg-[#805500]' },
                  { cat: 'WATER_LEAK', label: 'Water Main Leaks', count: reports.filter((r) => r.category === 'WATER_LEAK').length, color: 'bg-[#21865B]' },
                ].map((item) => {
                  const pct = totalReports ? Math.round((item.count / totalReports) * 100) : 0;
                  return (
                    <div key={item.cat} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold text-[#172B3A]">
                        <span>{item.label}</span>
                        <span className="font-mono">{item.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-[#F4F7FA] rounded-full overflow-hidden border border-[#D7E0E8]/50">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Barangay Hotspots (Live MongoDB Aggregation) */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4">
              <h3 className="text-base font-bold text-[#163A5F]">
                Barangay Hazard Hotspots
              </h3>
              <div className="space-y-3">
                {barangayHotspots.length === 0 ? (
                  <div className="p-4 text-xs text-[#64748B] bg-[#F4F7FA] rounded-xl border border-[#D7E0E8]">
                    No barangay records available yet.
                  </div>
                ) : (
                  barangayHotspots.map(([name, count]) => (
                    <div
                      key={name}
                      className="p-3 bg-[#F4F7FA] rounded-xl border border-[#D7E0E8] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#172B3A]">{name}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {count >= 2 ? 'Priority Field Monitoring' : 'Active Barangay Watch'}
                        </div>
                      </div>
                      <span className="font-mono font-bold px-2 py-1 bg-[#FFFFFF] border border-[#D7E0E8] rounded-md text-[#163A5F]">
                        {count} {count === 1 ? 'case' : 'cases'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS BROADCAST TAB */}
      {adminTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Announcement Form */}
          <div className="lg:col-span-1 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#163A5F]">
                Broadcast Municipal Advisory
              </h3>
              <p className="text-xs text-[#64748B]">
                Pushes urgent road or weather alerts to citizens' mobile apps
              </p>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Advisory Title *
                </label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Typhoon Heavy Rain Warning"
                  className="w-full px-3 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Content / Guidance *
                </label>
                <textarea
                  required
                  rows={3}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Safety instructions, road detour, or emergency contacts..."
                  className="w-full px-3 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[#172B3A] mb-1">Type</label>
                  <select
                    value={annType}
                    onChange={(e) => setAnnType(e.target.value as any)}
                    className="w-full px-2 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                  >
                    <option value="WEATHER">Weather Advisory</option>
                    <option value="ROAD_WORK">Road Closure</option>
                    <option value="BROWNOUT">Power Notice</option>
                    <option value="PUBLIC_SAFETY">Public Safety</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#172B3A] mb-1">Priority</label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value as any)}
                    className="w-full px-2 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                  >
                    <option value="URGENT">Urgent Alert</option>
                    <option value="STANDARD">Standard Notice</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Issuing Department
                </label>
                <input
                  type="text"
                  value={annDept}
                  onChange={(e) => setAnnDept(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Affected Barangays
                </label>
                <input
                  type="text"
                  value={annBarangays}
                  onChange={(e) => setAnnBarangays(e.target.value)}
                  placeholder="Comma separated barangays"
                  className="w-full px-3 py-1.5 bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-xl font-semibold shadow-xs transition"
              >
                Send Broadcast to Citizens
              </button>
            </form>
          </div>

          {/* Active Broadcasts List */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-base font-bold text-[#163A5F]">
              Published Municipal Advisories ({announcements.length})
            </h3>
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="p-4 bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      ann.priority === 'URGENT'
                        ? 'bg-[#C62828] text-white'
                        : 'bg-[#0F7375] text-white'
                    }`}
                  >
                    {ann.type} · {ann.priority}
                  </span>
                  <span className="text-[#64748B] font-mono text-[11px]">
                    {new Date(ann.publishedAt).toLocaleTimeString()}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#172B3A]">{ann.title}</h4>
                <p className="text-xs text-[#64748B]">{ann.content}</p>
                <div className="text-[11px] text-[#64748B] pt-1">
                  Issued by: <strong className="text-[#172B3A]">{ann.issuingDepartment}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ISO 25010 AUDIT & TEAM TAB */}
      {adminTab === 'iso-audit' && (
        <div className="space-y-6">
          <div className="p-6 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] shadow-2xs space-y-4">
            <div className="border-b border-[#D7E0E8] pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F7375]">
                National University - CCIT Academic Topic Proposal
              </span>
              <h2 className="text-lg font-bold text-[#163A5F] mt-1">
                {PROJECT_DETAILS.title}
              </h2>
              <p className="text-xs text-[#64748B]">
                Course: {PROJECT_DETAILS.course} · Institution: {PROJECT_DETAILS.institution}
              </p>
            </div>

            {/* Team Members */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Research & Development Proponents
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {PROJECT_DETAILS.team.map((member) => (
                  <div
                    key={member.name}
                    className="p-3 bg-[#F4F7FA] rounded-xl border border-[#D7E0E8] text-xs"
                  >
                    <div className="font-bold text-[#172B3A]">{member.name}</div>
                    <div className="text-[#64748B] text-[11px]">{member.role}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SDGs */}
            <div className="space-y-2 pt-2 border-t border-[#D7E0E8]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                United Nations Sustainable Development Goals
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PROJECT_DETAILS.sdgs.map((sdg) => (
                  <div
                    key={sdg.code}
                    className="p-3 bg-[#0F7375]/8 rounded-xl border border-[#0F7375]/25 text-xs space-y-1"
                  >
                    <span className="font-bold text-[#163A5F]">{sdg.code}: {sdg.title}</span>
                    <p className="text-[#64748B] text-[11px]">{sdg.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ISO 25010 Standards Matrix (Specific Objective 5) */}
            <div className="space-y-2 pt-2 border-t border-[#D7E0E8]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                ISO/IEC 25010 Software Quality Metric Evaluation
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PROJECT_DETAILS.isoStandards.map((iso) => (
                  <div
                    key={iso.criteria}
                    className="p-3 bg-[#F4F7FA] rounded-xl border border-[#D7E0E8] text-xs space-y-1"
                  >
                    <div className="font-bold text-[#172B3A]">{iso.criteria}</div>
                    <div className="text-lg font-mono font-bold text-[#163A5F]">
                      {iso.score} <span className="text-xs text-[#64748B]">/ {iso.max}</span>
                    </div>
                    <span className="text-[10px] text-[#21865B] font-bold uppercase">
                      ✓ {iso.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Individual Report Details Modal (GET /api/reports/:id) */}
      {viewingReport && (
        <div
          className="fixed inset-0 z-[2500] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/60 backdrop-blur-xs"
          onClick={() => setViewingReport(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border-t sm:border border-[#D7E0E8] max-h-[90dvh] overflow-y-auto animate-sheet-up pb-safe"
          >
            <div className="flex items-center justify-between border-b border-[#D7E0E8] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F7375]">
                    {viewingReport.ticketNumber}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    MongoDB Record #{viewingReport.id}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#163A5F] mt-0.5">
                  Individual Hazard Report Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                aria-label="Close report details"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingView && (
              <div className="text-[11px] font-mono text-[#0F7375]">
                Syncing latest record via GET /api/reports/{viewingReport.id}...
              </div>
            )}

            <div className="rounded-xl overflow-hidden border border-[#D7E0E8]">
              <img
                src={viewingReport.mediaUrl}
                alt={viewingReport.title}
                className="w-full h-44 object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#172B3A]">{viewingReport.title}</h4>
                <span
                  className={`px-2.5 py-0.5 rounded-md font-bold text-[10px] whitespace-nowrap ${getStatusBadgeClass(
                    viewingReport.status
                  )}`}
                >
                  {viewingReport.status}
                </span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">{viewingReport.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-[#F4F7FA] border border-[#D7E0E8] text-xs">
              <div>
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Citizen Reporter</div>
                <div className="font-semibold text-[#172B3A]">{viewingReport.citizenName}</div>
                <div className="text-[11px] text-[#64748B]">{viewingReport.citizenEmail}</div>
                {viewingReport.citizenPhone && (
                  <div className="font-mono text-[11px] text-[#163A5F]">{viewingReport.citizenPhone}</div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Hazard & Location</div>
                <div className="font-semibold text-[#172B3A]">
                  {viewingReport.category.replace(/_/g, ' ')} ({viewingReport.severity})
                </div>
                <div className="text-[11px] text-[#172B3A]">{viewingReport.location.streetOrLandmark}</div>
                <div className="text-[11px] text-[#64748B]">{viewingReport.location.barangay}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Date Reported</div>
                <div className="font-mono text-[11px] text-[#172B3A]">
                  {new Date(viewingReport.createdAt).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Last Updated</div>
                <div className="font-mono text-[11px] text-[#172B3A]">
                  {new Date(viewingReport.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = viewingReport;
                  setViewingReport(null);
                  handleOpenEditModal(target);
                }}
                className="flex-1 min-h-[42px] py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-xl text-xs font-bold transition-colors"
              >
                Edit Report / Status
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingReport;
                  setViewingReport(null);
                  setDeleteError(null);
                  setDeleteTarget(target);
                }}
                className="min-h-[42px] px-4 py-2 bg-[#C62828]/10 hover:bg-[#C62828] text-[#C62828] hover:text-white rounded-xl text-xs font-bold transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit & Dispatch Report Modal (PUT /api/reports/:id) */}
      {isEditingModalOpen && selectedReport && (
        <div className="fixed inset-0 z-[2500] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/60 backdrop-blur-xs">
          <form
            onSubmit={handleExecuteEdit}
            className="bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-3.5 shadow-2xl border-t sm:border border-[#D7E0E8] max-h-[92dvh] overflow-y-auto animate-sheet-up pb-safe"
          >
            <div className="sm:hidden flex justify-center pb-1">
              <div className="w-10 h-1.5 rounded-full bg-[#D7E0E8]" />
            </div>

            <div className="flex items-center justify-between border-b border-[#D7E0E8] pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#0F7375]">
                  {selectedReport.ticketNumber} · Record #{selectedReport.id}
                </span>
                <h3 className="text-base font-bold text-[#163A5F]">
                  Edit Hazard Report & Update Status
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                aria-label="Close edit dialog"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Editable Report Title */}
            <div>
              <label htmlFor="edit-report-title" className="block text-xs font-semibold text-[#172B3A] mb-1">
                Incident Title *
              </label>
              <input
                id="edit-report-title"
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              />
            </div>

            {/* Citizen Name & Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-report-fullname" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Reporter Full Name *
                </label>
                <input
                  id="edit-report-fullname"
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>
              <div>
                <label htmlFor="edit-report-contact" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Contact Number
                </label>
                <input
                  id="edit-report-contact"
                  type="text"
                  value={editContactNumber}
                  onChange={(e) => setEditContactNumber(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>
            </div>

            {/* Hazard Type & Severity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-report-type" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Hazard Type
                </label>
                <select
                  id="edit-report-type"
                  value={editHazardType}
                  onChange={(e) => setEditHazardType(e.target.value as HazardCategory)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs border border-[#D7E0E8] text-[#172B3A] rounded-xl bg-[#F4F7FA] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                >
                  <option value="ROAD_HAZARD">Road Hazard / Pothole</option>
                  <option value="FLOODING">Flooding / Canal Overflow</option>
                  <option value="ELECTRICAL_HAZARD">Electrical Hazard</option>
                  <option value="STREETLIGHT_DEFECT">Streetlight Defect</option>
                  <option value="WATER_LEAK">Water Main Leak</option>
                  <option value="FALLEN_DEBRIS">Fallen Debris</option>
                  <option value="OTHER">Other Public Hazard</option>
                </select>
              </div>
              <div>
                <label htmlFor="edit-report-severity" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Severity Level
                </label>
                <select
                  id="edit-report-severity"
                  value={editSeverity}
                  onChange={(e) => setEditSeverity(e.target.value as SeverityLevel)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs border border-[#D7E0E8] text-[#172B3A] rounded-xl bg-[#F4F7FA] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
            </div>

            {/* Location */}
            <div>
              <label htmlFor="edit-report-location" className="block text-xs font-semibold text-[#172B3A] mb-1">
                Location / Landmark *
              </label>
              <input
                id="edit-report-location"
                type="text"
                required
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="edit-report-desc" className="block text-xs font-semibold text-[#172B3A] mb-1">
                Incident Description *
              </label>
              <textarea
                id="edit-report-desc"
                rows={2}
                required
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              />
            </div>

            {/* Status & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#D7E0E8]">
              <div>
                <label htmlFor="edit-report-status" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Report Status
                </label>
                <select
                  id="edit-report-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as CanonicalReportStatus)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs border border-[#D7E0E8] text-[#172B3A] rounded-xl bg-[#F4F7FA] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label htmlFor="edit-report-crew" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Assigned Crew / Unit
                </label>
                <input
                  id="edit-report-crew"
                  type="text"
                  value={crewName}
                  onChange={(e) => setCrewName(e.target.value)}
                  placeholder="e.g. Road Repair Team 2"
                  className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>
            </div>

            {/* Department Selection */}
            <div>
              <label htmlFor="edit-report-dept" className="block text-xs font-semibold text-[#172B3A] mb-1">
                Assign Municipal Department
              </label>
              <select
                id="edit-report-dept"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value as MunicipalDepartment)}
                className="w-full min-h-[42px] px-3 py-2 text-xs border border-[#D7E0E8] text-[#172B3A] rounded-xl bg-[#F4F7FA] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept.name} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dispatch Note */}
            <div>
              <label htmlFor="edit-report-note" className="block text-xs font-semibold text-[#172B3A] mb-1">
                Official Dispatch / Resolution Note
              </label>
              <textarea
                id="edit-report-note"
                rows={2}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="Details of action taken, equipment deployed, or completion summary..."
                className="w-full px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
              />
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 text-xs font-semibold text-[#C62828]">
                {editError}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-semibold text-[#64748B] hover:bg-[#F4F7FA] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-semibold bg-[#163A5F] hover:bg-[#102D4B] disabled:opacity-60 text-white rounded-xl shadow-xs"
              >
                {isSavingEdit ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal (DELETE /api/reports/:id) */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[2600] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/65 backdrop-blur-xs"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-heading"
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl border-t sm:border border-[#D7E0E8] animate-sheet-up pb-safe"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C62828]/15 text-[#C62828] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 id="delete-confirm-heading" className="text-base font-bold text-[#172B3A]">
                  Confirm Hazard Report Deletion
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  This will permanently remove the selected report from the MongoDB database (<span className="font-mono">esumbongmo.hazard_reports</span>). This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-[#D7E0E8] text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#163A5F]">{deleteTarget.ticketNumber}</span>
                <span className="font-mono text-[11px] text-[#64748B]">ID #{deleteTarget.id}</span>
              </div>
              <div className="font-bold text-[#172B3A]">{deleteTarget.title}</div>
              <div className="text-[#64748B]">
                Reported by {deleteTarget.citizenName} · {deleteTarget.location.streetOrLandmark}
              </div>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 text-xs font-semibold text-[#C62828]">
                {deleteError}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-semibold text-[#64748B] bg-[#F4F7FA] hover:bg-[#D7E0E8]/60 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-bold bg-[#C62828] hover:bg-[#A61E1E] disabled:opacity-60 text-white rounded-xl shadow-xs transition-colors"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Tab Bar (LGU Command Center) */}
      <nav
        aria-label="Mobile LGU navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#D7E0E8] px-1 pb-safe shadow-[0_-4px_16px_rgba(22,58,95,0.06)]"
      >
        <div className="grid grid-cols-5 h-full items-center">
          <button
            type="button"
            onClick={() => setAdminTab('overview')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              adminTab === 'overview' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 ${adminTab === 'overview' ? 'text-[#0F7375]' : ''}`} />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('queue')}
            className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              adminTab === 'queue' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <div className="relative">
              <ClipboardList className={`w-5 h-5 ${adminTab === 'queue' ? 'text-[#0F7375]' : ''}`} />
              {pendingReports > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#D99516] text-white text-[9px] font-mono flex items-center justify-center">
                  {pendingReports}
                </span>
              )}
            </div>
            <span>Queue</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('gis')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              adminTab === 'gis' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <MapIcon className={`w-5 h-5 ${adminTab === 'gis' ? 'text-[#0F7375]' : ''}`} />
            <span>GIS Map</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('analytics')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              adminTab === 'analytics' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${adminTab === 'analytics' ? 'text-[#0F7375]' : ''}`} />
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setAdminTab(adminTab === 'announcements' ? 'iso-audit' : 'announcements')
            }
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              adminTab === 'announcements' || adminTab === 'iso-audit'
                ? 'text-[#163A5F]'
                : 'text-[#64748B]'
            }`}
          >
            <Megaphone
              className={`w-5 h-5 ${
                adminTab === 'announcements' || adminTab === 'iso-audit'
                  ? 'text-[#0F7375]'
                  : ''
              }`}
            />
            <span>Ops</span>
          </button>
        </div>
      </nav>
    </div>
  );
};