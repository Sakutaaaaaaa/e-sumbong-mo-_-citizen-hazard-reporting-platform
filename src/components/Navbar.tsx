import React, { useState } from 'react';
import { Plus, Bell, Shield, LogOut, Trash2, Pencil, X, AlertCircle } from 'lucide-react';
import { AuthUser } from '../types';
import { MONTALBAN_BARANGAYS } from '../data/mockData';

interface NavbarProps {
  currentRole: 'citizen' | 'admin';
  onChangeRole?: (role: 'citizen' | 'admin') => void;
  onOpenReportModal: () => void;
  unreadNotificationsCount: number;
  onToggleNotifications: () => void;
  currentUser?: AuthUser | null;
  onLogout: () => void;
  onUpdateAccount?: (updates: {
    name: string;
    phone?: string;
    barangay?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onDeleteAccount?: () => Promise<void>;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onOpenReportModal,
  unreadNotificationsCount,
  onToggleNotifications,
  currentUser,
  onLogout,
  onUpdateAccount,
  onDeleteAccount,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBarangay, setEditBarangay] = useState('');
  const [editError, setEditError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const openEditModal = () => {
    if (!currentUser) return;
    setEditName(currentUser.name || '');
    setEditPhone(currentUser.phone || '');
    setEditBarangay(currentUser.barangay || MONTALBAN_BARANGAYS[0] || 'Barangay San Jose');
    setEditError('');
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateAccount || isUpdating) return;

    if (editName.trim().length < 3) {
      setEditError('Ang pangalan ay dapat at least 3 characters.');
      return;
    }

    setEditError('');
    setIsUpdating(true);
    const res = await onUpdateAccount({
      name: editName.trim(),
      phone: editPhone.trim(),
      barangay: currentUser?.role === 'citizen' ? editBarangay : undefined,
    });
    setIsUpdating(false);

    if (res.success) {
      setIsEditOpen(false);
    } else {
      setEditError(res.error || 'Hindi ma-update ang account.');
    }
  };

  const handleDeleteClick = async () => {
    if (!onDeleteAccount || isDeleting) return;
    const confirmed = window.confirm(
      `Sigurado ka bang gusto mong i-delete nang permanente ang account ni ${currentUser?.name || 'user'}? Mabubura ito sa MongoDB database.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await onDeleteAccount();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#D7E0E8]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 h-[52px] md:h-auto md:py-3">
          {/* Zone 1: Official iUlat Montalban Logo */}
          <div className="flex items-center shrink-0 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="iUlat Montalban Home"
              className="flex items-center shrink-0 py-0.5 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F7375] rounded-lg"
            >
              <img
                src="/assets/aistudio/logo_transparent_counters_f5d52fae.png"
                alt="iUlat Montalban"
                className="h-8 sm:h-9 w-auto object-contain select-none"
              />
            </a>
          </div>

          {/* Zone 2: Primary actions & user account controls */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              onClick={onToggleNotifications}
              aria-label="View notifications"
              className="relative min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:p-2 text-[#64748B] hover:text-[#163A5F] hover:bg-[#F4F7FA] rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-2 right-2 sm:top-1 sm:right-1 w-2 h-2 rounded-full bg-[#805500] ring-2 ring-white" />
              )}
            </button>

            {currentRole === 'citizen' ? (
              <button
                onClick={onOpenReportModal}
                className="hidden sm:flex px-3.5 py-2 text-xs font-bold text-white bg-[#0F7375] hover:bg-[#0B5A5C] rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 items-center gap-1.5"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Report Hazard</span>
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#163A5F]/10 border border-[#163A5F]/20 text-xs font-semibold text-[#163A5F]">
                <Shield className="w-3.5 h-3.5 text-[#0F7375]" />
                <span>LGU Staff Mode</span>
              </div>
            )}

            {currentUser && (
              <div className="flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-2 border-l border-[#D7E0E8]">
                <button
                  type="button"
                  onClick={openEditModal}
                  title="Click to edit your name and profile"
                  className="hidden lg:flex flex-col text-right hover:bg-[#F4F7FA] px-2 py-1 rounded-lg transition-colors"
                >
                  <span className="text-xs font-bold text-[#172B3A] leading-tight truncate max-w-[130px]">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-[#64748B] truncate max-w-[130px]">
                    {currentUser.role === 'admin'
                      ? currentUser.staffId || 'LGU Staff'
                      : currentUser.barangay || 'Citizen'}
                  </span>
                </button>

                {onUpdateAccount && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    aria-label="Edit account profile"
                    title="Edit your account name and details"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-[#0F7375]/30 bg-[#0F7375]/5 hover:bg-[#0F7375] text-[#0F7375] hover:text-white text-xs font-semibold gap-1.5 transition-colors"
                  >
                    <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Edit Profile</span>
                  </button>
                )}

                <button
                  onClick={onLogout}
                  aria-label="Sign out of account"
                  title={`Signed in as ${currentUser.name}. Click to log out.`}
                  className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-[#D7E0E8] hover:border-[#163A5F]/40 hover:bg-[#F4F7FA] text-[#64748B] hover:text-[#163A5F] text-xs font-semibold gap-1.5 transition-colors"
                >
                  <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>

                {onDeleteAccount && (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    disabled={isDeleting}
                    aria-label="Delete account"
                    title="Permanently delete your account from the database"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-[#C62828]/30 bg-[#C62828]/5 hover:bg-[#C62828] disabled:opacity-50 text-[#C62828] hover:text-white text-xs font-semibold gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">
                      {isDeleting ? 'Deleting...' : 'Delete Account'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Edit Account Modal */}
      {isEditOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#D7E0E8] rounded-2xl shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4 text-[#172B3A]">
            <div className="flex items-center justify-between border-b border-[#D7E0E8] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#163A5F]">Update Account Profile</h3>
                <p className="text-xs text-[#64748B]">{currentUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="Close modal"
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

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Buong Pangalan (Full Name) *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#172B3A] mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                />
              </div>

              {currentUser.role === 'citizen' && (
                <div>
                  <label className="block font-semibold text-[#172B3A] mb-1">
                    Barangay sa Montalban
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
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#D7E0E8]">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D7E0E8] text-[#64748B] hover:text-[#172B3A] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 rounded-xl bg-[#0F7375] hover:bg-[#0B5A5C] disabled:opacity-60 text-white font-bold shadow-xs"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};