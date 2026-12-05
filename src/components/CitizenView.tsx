import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  MapPin,
  Clock,
  CheckCircle2,
  ChevronRight,
  Plus,
  Star,
  PhoneCall,
  Bell,
  ArrowUpRight,
  Filter,
  ShieldAlert,
  Send,
  MessageSquare,
  LayoutList,
  Map as MapIcon,
  ClipboardCheck,
  X,
  Trash2,
  Pencil
} from 'lucide-react';
import {
  HazardReport,
  Announcement,
  EmergencyHotline,
  UpdateReportInput
} from '../types';
import { MONTALBAN_BARANGAYS } from '../data/mockData';
import { InteractiveMap } from './InteractiveMap';

interface CitizenViewProps {
  reports: HazardReport[];
  announcements: Announcement[];
  hotlines: EmergencyHotline[];
  onOpenReportModal: () => void;
  onRateResolution: (reportId: string, rating: number, comment: string) => void;
  onUpdateReport?: (
    reportId: string,
    updates: UpdateReportInput
  ) => Promise<HazardReport>;
  onDeleteReport?: (reportId: string) => Promise<void>;
  currentUserEmail: string;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRefresh?: () => void;
}

export const CitizenView: React.FC<CitizenViewProps> = ({
  reports,
  announcements,
  hotlines,
  onOpenReportModal,
  onRateResolution,
  onUpdateReport,
  onDeleteReport,
  currentUserEmail,
  isLoading = false,
  errorMessage = null,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'my-reports' | 'map' | 'announcements' | 'hotlines'>('feed');
  const [selectedReport, setSelectedReport] = useState<HazardReport | null>(null);
  const [ratingReportId, setRatingReportId] = useState<string | null>(null);
  const [starRating, setStarRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null);

  // Edit Own Report modal state
  const [editingReport, setEditingReport] = useState<HazardReport | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editCategory, setEditCategory] = useState<HazardReport['category']>('ROAD_HAZARD');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editLandmark, setEditLandmark] = useState<string>('');
  const [editBarangay, setEditBarangay] = useState<string>('');
  const [editError, setEditError] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  // Filter reports
  const filteredReports = reports.filter((r) => {
    if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
    return true;
  });

  const isOwnReport = (report: HazardReport) =>
    report.citizenEmail.toLowerCase() === currentUserEmail.toLowerCase();

  const myReports = reports.filter(isOwnReport);

  const handleOpenRating = (report: HazardReport) => {
    setRatingReportId(report.id);
    setStarRating(report.rating || 5);
    setFeedbackText(report.feedbackComment || '');
  };

  const handleSaveRating = () => {
    if (ratingReportId) {
      onRateResolution(ratingReportId, starRating, feedbackText);
      setRatingReportId(null);
    }
  };

  const handleOpenEditReport = (report: HazardReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingReport(report);
    setEditTitle(report.title || '');
    setEditCategory(report.category);
    setEditDescription(report.description || '');
    setEditLandmark(report.location?.streetOrLandmark || '');
    setEditBarangay(report.location?.barangay || MONTALBAN_BARANGAYS[0] || 'Barangay San Jose');
    setEditError('');
  };

  const handleSaveEditReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport || !onUpdateReport || isSavingEdit) return;

    if (editTitle.trim().length < 3) {
      setEditError('Ang pamagat ng report ay dapat at least 3 characters.');
      return;
    }
    if (editDescription.trim().length < 5) {
      setEditError('Maglagay ng malinaw na detalye ng hazard (at least 5 characters).');
      return;
    }

    setEditError('');
    setIsSavingEdit(true);
    try {
      const updated = await onUpdateReport(editingReport.id, {
        title: editTitle.trim(),
        category: editCategory,
        description: editDescription.trim(),
        location: editLandmark.trim(),
        barangay: editBarangay,
      } as UpdateReportInput);

      if (selectedReport?.id === updated.id) {
        setSelectedReport(updated);
      }
      setEditingReport(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Hindi ma-update ang report sa database.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteOwnReport = async (
    report: HazardReport,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    if (!onDeleteReport || deletingReportId) return;

    const confirmed = window.confirm(
      `Sigurado ka bang gusto mong i-delete nang permanente ang report na "${report.title}" (${report.ticketNumber})? Mabubura ito sa MongoDB database.`
    );
    if (!confirmed) return;

    setDeletingReportId(report.id);
    try {
      await onDeleteReport(report.id);
      if (selectedReport?.id === report.id) {
        setSelectedReport(null);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Hindi ma-delete ang report.');
    } finally {
      setDeletingReportId(null);
    }
  };

  const isResolvedStatus = (status: string) => status === 'Resolved' || status === 'RESOLVED';

  const getStatusBadgeClass = (status: string) => {
    if (status === 'Resolved' || status === 'RESOLVED') return 'bg-[#21865B] text-white';
    if (status === 'In Progress' || status === 'IN_PROGRESS') return 'bg-[#0F7375] text-white';
    if (status === 'Under Review' || status === 'TRIAGED' || status === 'ASSIGNED') {
      return 'bg-[#805500] text-white';
    }
    return 'bg-[#D99516] text-white';
  };

  const getStatusStepIndex = (status: string) => {
    switch (status) {
      case 'Pending':
      case 'SUBMITTED':
        return 1;
      case 'Under Review':
      case 'TRIAGED':
      case 'ASSIGNED':
        return 2;
      case 'In Progress':
      case 'IN_PROGRESS':
        return 3;
      case 'Resolved':
      case 'RESOLVED':
        return 4;
      default:
        return 1;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Hero Action Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#163A5F] via-[#1B4570] to-[#112D4B] text-white p-4 sm:p-6 md:p-8 shadow-md border border-[#163A5F]">
        <div className="relative z-10 max-w-2xl space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#805500] text-white text-[11px] sm:text-xs font-semibold border border-white/20 shadow-xs">
            <span>Bayan ng Montalban (Rodriguez), Rizal</span>
            <span className="hidden xs:inline">·</span>
            <span className="hidden xs:inline">24/7 Municipal Triage</span>
          </div>
          <h1 className="text-2xl sm:text-[32px] sm:leading-[40px] md:text-[40px] md:leading-[48px] font-bold tracking-tight text-white">
            Spot a hazard in Montalban? iUlat agad sa Munisipyo!
          </h1>
          <p className="text-[14px] leading-[20px] sm:text-[16px] sm:leading-[24px] font-normal text-slate-200 line-clamp-3 sm:line-clamp-none">
            Report road potholes, flooded canals, leaning electric posts, broken streetlights, or burst water mains across Rodriguez, Rizal. Instant GPS tagging, automated municipal department dispatch, and trackable status loop.
          </p>
          <div className="pt-1.5 sm:pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              onClick={onOpenReportModal}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-0 px-5 py-2.5 rounded-xl bg-[#805500] hover:bg-[#694500] text-white font-bold text-[14px] leading-[20px] shadow-md transition-all active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Submit Hazard Report</span>
            </button>
            <button
              onClick={() => setActiveTab('my-reports')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold backdrop-blur-xs border border-white/15 transition-colors"
            >
              <span>Track My Filed Reports</span>
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-[#0F7375] text-white text-xs font-mono">
                {myReports.length}
              </span>
            </button>
          </div>
        </div>

        {/* Decorative corner accent */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-8 w-64 h-64 bg-[#0F7375]/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Desktop Navigation Sub-Tabs */}
      <div className="hidden md:flex items-center gap-2 p-1.5 bg-[#FFFFFF] border border-[#D7E0E8] rounded-xl overflow-x-auto text-xs font-semibold shadow-2xs">
        <button
          onClick={() => setActiveTab('feed')}
          className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'feed'
              ? 'bg-[#163A5F] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
          }`}
        >
          Montalban Feed ({filteredReports.length})
        </button>
        <button
          onClick={() => setActiveTab('map')}
          className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'map'
              ? 'bg-[#163A5F] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
          }`}
        >
          Interactive Incident Map
        </button>
        <button
          onClick={() => setActiveTab('my-reports')}
          className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
            activeTab === 'my-reports'
              ? 'bg-[#163A5F] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
          }`}
        >
          <span>My Reports</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === 'my-reports'
                ? 'bg-white/20 text-white'
                : 'bg-[#0F7375]/15 text-[#0F7375]'
            }`}
          >
            {myReports.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'announcements'
              ? 'bg-[#163A5F] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
          }`}
        >
          Municipal Advisories ({announcements.length})
        </button>
        <button
          onClick={() => setActiveTab('hotlines')}
          className={`px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'hotlines'
              ? 'bg-[#163A5F] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]'
          }`}
        >
          Emergency Hotlines (911 & 8888)
        </button>
      </div>

      {/* Mobile Safety Segmented Toggle (between Advisories & 911 Hotlines) */}
      {(activeTab === 'announcements' || activeTab === 'hotlines') && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#FFFFFF] border border-[#D7E0E8] rounded-xl md:hidden text-xs font-bold shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'announcements'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Advisories ({announcements.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hotlines')}
            className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'hotlines'
                ? 'bg-[#163A5F] text-white shadow-xs'
                : 'text-[#64748B]'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>911 & Hotlines</span>
          </button>
        </div>
      )}

      {/* Main Tab Views */}
      {activeTab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Reports Feed Column */}
          <div className="lg:col-span-2 space-y-4">
            {/* Filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#D7E0E8]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Recent Hazards in Montalban
              </span>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#64748B]">Filter:</span>
                <select
                  aria-label="Filter hazards by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[36px] bg-[#FFFFFF] border border-[#D7E0E8] rounded-lg px-2.5 py-1 font-semibold text-[#172B3A] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] cursor-pointer"
                >
                  <option value="ALL">All Categories</option>
                  <option value="ROAD_HAZARD">Road Damage</option>
                  <option value="FLOODING">Flooding</option>
                  <option value="ELECTRICAL_HAZARD">Electrical</option>
                  <option value="STREETLIGHT_DEFECT">Streetlight</option>
                  <option value="WATER_LEAK">Water Leak</option>
                </select>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 flex items-center justify-between gap-3 text-xs text-[#C62828]">
                <span className="font-semibold">{errorMessage}</span>
                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    className="px-3 py-1 rounded-lg bg-[#C62828] text-white font-semibold shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div className="space-y-3">
              {isLoading && filteredReports.length === 0 && (
                <div className="p-8 text-center bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] text-xs text-[#64748B]">
                  Loading live hazard reports from Montalban MongoDB database...
                </div>
              )}
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  onClick={() => setSelectedReport(report)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedReport(report);
                    }
                  }}
                  className={`group p-3.5 sm:p-4 bg-[#FFFFFF] rounded-2xl sm:rounded-xl border transition-all cursor-pointer shadow-2xs hover:shadow-sm active:scale-[0.99] ${
                    selectedReport?.id === report.id
                      ? 'border-[#0F7375] ring-2 ring-[#0F7375]/20'
                      : 'border-[#D7E0E8] hover:border-[#0F7375]/50'
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Media thumbnail */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl sm:rounded-lg overflow-hidden bg-[#F4F7FA] shrink-0 border border-[#D7E0E8]">
                      <img
                        src={report.mediaUrl}
                        alt={report.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#64748B] min-w-0">
                          <span className="font-mono font-bold text-[#163A5F] shrink-0">
                            {report.ticketNumber}
                          </span>
                          <span className="hidden xs:inline">·</span>
                          <span className="hidden xs:inline truncate">{report.category.replace('_', ' ')}</span>
                        </div>
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${getStatusBadgeClass(
                            report.status
                          )}`}
                        >
                          {report.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <h3 className="text-[15px] sm:text-[16px] leading-[22px] font-bold text-[#172B3A] group-hover:text-[#0F7375] transition-colors line-clamp-1">
                        {report.title}
                      </h3>

                      <p className="text-[13px] sm:text-[14px] leading-[20px] font-normal text-[#64748B] line-clamp-2">
                        {report.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-[#64748B]">
                        <div className="flex items-center gap-1 truncate min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                          <span className="truncate">{report.location.streetOrLandmark}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#64748B] lg:hidden shrink-0" />
                        {report.duplicateCount && report.duplicateCount > 0 && (
                          <span className="hidden sm:inline text-[10px] text-[#64748B] font-medium shrink-0">
                            +{report.duplicateCount} consolidated
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Rail: Selected Incident Detail or Quick Map (Desktop) */}
          <div className="hidden lg:block space-y-4">
            {selectedReport ? (
              <div className="bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] p-5 shadow-2xs space-y-4 sticky top-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#D7E0E8] pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#0F7375]">
                      {selectedReport.ticketNumber}
                    </span>
                    <h3 className="text-sm font-bold text-[#172B3A] mt-0.5">
                      Hazard Incident Profile
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-md whitespace-nowrap ${getStatusBadgeClass(
                        selectedReport.status
                      )}`}
                    >
                      {selectedReport.status.replace(/_/g, ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedReport(null)}
                      aria-label="Close detail preview"
                      className="p-1 text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA] rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-lg overflow-hidden border border-[#D7E0E8]">
                  <img
                    src={selectedReport.mediaUrl}
                    alt={selectedReport.title}
                    className="w-full h-44 object-cover"
                  />
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-[#172B3A]">{selectedReport.title}</h4>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {selectedReport.description}
                  </p>
                </div>

                {/* Location Specs */}
                <div className="p-3 bg-[#F4F7FA] rounded-lg text-xs space-y-1.5 border border-[#D7E0E8]">
                  <div className="flex items-center gap-1.5 font-semibold text-[#172B3A]">
                    <MapPin className="w-3.5 h-3.5 text-[#C62828]" />
                    <span>{selectedReport.location.streetOrLandmark}</span>
                  </div>
                  <div className="text-[#64748B]">{selectedReport.location.barangay}</div>
                  <div className="font-mono text-[11px] text-[#64748B]">
                    GPS: {selectedReport.location.lat}, {selectedReport.location.lng}
                  </div>
                </div>

                {/* Assigned Dept & Crew */}
                {selectedReport.assignedDepartment && (
                  <div className="p-3 bg-[#0F7375]/8 rounded-lg text-xs space-y-1 border border-[#0F7375]/25">
                    <div className="text-[#163A5F] font-semibold">Assigned Municipal Office</div>
                    <div className="text-[#172B3A] font-medium">{selectedReport.assignedDepartment}</div>
                    {selectedReport.assignedCrew && (
                      <div className="text-[#0F7375] font-semibold text-[11px] mt-1">
                        Crew: {selectedReport.assignedCrew}
                      </div>
                    )}
                    {selectedReport.dispatchNote && (
                      <div className="text-[#64748B] text-[11px] italic mt-1">
                        "{selectedReport.dispatchNote}"
                      </div>
                    )}
                  </div>
                )}

                {/* Resolution note if resolved */}
                {isResolvedStatus(selectedReport.status) && (
                  <div className="p-3 bg-[#21865B]/10 rounded-lg text-xs space-y-2 border border-[#21865B]/30">
                    <div className="flex items-center gap-1.5 font-bold text-[#172B3A]">
                      <CheckCircle2 className="w-4 h-4 text-[#21865B]" />
                      <span>Issue Resolved & Verified</span>
                    </div>
                    {selectedReport.resolutionNote && (
                      <p className="text-[#172B3A] text-[11px]">{selectedReport.resolutionNote}</p>
                    )}
                    {selectedReport.rating ? (
                      <div className="flex items-center gap-1 text-[#D99516] text-xs font-semibold">
                        <span>Citizen Rating:</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= (selectedReport.rating || 0)
                                  ? 'fill-[#D99516] text-[#D99516]'
                                  : 'text-[#D7E0E8]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleOpenRating(selectedReport)}
                        className="w-full py-1.5 bg-[#21865B] hover:bg-[#1A6D4A] text-white rounded-md text-xs font-semibold transition-colors"
                      >
                        Rate City Resolution
                      </button>
                    )}
                  </div>
                )}

                {/* Edit & Delete Own Report Actions */}
                {isOwnReport(selectedReport) && (onUpdateReport || onDeleteReport) && (
                  <div className="pt-2 border-t border-[#D7E0E8] flex items-center gap-2">
                    {onUpdateReport && (
                      <button
                        type="button"
                        onClick={(e) => handleOpenEditReport(selectedReport, e)}
                        className="flex-1 min-h-[40px] py-2 px-3 rounded-lg border border-[#0F7375]/30 bg-[#0F7375]/5 hover:bg-[#0F7375] text-[#0F7375] hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Report</span>
                      </button>
                    )}
                    {onDeleteReport && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteOwnReport(selectedReport, e)}
                        disabled={deletingReportId === selectedReport.id}
                        className="flex-1 min-h-[40px] py-2 px-3 rounded-lg border border-[#C62828]/30 bg-[#C62828]/5 hover:bg-[#C62828] disabled:opacity-50 text-[#C62828] hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {deletingReportId === selectedReport.id
                            ? 'Deleting...'
                            : 'Delete'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[#FFFFFF] rounded-xl border border-[#D7E0E8] p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Interactive Mini-Map
                  </h4>
                  <button
                    onClick={() => setActiveTab('map')}
                    className="text-xs text-[#0F7375] hover:text-[#0B5A5C] hover:underline font-semibold"
                  >
                    Expand Map
                  </button>
                </div>
                <InteractiveMap
                  reports={reports}
                  height="260px"
                  onSelectReport={(r) => setSelectedReport(r)}
                />
                <p className="text-[11px] text-[#64748B] text-center">
                  Click any pin to inspect the public safety hazard report in Montalban
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Map Tab */}
      {activeTab === 'map' && (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-4 sm:p-5 space-y-3 sm:space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-[24px] sm:leading-[32px] font-bold text-[#163A5F]">
                Montalban (Rodriguez) Hazard GIS Map
              </h2>
              <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                Explore real-time verified incidents across Montalban, Rizal & mountain barangays
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#172B3A]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#163A5F]" />
                <span>Road / Pothole</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0F7375]" />
                <span>Flooding</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D99516]" />
                <span>Electrical</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#805500]" />
                <span>Streetlight</span>
              </span>
            </div>
          </div>

          <InteractiveMap
            reports={reports}
            height="440px"
            onSelectReport={(r) => setSelectedReport(r)}
          />
        </div>
      )}

      {/* My Reports & Tracking Tab */}
      {activeTab === 'my-reports' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-[24px] sm:leading-[32px] font-bold text-[#163A5F]">My Tracked Hazard Reports</h2>
              <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                Account: <strong className="text-[#172B3A]">{currentUserEmail}</strong> · Closed-loop accountability
              </p>
            </div>
            <button
              onClick={onOpenReportModal}
              className="min-h-[44px] px-4 py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
            >
              + File New Report
            </button>
          </div>

          {myReports.length === 0 ? (
            <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-8 space-y-3">
              <ShieldAlert className="w-12 h-12 text-[#D7E0E8] mx-auto" />
              <h3 className="text-base font-bold text-[#172B3A]">No Filed Reports Yet</h3>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                When you spot a pothole, flood, or broken streetlight in your neighborhood, submit a report here and follow its progress in real-time.
              </p>
              <button
                onClick={onOpenReportModal}
                className="mt-2 px-4 py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-lg text-xs font-semibold"
              >
                Submit First Report
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myReports.map((report) => {
                const stepIdx = getStatusStepIndex(report.status);
                return (
                  <div
                    key={report.id}
                    className="bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] p-6 shadow-xs space-y-6"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D7E0E8] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0F7375]">
                            {report.ticketNumber}
                          </span>
                          <span className="text-xs text-[#64748B]">·</span>
                          <span className="text-xs font-semibold text-[#172B3A]">
                            {report.category.replace('_', ' ')}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#172B3A] mt-1">
                          {report.title}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-1">
                          {report.description}
                        </p>
                        <p className="text-xs text-[#64748B] flex items-center gap-1 mt-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>
                            {report.location.streetOrLandmark}
                            {report.location.barangay ? ` · ${report.location.barangay}` : ''}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-lg ${getStatusBadgeClass(
                            report.status
                          )}`}
                        >
                          Status: {report.status.replace(/_/g, ' ')}
                        </span>

                        {onUpdateReport && (
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditReport(report, e)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#0F7375]/30 bg-[#0F7375]/5 hover:bg-[#0F7375] text-[#0F7375] hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit Report</span>
                          </button>
                        )}

                        {onDeleteReport && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteOwnReport(report, e)}
                            disabled={deletingReportId === report.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#C62828]/30 bg-[#C62828]/5 hover:bg-[#C62828] disabled:opacity-50 text-[#C62828] hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                              {deletingReportId === report.id ? 'Deleting...' : 'Delete Report'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Progress Pipeline (SDG 16 Closed Loop) */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#172B3A]">
                        Real-Time Resolution Pipeline
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        {[
                          { title: 'Pending', desc: 'Logged in MongoDB', step: 1 },
                          { title: 'Under Review', desc: 'Triage & Verification', step: 2 },
                          { title: 'In Progress', desc: 'Crews On-Site', step: 3 },
                          { title: 'Resolved', desc: 'Repaired & Cleared', step: 4 },
                        ].map((s) => {
                          const isDone = stepIdx >= s.step;
                          const isCurrent = stepIdx === s.step;
                          return (
                            <div key={s.title} className="space-y-1">
                              <div
                                className={`h-2 rounded-full transition-colors ${
                                  isDone
                                    ? isResolvedStatus(report.status)
                                      ? 'bg-[#21865B]'
                                      : 'bg-[#0F7375]'
                                    : 'bg-[#D7E0E8]'
                                }`}
                              />
                              <div
                                className={`text-[11px] font-bold ${
                                  isCurrent
                                    ? 'text-[#163A5F]'
                                    : isDone
                                    ? 'text-[#172B3A]'
                                    : 'text-[#64748B]'
                                }`}
                              >
                                {s.title}
                              </div>
                              <div className="text-[9px] text-[#64748B] hidden sm:block">
                                {s.desc}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Assigned Department Box */}
                    {report.assignedDepartment && (
                      <div className="p-3 bg-[#F4F7FA] rounded-xl border border-[#D7E0E8] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="text-[#64748B]">Handling Department:</span>{' '}
                          <strong className="text-[#172B3A]">{report.assignedDepartment}</strong>
                        </div>
                        {report.assignedCrew && (
                          <div className="text-[#0F7375] font-semibold">
                            Dispatched: <strong>{report.assignedCrew}</strong>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Resolution & Rating Action */}
                    {isResolvedStatus(report.status) && (
                      <div className="p-4 bg-[#21865B]/10 rounded-xl border border-[#21865B]/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-bold text-[#172B3A] text-sm">
                            <CheckCircle2 className="w-5 h-5 text-[#21865B]" />
                            <span>Hazard Marked Resolved by Municipal Crew</span>
                          </div>
                          {report.resolvedAt && (
                            <span className="text-xs text-[#21865B] font-mono font-semibold">
                              {new Date(report.resolvedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        {report.resolutionNote && (
                          <p className="text-xs text-[#172B3A] leading-relaxed">
                            {report.resolutionNote}
                          </p>
                        )}

                        {/* Citizen feedback review */}
                        <div className="border-t border-[#21865B]/20 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {report.rating ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 text-xs text-[#172B3A]">
                                <span className="font-semibold">Your Rating:</span>
                                <div className="flex text-[#D99516]">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-4 h-4 ${
                                        s <= (report.rating || 0)
                                          ? 'fill-[#D99516] text-[#D99516]'
                                          : 'text-[#D7E0E8]'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              {report.feedbackComment && (
                                <p className="text-xs text-[#64748B] italic">
                                  "{report.feedbackComment}"
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between w-full">
                              <span className="text-xs text-[#172B3A]">
                                How was the municipal team's response speed & quality?
                              </span>
                              <button
                                onClick={() => handleOpenRating(report)}
                                className="px-3.5 py-1.5 bg-[#21865B] hover:bg-[#1A6D4A] text-white rounded-lg text-xs font-semibold transition-colors"
                              >
                                Rate Resolution
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Announcements Tab */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-[24px] sm:leading-[32px] font-bold text-[#163A5F]">Official City Advisories</h2>
            <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
              Live safety notices, road closures, power interruptions, and weather alerts from LGU departments
            </p>
          </div>

          <div className="space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className={`p-5 rounded-2xl border transition-all ${
                  ann.priority === 'URGENT'
                    ? 'bg-[#C62828]/8 border-[#C62828]/30'
                    : 'bg-[#FFFFFF] border-[#D7E0E8]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-bold px-2.5 py-0.5 rounded-md ${
                          ann.priority === 'URGENT'
                            ? 'bg-[#C62828] text-white'
                            : 'bg-[#163A5F] text-white'
                        }`}
                      >
                        {ann.type}
                      </span>
                      <span className="text-[#64748B]">{ann.issuingDepartment}</span>
                      <span className="text-[#64748B]">·</span>
                      <span className="text-[#64748B] font-mono">
                        {new Date(ann.publishedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#172B3A]">{ann.title}</h3>

                    <p className="text-xs text-[#64748B] leading-relaxed">{ann.content}</p>

                    <div className="pt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                      <span className="font-semibold text-[#172B3A]">Affected Areas:</span>
                      <span>{ann.affectedBarangays.join(', ')}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hotlines Tab */}
      {activeTab === 'hotlines' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#805500]/10 rounded-2xl border border-[#805500]/35 flex items-start gap-3 text-[#172B3A]">
            <AlertTriangle className="w-5 h-5 text-[#805500] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <strong className="text-sm font-bold text-[#163A5F]">Life-Threatening Emergency Notice</strong>
              <p className="text-[#172B3A]">
                iUlat Montalban is intended for non-emergency public safety hazards (potholes, street flooding, fallen posts, broken streetlights). For immediate life or death emergencies, vehicular rescue, or active fires in Rodriguez, dial national 911 or Montalban MDRRMO immediately.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hotlines.map((h) => (
              <div
                key={h.id}
                className="p-5 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] shadow-2xs hover:shadow-xs transition space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F7375]">
                      {h.category}
                    </span>
                    <h3 className="text-base font-bold text-[#172B3A] mt-0.5">{h.name}</h3>
                    <p className="text-xs text-[#64748B]">{h.agency}</p>
                  </div>
                  {h.isTollFree && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#21865B] text-white">
                      Toll Free
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#64748B]">{h.description}</p>

                <div className="flex items-center justify-between pt-2 border-t border-[#D7E0E8]">
                  <span className="font-mono text-sm font-bold text-[#163A5F]">{h.number}</span>
                  <a
                    href={`tel:${h.number.replace(/[^0-9]/g, '')}`}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 bg-[#163A5F] hover:bg-[#102D4B] text-white text-xs font-semibold rounded-xl transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#D99516]" />
                    <span>Call Hotline</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Incident Detail Bottom Sheet (< lg) */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-[2450] lg:hidden flex items-end bg-[#172B3A]/60 backdrop-blur-xs"
          onClick={() => setSelectedReport(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88dvh] bg-[#FFFFFF] rounded-t-3xl shadow-2xl border-t border-[#D7E0E8] flex flex-col overflow-hidden animate-sheet-up pb-safe"
          >
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#D7E0E8]" />
            </div>

            {/* Header */}
            <div className="px-4 py-3 border-b border-[#D7E0E8] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <span className="font-mono text-xs font-bold text-[#0F7375]">
                  {selectedReport.ticketNumber}
                </span>
                <h3 className="text-sm font-bold text-[#172B3A] truncate">
                  Hazard Incident Profile
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-md whitespace-nowrap ${getStatusBadgeClass(
                    selectedReport.status
                  )}`}
                >
                  {selectedReport.status.replace(/_/g, ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  aria-label="Close incident detail"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F4F7FA]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <div className="rounded-xl overflow-hidden border border-[#D7E0E8]">
                <img
                  src={selectedReport.mediaUrl}
                  alt={selectedReport.title}
                  className="w-full h-44 object-cover"
                />
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-[#172B3A]">{selectedReport.title}</h4>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {selectedReport.description}
                </p>
              </div>

              <div className="p-3.5 bg-[#F4F7FA] rounded-xl text-xs space-y-1.5 border border-[#D7E0E8]">
                <div className="flex items-center gap-1.5 font-semibold text-[#172B3A]">
                  <MapPin className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                  <span>{selectedReport.location.streetOrLandmark}</span>
                </div>
                <div className="text-[#64748B]">{selectedReport.location.barangay}</div>
                <div className="font-mono text-[11px] text-[#64748B]">
                  GPS: {selectedReport.location.lat}, {selectedReport.location.lng}
                </div>
              </div>

              {selectedReport.assignedDepartment && (
                <div className="p-3.5 bg-[#0F7375]/8 rounded-xl text-xs space-y-1 border border-[#0F7375]/25">
                  <div className="text-[#163A5F] font-semibold">Assigned Municipal Office</div>
                  <div className="text-[#172B3A] font-medium">{selectedReport.assignedDepartment}</div>
                  {selectedReport.assignedCrew && (
                    <div className="text-[#0F7375] font-semibold text-[11px] mt-1">
                      Crew: {selectedReport.assignedCrew}
                    </div>
                  )}
                  {selectedReport.dispatchNote && (
                    <div className="text-[#64748B] text-[11px] italic mt-1">
                      "{selectedReport.dispatchNote}"
                    </div>
                  )}
                </div>
              )}

              {isResolvedStatus(selectedReport.status) && (
                <div className="p-3.5 bg-[#21865B]/10 rounded-xl text-xs space-y-2 border border-[#21865B]/30">
                  <div className="flex items-center gap-1.5 font-bold text-[#172B3A]">
                    <CheckCircle2 className="w-4 h-4 text-[#21865B]" />
                    <span>Issue Resolved & Verified</span>
                  </div>
                  {selectedReport.resolutionNote && (
                    <p className="text-[#172B3A] text-[11px]">{selectedReport.resolutionNote}</p>
                  )}
                  {selectedReport.rating ? (
                    <div className="flex items-center gap-1 text-[#D99516] text-xs font-semibold">
                      <span>Citizen Rating:</span>
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= (selectedReport.rating || 0)
                                ? 'fill-[#D99516] text-[#D99516]'
                                : 'text-[#D7E0E8]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleOpenRating(selectedReport)}
                      className="w-full min-h-[44px] py-2 bg-[#21865B] hover:bg-[#1A6D4A] text-white rounded-xl text-xs font-semibold transition-colors"
                    >
                      Rate City Resolution
                    </button>
                  )}
                </div>
              )}

              {isOwnReport(selectedReport) && (onUpdateReport || onDeleteReport) && (
                <div className="pt-2 border-t border-[#D7E0E8] flex items-center gap-2">
                  {onUpdateReport && (
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditReport(selectedReport, e)}
                      className="flex-1 min-h-[44px] py-2.5 px-3 rounded-xl border border-[#0F7375]/30 bg-[#0F7375]/5 hover:bg-[#0F7375] text-[#0F7375] hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Pencil className="w-4 h-4" />
                      <span>Edit Report</span>
                    </button>
                  )}
                  {onDeleteReport && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteOwnReport(selectedReport, e)}
                      disabled={deletingReportId === selectedReport.id}
                      className="flex-1 min-h-[44px] py-2.5 px-3 rounded-xl border border-[#C62828]/30 bg-[#C62828]/5 hover:bg-[#C62828] disabled:opacity-50 text-[#C62828] hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>
                        {deletingReportId === selectedReport.id
                          ? 'Deleting...'
                          : 'Delete Report'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Own Report Modal */}
      {editingReport && (
        <div
          className="fixed inset-0 z-[2500] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/60 backdrop-blur-xs"
          onClick={() => !isSavingEdit && setEditingReport(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-xl border-t sm:border border-[#D7E0E8] animate-sheet-up pb-safe text-[#172B3A]"
          >
            <div className="flex items-center justify-between border-b border-[#D7E0E8] pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#0F7375]">
                  {editingReport.ticketNumber}
                </span>
                <h3 className="text-base font-bold text-[#163A5F]">
                  Edit Hazard Report
                </h3>
              </div>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingReport(null)}
                aria-label="Close edit report modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B3A] hover:bg-[#F4F7FA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 text-xs text-[#C62828] flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEditReport} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Hazard Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Hazard Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as HazardReport['category'])
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                >
                  <option value="ROAD_HAZARD">Road Damage / Pothole</option>
                  <option value="FLOODING">Flooding / Clogged Canal</option>
                  <option value="ELECTRICAL_HAZARD">Electrical Hazard</option>
                  <option value="STREETLIGHT_DEFECT">Broken Streetlight</option>
                  <option value="WATER_LEAK">Water Leak / Burst Pipe</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-3 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#172B3A] mb-1">
                    Street / Landmark
                  </label>
                  <input
                    type="text"
                    value={editLandmark}
                    onChange={(e) => setEditLandmark(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#172B3A] mb-1">
                    Barangay
                  </label>
                  <select
                    value={editBarangay}
                    onChange={(e) => setEditBarangay(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                  >
                    {MONTALBAN_BARANGAYS.map((b: string) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#D7E0E8]">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => setEditingReport(null)}
                  className="px-4 py-2 rounded-xl border border-[#D7E0E8] text-[#64748B] hover:text-[#172B3A] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 rounded-xl bg-[#0F7375] hover:bg-[#0B5A5C] disabled:opacity-60 text-white font-bold shadow-xs"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolution Rating Modal (Bottom Sheet on mobile) */}
      {ratingReportId && (
        <div className="fixed inset-0 z-[2500] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/60 backdrop-blur-xs">
          <div className="bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-xl border-t sm:border border-[#D7E0E8] animate-sheet-up pb-safe">
            <div className="sm:hidden flex justify-center pb-1">
              <div className="w-10 h-1.5 rounded-full bg-[#D7E0E8]" />
            </div>

            <h3 className="text-base font-bold text-[#163A5F]">
              Rate Hazard Resolution Service
            </h3>
            <p className="text-xs text-[#64748B]">
              Your feedback is shared directly with the LGU Performance & Audit Committee (SDG 16 Accountability).
            </p>

            {/* Stars */}
            <div className="flex justify-center items-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setStarRating(star)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-8 h-8 sm:w-7 sm:h-7 ${
                      star <= starRating
                        ? 'fill-[#D99516] text-[#D99516]'
                        : 'text-[#D7E0E8]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Provide comments on repair quality, crew responsiveness, or cleanup..."
              className="w-full p-3 text-sm sm:text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#0F7375] focus:outline-hidden"
            />

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRatingReportId(null)}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-semibold text-[#64748B] hover:bg-[#F4F7FA] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRating}
                className="flex-1 min-h-[44px] py-2.5 text-xs font-semibold bg-[#163A5F] hover:bg-[#102D4B] text-white rounded-xl shadow-xs"
              >
                Submit Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile citizen navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#D7E0E8] px-1 pb-safe shadow-[0_-4px_16px_rgba(22,58,95,0.06)]"
      >
        <div className="grid grid-cols-5 h-full items-center">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              activeTab === 'feed' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <LayoutList className={`w-5 h-5 ${activeTab === 'feed' ? 'text-[#0F7375]' : ''}`} />
            <span>Feed</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              activeTab === 'map' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <MapIcon className={`w-5 h-5 ${activeTab === 'map' ? 'text-[#0F7375]' : ''}`} />
            <span>Map</span>
          </button>

          <div className="flex items-center justify-center h-full">
            <button
              type="button"
              onClick={onOpenReportModal}
              aria-label="Report a Hazard"
              className="w-12 h-11 rounded-2xl bg-[#0F7375] hover:bg-[#0B5A5C] text-white shadow-md flex flex-col items-center justify-center active:scale-95 transition-transform"
            >
              <Plus className="w-5 h-5 stroke-[2.75]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('my-reports')}
            className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              activeTab === 'my-reports' ? 'text-[#163A5F]' : 'text-[#64748B]'
            }`}
          >
            <div className="relative">
              <ClipboardCheck className={`w-5 h-5 ${activeTab === 'my-reports' ? 'text-[#0F7375]' : ''}`} />
              {myReports.length > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#163A5F] text-white text-[9px] font-mono flex items-center justify-center">
                  {myReports.length}
                </span>
              )}
            </div>
            <span>My Reports</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTab(activeTab === 'announcements' ? 'hotlines' : 'announcements')
            }
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              activeTab === 'announcements' || activeTab === 'hotlines'
                ? 'text-[#163A5F]'
                : 'text-[#64748B]'
            }`}
          >
            <PhoneCall
              className={`w-5 h-5 ${
                activeTab === 'announcements' || activeTab === 'hotlines'
                  ? 'text-[#0F7375]'
                  : ''
              }`}
            />
            <span>Safety</span>
          </button>
        </div>
      </nav>
    </div>
  );
};