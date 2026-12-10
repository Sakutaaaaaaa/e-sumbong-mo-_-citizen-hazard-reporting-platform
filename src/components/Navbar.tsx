import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Bell,
  Shield,
  LogOut,
  Trash2,
  Pencil,
  X,
  AlertCircle,
  AlertTriangle,
  ChevronDown
} from 'lucide-react';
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBarangay, setEditBarangay] = useState('');
  const [editError, setEditError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const openEditModal = () => {
    if (!currentUser) return;
    setIsMenuOpen(false);
    setEditName(currentUser.name || '');
    setEditPhone(currentUser.phone || '');
    setEditBarangay(currentUser.barangay || MONTALBAN_BARANGAYS[0] || 'Barangay San Jose');
    setEditError('');
    setIsEditOpen(true);
  };

  const openDeleteModal = () => {
    setIsMenuOpen(false);
    setIsDeleteOpen(true);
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

  const handleConfirmDelete = async () => {
    if (!onDeleteAccount || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteAccount();
      setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#D7E0E8]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 h-[56px] md:h-auto md:py-3">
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

          {/* Zone 2: Primary actions & User Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleNotifications}
              aria-label="View notifications"
              className="relative min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 text-[#64748B] hover:text-[#163A5F] hover:bg-[#F4F7FA] rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-2 right-2 sm:top-1.5 sm:right-1.5 w-2 h-2 rounded-full bg-[#805500] ring-2 ring-white" />
              )}
            </button>

            {currentRole === 'citizen' ? (
              <button
                type="button"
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
              <div ref={menuRef} className="relative pl-2 border-l border-[#D7E0E8]">
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  aria-expanded={isMenuOpen}
                  aria-haspopup="menu"
                  className={`flex items-center gap-2.5 px-2 py-1.5 rounded-xl border transition-all ${
                    isMenuOpen
                      ? 'bg-[#F4F7FA] border-[#0F7375]/50 shadow-2xs'
                      : 'bg-white border-transparent hover:bg-[#F4F7FA] hover:border-[#D7E0E8]'
                  }`}
                >
                  {/* User Initials Avatar */}
                  <div className="w-8 h-8 rounded-full bg-[#163A5F] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                    {getInitials(currentUser.name)}
                  </div>

                  {/* User Name & Subtitle */}
                  <div className="hidden sm:flex flex-col text-left min-w-0">
                    <span className="text-xs font-bold text-[#172B3A] leading-tight truncate max-w-[140px]">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] text-[#64748B] truncate max-w-[140px]">
                      {currentUser.role === 'admin'
                        ? currentUser.staffId || 'LGU Staff'
                        : currentUser.barangay || 'Citizen'}
                    </span>
                  </div>

                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-150 ${
                      isMenuOpen ? 'rotate-180 text-[#163A5F]' : ''
                    }`}
                  />
                </button>

                {/* Dropdown Panel */}
                {isMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#D7E0E8] shadow-xl py-2 z-50 origin-top-right"
                  >
                    {/* Account Summary Header */}
                    <div className="px-4 py-2.5 border-b border-[#D7E0E8] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#163A5F] truncate">
                          {currentUser.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#0F7375]/10 text-[#0F7375] shrink-0">
                          {currentUser.role === 'admin' ? 'LGU Staff' : 'Citizen'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {currentUser.email}
                      </p>
                      {currentUser.role === 'citizen' && currentUser.barangay && (
                        <p className="text-[10px] text-[#64748B] truncate">
                          {currentUser.barangay}
                        </p>
                      )}
                    </div>

                    {/* Primary Account Actions */}
                    <div className="py-1.5 px-1.5 space-y-0.5">
                      {onUpdateAccount && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={openEditModal}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#172B3A] hover:bg-[#F4F7FA] hover:text-[#0F7375] transition-colors text-left"
                        >
                          <Pencil className="w-4 h-4 text-[#0F7375] shrink-0" />
                          <span>Edit Profile</span>
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#172B3A] hover:bg-[#F4F7FA] hover:text-[#163A5F] transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4 text-[#64748B] shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    </div>

                    {/* Danger Zone */}
                    {onDeleteAccount && (
                      <div className="pt-1.5 mt-1 border-t border-[#D7E0E8] px-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={openDeleteModal}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#C62828] hover:bg-[#C62828]/8 transition-colors text-left"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                          <span>Delete Account</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Edit Account Modal */}
      {isEditOpen && currentUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => !isUpdating && setIsEditOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#D7E0E8] rounded-2xl shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4 text-[#172B3A]"
          >
            <div className="flex items-center justify-between border-b border-[#D7E0E8] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#163A5F]">Update Account Profile</h3>
                <p className="text-xs text-[#64748B]">{currentUser.email}</p>
              </div>
              <button
                type="button"
                disabled={isUpdating}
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
                  disabled={isUpdating}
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

      {/* Delete Account Confirmation Modal */}
      {isDeleteOpen && currentUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => !isDeleting && setIsDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#D7E0E8] rounded-2xl shadow-xl max-w-sm w-full p-5 sm:p-6 space-y-4 text-[#172B3A]"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#C62828]/10 text-[#C62828] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#172B3A]">Delete Account?</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Sigurado ka bang gusto mong burahin nang permanente ang account ni{' '}
                  <strong className="text-[#172B3A]">{currentUser.name}</strong> ({currentUser.email})? Hindi na ito maibabalik.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D7E0E8]">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#D7E0E8] text-xs font-semibold text-[#64748B] hover:text-[#172B3A]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-[#C62828] hover:bg-[#A92020] disabled:opacity-60 text-white text-xs font-bold shadow-xs"
              >
                {isDeleting ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};