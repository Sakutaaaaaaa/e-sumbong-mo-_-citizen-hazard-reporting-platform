import React, { useState, useEffect, useCallback } from 'react';
import {
  INITIAL_ANNOUNCEMENTS,
  EMERGENCY_HOTLINES,
  PROJECT_DETAILS
} from './data/mockData';
import {
  HazardReport,
  Announcement,
  AuthUser,
  ReportStats,
  CreateReportInput,
  UpdateReportInput
} from './types';
import {
  fetchReports,
  fetchReportById,
  fetchReportStats,
  createReportApi,
  updateReportApi,
  deleteReportApi
} from './services/reportApi';
import { updateUserApi, deleteUserApi } from './services/userApi';
import { Navbar } from './components/Navbar';
import { CitizenView } from './components/CitizenView';
import { AdminDashboard } from './components/AdminDashboard';
import { ReportModal } from './components/ReportModal';
import { NotificationDrawer, AppNotification } from './components/NotificationDrawer';
import { LoginPage } from './components/LoginPage';
import {
  loadAuthSession,
  saveAuthSession,
  clearAuthSession,
  isAutoStartRequested,
  DEMO_USERS
} from './utils/auth';

const EMPTY_STATS: ReportStats = {
  totalReports: 0,
  pendingReports: 0,
  underReview: 0,
  inProgress: 0,
  resolved: 0,
};

