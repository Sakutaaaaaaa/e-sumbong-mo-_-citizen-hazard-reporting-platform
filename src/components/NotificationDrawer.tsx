import React from 'react';
import { X, Bell, CheckCircle2, AlertTriangle, Info, ArrowRight } from 'lucide-react';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'status_update' | 'advisory' | 'system';
  read: boolean;
  ticketNumber?: string;
}

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onSelectNotification?: (notif: AppNotification) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onSelectNotification,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2500] overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#172B3A]/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 max-w-full flex sm:pl-10">
        <div className="w-full sm:w-screen sm:max-w-sm max-h-[85dvh] sm:max-h-none rounded-t-3xl sm:rounded-none bg-[#FFFFFF] shadow-2xl border-t sm:border-t-0 sm:border-l border-[#D7E0E8] flex flex-col animate-sheet-up overflow-hidden pb-safe">
          {/* Mobile Drag Handle */}
          <div className="sm:hidden bg-[#163A5F] pt-2.5 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-white/30" />
          </div>

          {/* Header */}
          <div className="px-4 py-3 sm:p-4 border-b border-[#D7E0E8] bg-[#163A5F] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 text-[#D99516] shrink-0" />
              <h3 className="text-sm font-bold text-white truncate">Notifications & Alerts</h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onMarkAllRead}
                className="min-h-[36px] px-2.5 text-xs font-semibold bg-[#805500] hover:bg-[#694500] text-white rounded-lg transition-colors"
              >
                Mark all read
              </button>
              <button
                onClick={onClose}
                aria-label="Close notifications panel"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#D7E0E8]/70 p-2.5 sm:p-2">
            {notifications.length === 0 ? (
              <div className="text-center py-12 text-[#64748B] text-xs">
                No notifications right now.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => onSelectNotification && onSelectNotification(n)}
                  className={`w-full text-left p-3.5 sm:p-3 rounded-xl transition cursor-pointer hover:bg-[#F4F7FA] min-h-[56px] ${
                    !n.read ? 'bg-[#0F7375]/8' : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {n.type === 'status_update' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#21865B]" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#D99516]" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 text-xs font-bold text-[#172B3A]">
                        <span className="leading-snug">{n.title}</span>
                        <span className="text-[10px] font-normal text-[#64748B] shrink-0">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[11px] text-[#64748B] leading-snug">{n.message}</p>
                      {n.ticketNumber && (
                        <span className="inline-block font-mono text-[10px] font-bold text-[#163A5F] bg-[#0F7375]/15 px-1.5 py-0.5 rounded">
                          {n.ticketNumber}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-[#D7E0E8] bg-[#F4F7FA] text-center text-[11px] text-[#64748B]">
            iUlat Montalban Push Notification Engine
          </div>
        </div>
      </div>
    </div>
  );
};