export default function App() {
  // Check if session exists or autostart is requested
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    if (isAutoStartRequested()) {
      return DEMO_USERS.resident;
    }
    return loadAuthSession();
  });

  const [currentRole, setCurrentRole] = useState<'citizen' | 'admin'>(() => {
    if (currentUser?.role) {
      return currentUser.role;
    }
    return 'citizen';
  });

  const [reports, setReports] = useState<HazardReport[]>([]);
  const [reportStats, setReportStats] = useState<ReportStats>(EMPTY_STATS);
  const [isLoadingReports, setIsLoadingReports] = useState<boolean>(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [hotlines] = useState(EMERGENCY_HOTLINES);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Fetch live hazard reports and KPI stats from Express + MongoDB backend
  const loadReportsData = useCallback(async () => {
    setIsLoadingReports(true);
    setReportsError(null);
    try {
      const [fetchedReports, fetchedStats] = await Promise.all([
        fetchReports(),
        fetchReportStats(),
      ]);
      setReports(fetchedReports);
      setReportStats(fetchedStats);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to the Montalban backend server.';
      setReportsError(msg);
    } finally {
      setIsLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    loadReportsData();
  }, [loadReportsData]);

  // Sync role when user changes
  useEffect(() => {
    if (currentUser) {
      setCurrentRole(currentUser.role);
    }
  }, [currentUser]);

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
    void loadReportsData();

    // Welcome push notification
    const welcomeNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Maligayang pagdating, ${user.name}!`,
      message:
        user.role === 'admin'
          ? `Naka-login ka bilang ${user.positionTitle || 'LGU Officer'} sa Montalban Operations Center.`
          : `Naka-login ka sa iUlat Montalban Citizen Portal. Maaari ka nang mag-sumbong ng anumang hazard sa komunidad.`,
      timestamp: 'Just now',
      type: 'status_update',
      read: false,
    };
    setNotifications((prev) => [welcomeNotif, ...prev]);
  };

  const handleLogout = () => {
    clearAuthSession();
    setCurrentUser(null);
  };

  const handleUpdateAccount = async (updates: {
    name: string;
    phone?: string;
    barangay?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) {
      return { success: false, error: 'Walang naka-login na account.' };
    }

    const res = await updateUserApi(currentUser.id, updates);
    if (!res.success || !res.user) {
      return {
        success: false,
        error: res.error || 'Hindi ma-update ang account.',
      };
    }

    setCurrentUser(res.user);
    saveAuthSession(res.user, true);

    const notifMsg: AppNotification = {
      id: `notif-${Date.now()}`,
      title: 'Account Profile Updated',
      message: `Na-update na ang pangalan at detalye ng iyong account (${res.user.name}) sa MongoDB database.`,
      timestamp: 'Just now',
      type: 'status_update',
      read: false,
    };
    setNotifications((prev) => [notifMsg, ...prev]);

    return { success: true };
  };

  const handleDeleteAccount = async (): Promise<void> => {
    if (!currentUser) return;

    const res = await deleteUserApi(currentUser.id);
    if (!res.success) {
      alert(res.error || 'Hindi ma-delete ang account.');
      return;
    }

    clearAuthSession();
    setCurrentUser(null);
  };

  // Dynamic notifications queue
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'Work Completed: Broken Streetlight Repaired',
      message: 'Rizal Electric & Municipal Lighting Division finished repairing streetlights along J.P. Rizal Avenue (IUM-2026-0053). Please rate the resolution.',
      timestamp: '4 hours ago',
      type: 'status_update',
      read: false,
      ticketNumber: 'IUM-2026-0053',
    },
    {
      id: 'notif-2',
      title: 'MDRRMO Weather Alert Broadcasted',
      message: 'Heavy rainfall warning issued for Rodriguez (Montalban), Rizal. Wawa River monitoring active.',
      timestamp: '3 hours ago',
      type: 'advisory',
      read: false,
    },
    {
      id: 'notif-3',
      title: 'Crew Dispatched to Pothole Hazard',
      message: 'Montalban Engineering Quick Response Unit was dispatched to Kasiglahan Village Phase 1 (IUM-2026-0050).',
      timestamp: '3 hours ago',
      type: 'status_update',
      read: true,
      ticketNumber: 'IUM-2026-0050',
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // CREATE: Submit report to MongoDB via POST /api/reports
  const handleSubmitReport = async (input: CreateReportInput): Promise<HazardReport> => {
    const created = await createReportApi(input);
    setReports((prev) => [created, ...prev]);
    const refreshedStats = await fetchReportStats().catch(() => null);
    if (refreshedStats) {
      setReportStats(refreshedStats);
    }

    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: 'Report Saved to Municipal Database',
      message: `Your hazard report "${created.title}" has been logged under ticket ${created.ticketNumber}.`,
      timestamp: 'Just now',
      type: 'status_update',
      read: false,
      ticketNumber: created.ticketNumber,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    return created;
  };

  // READ SINGLE: Inspect an individual record via GET /api/reports/:id
  const handleInspectReport = async (reportId: string): Promise<HazardReport> => {
    const latest = await fetchReportById(reportId);
    setReports((prev) => prev.map((r) => (r.id === latest.id ? latest : r)));
    return latest;
  };

  // UPDATE: Edit hazard report details & status via PUT /api/reports/:id
  const handleUpdateReport = async (
    reportId: string,
    updates: UpdateReportInput
  ): Promise<HazardReport> => {
    const updated = await updateReportApi(reportId, updates);
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    const refreshedStats = await fetchReportStats().catch(() => null);
    if (refreshedStats) {
      setReportStats(refreshedStats);
    }

    const notifMsg: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Report Updated: ${updated.status}`,
      message: `Ticket ${updated.ticketNumber} (${updated.title}) is now marked ${updated.status}${
        updated.assignedDepartment ? ` under ${updated.assignedDepartment}` : ''
      }.`,
      timestamp: 'Just now',
      type: 'status_update',
      read: false,
      ticketNumber: updated.ticketNumber,
    };
    setNotifications((prev) => [notifMsg, ...prev]);
    return updated;
  };

  // DELETE: Remove hazard report from MongoDB via DELETE /api/reports/:id
  const handleDeleteReport = async (reportId: string): Promise<void> => {
    const deleted = await deleteReportApi(reportId);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    const refreshedStats = await fetchReportStats().catch(() => null);
    if (refreshedStats) {
      setReportStats(refreshedStats);
    }

    const notifMsg: AppNotification = {
      id: `notif-${Date.now()}`,
      title: 'Hazard Report Removed',
      message: `Ticket ${deleted.ticketNumber} ("${deleted.title}") was permanently deleted from the MongoDB database.`,
      timestamp: 'Just now',
      type: 'status_update',
      read: false,
      ticketNumber: deleted.ticketNumber,
    };
    setNotifications((prev) => [notifMsg, ...prev]);
  };

  // Rating & feedback persisted via PUT /api/reports/:id
  const handleRateResolution = async (reportId: string, rating: number, comment: string) => {
    try {
      const updated = await updateReportApi(reportId, { rating, feedbackComment: comment });
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, rating, feedbackComment: comment } : r))
      );
    }
  };

  // Publish announcement
  const handlePublishAnnouncement = (ann: Announcement) => {
    setAnnouncements((prev) => [ann, ...prev]);

    const broadcastNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `City Advisory: ${ann.title}`,
      message: ann.content,
      timestamp: 'Just now',
      type: 'advisory',
      read: false,
    };
    setNotifications((prev) => [broadcastNotif, ...prev]);
  };

  // If user is not authenticated, display the Login Page first
  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#172B3A]">
      {/* Top Navigation */}
      <Navbar
        currentRole={currentRole}
        onChangeRole={setCurrentRole}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        unreadNotificationsCount={unreadCount}
        onToggleNotifications={() => setIsNotificationsOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onUpdateAccount={handleUpdateAccount}
        onDeleteAccount={handleDeleteAccount}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {currentRole === 'citizen' ? (
          <CitizenView
            reports={reports}
            announcements={announcements}
            hotlines={hotlines}
            onOpenReportModal={() => setIsReportModalOpen(true)}
            onRateResolution={handleRateResolution}
            onUpdateReport={handleUpdateReport}
            onDeleteReport={handleDeleteReport}
            currentUserEmail={currentUser.email}
            isLoading={isLoadingReports}
            errorMessage={reportsError}
            onRefresh={loadReportsData}
          />
        ) : (
          <AdminDashboard
            reports={reports}
            stats={reportStats}
            isLoading={isLoadingReports}
            errorMessage={reportsError}
            announcements={announcements}
            onRefreshReports={loadReportsData}
            onInspectReport={handleInspectReport}
            onUpdateReport={handleUpdateReport}
            onDeleteReport={handleDeleteReport}
            onPublishAnnouncement={handlePublishAnnouncement}
          />
        )}
      </main>

      {/* Submission Modal */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmitReport={handleSubmitReport}
        existingReports={reports}
        defaultUser={{
          name: currentUser.name,
          email: currentUser.email,
          phone: currentUser.phone,
        }}
      />

      {/* Notifications Drawer */}
      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
      />

      {/* Footer conforming to domain-native & academic project constitution */}
      <footer className="mt-8 md:mt-12 border-t border-[#D7E0E8] bg-[#FFFFFF] text-xs text-[#64748B] pt-6 pb-24 md:py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
            <img
              src="/assets/aistudio/logo_transparent_counters_f5d52fae.png"
              alt="iUlat Montalban"
              className="h-9 w-auto object-contain shrink-0 select-none"
            />
            <div className="space-y-1">
              <div className="font-bold text-[#163A5F]">
                iUlat Montalban: Citizen Reporting Platform for Public Safety Hazards · Municipality of Rodriguez (Montalban), Rizal
              </div>
              <div>
                {PROJECT_DETAILS.institution} · {PROJECT_DETAILS.course}
              </div>
              <div className="text-[11px] text-[#64748B]">
                Proponents: {PROJECT_DETAILS.team.map((t) => t.name.split(',')[0]).join(', ')}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <span className="text-[#64748B]">Aligned with:</span>
            <span className="font-semibold text-[#172B3A]">UN SDG 11 (Sustainable Cities)</span>
            <span>·</span>
            <span className="font-semibold text-[#172B3A]">UN SDG 16 (Peace & Strong Institutions)</span>
            <span>·</span>
            <span className="font-semibold text-[#0F7375]">ISO/IEC 25010 Evaluated</span>
          </div>
        </div>
      </footer>
    </div>
  );
}