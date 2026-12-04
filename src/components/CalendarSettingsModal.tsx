import React, { useEffect } from 'react';
import { LogOut, RefreshCw, X } from 'lucide-react';
import type { CalendarSource, MemberRole } from '../types/hearth';
import type { GoogleTaskListSummary } from '../services/googleWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';

interface CalendarSettingsModalProps {
  open: boolean;
  onClose: () => void;
  isGoogleConnected: boolean;
  isLoggingIn: boolean;
  isSyncing: boolean;
  authError: string | null;
  userEmail?: string | null;
  userName?: string | null;
  calendars: CalendarSource[];
  taskLists: GoogleTaskListSummary[];
  selectedTaskListId: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onUpdateCalendar: (
    calendarId: string,
    patch: Partial<Pick<CalendarSource, 'enabled' | 'role' | 'ownerLabel'>>
  ) => void;
  onSelectTaskList: (taskListId: string | null) => void;
}

export const CalendarSettingsModal: React.FC<CalendarSettingsModalProps> = ({
  open,
  onClose,
  isGoogleConnected,
  isLoggingIn,
  isSyncing,
  authError,
  userEmail,
  userName,
  calendars,
  taskLists,
  selectedTaskListId,
  onSignIn,
  onSignOut,
  onSyncNow,
  onUpdateCalendar,
  onSelectTaskList,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-settings-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6 lg:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-4">
          <div>
            <h2
              id="calendar-settings-title"
              className="font-display text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Google Calendars &amp; Household Sync
            </h2>
            <p className="mt-1 text-sm text-[#6B655D] dark:text-[#A39E93]">
              Connect your Google account to display your personal, spouse, and family shared calendars together.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar settings"
            className="rounded-lg p-2 text-[#6B655D] hover:bg-[#F7F5F0] dark:text-[#A39E93] dark:hover:bg-[#242521]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Account Connection Section */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#F7F5F0] dark:bg-[#111210] p-4">
          {isGoogleConnected ? (
            <>
              <div>
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {userName || 'Connected Google Account'}
                </p>
                <p className="text-xs text-[#6B655D] dark:text-[#A39E93]">
                  {userEmail} · Live Google Calendar sync active
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-white dark:bg-[#1A1B18] px-3 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F7F5F0] dark:hover:bg-[#242521] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'Syncing...' : 'Refresh'}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] px-3 py-2 text-xs font-medium text-[#6B655D] dark:text-[#A39E93] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="max-w-sm">
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Currently showing sample household preview
                </p>
                <p className="mt-0.5 text-xs text-[#6B655D] dark:text-[#A39E93]">
                  Sign in with Google to load your real calendars and shared family schedules.
                </p>
              </div>
              <GoogleSignInButton
                onClick={onSignIn}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
              />
            </>
          )}
        </div>

        {authError && (
          <p className="mt-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
            {authError}
          </p>
        )}

        {/* Calendar Assignment Table */}
        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B655D] dark:text-[#A39E93]">
            Household Calendars ({calendars.length})
          </h3>
          <p className="mt-1 text-xs text-[#6B655D] dark:text-[#A39E93]">
            Choose which shared calendars appear on the Frame TV and assign each to Me, Wife, or Family.
          </p>

          <div className="mt-3 divide-y divide-[#E2DDD3] dark:divide-[#2A2B26] rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26]">
            {calendars.map((cal) => (
              <div
                key={cal.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <label className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cal.enabled}
                    onChange={(e) =>
                      onUpdateCalendar(cal.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#D6CEBE] text-[#2B4C7E] focus:ring-[#2B4C7E]"
                  />
                  <span className="truncate text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {cal.title}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Assign role for ${cal.title}`}
                    value={cal.role}
                    onChange={(e) =>
                      onUpdateCalendar(cal.id, {
                        role: e.target.value as MemberRole,
                      })
                    }
                    className="rounded-md border border-[#D6CEBE] dark:border-[#363730] bg-[#F7F5F0] dark:bg-[#111210] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    <option value="me">Me</option>
                    <option value="wife">Wife</option>
                    <option value="family">Family</option>
                  </select>

                  <input
                    type="text"
                    aria-label={`Display label for ${cal.title}`}
                    value={cal.ownerLabel}
                    maxLength={18}
                    onChange={(e) =>
                      onUpdateCalendar(cal.id, { ownerLabel: e.target.value })
                    }
                    placeholder="Label"
                    className="w-24 rounded-md border border-[#D6CEBE] dark:border-[#363730] bg-white dark:bg-[#1A1B18] px-2.5 py-1.5 text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Google Tasks Grocery Sync */}
        {isGoogleConnected && (
          <div className="mt-6 border-t border-[#E2DDD3] dark:border-[#2A2B26] pt-5">
            <label
              htmlFor="google-tasks-list-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[#6B655D] dark:text-[#A39E93]"
            >
              Optional: Sync Grocery List from Google Tasks
            </label>
            <p className="mt-1 text-xs text-[#6B655D] dark:text-[#A39E93]">
              Keep your grocery list synced with a Google Tasks list, or leave on Local / Keep Note Import.
            </p>
            <select
              id="google-tasks-list-select"
              value={selectedTaskListId || ''}
              onChange={(e) => onSelectTaskList(e.target.value || null)}
              className="mt-2 w-full rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-[#F7F5F0] dark:bg-[#111210] px-3 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              <option value="">Use Keep Note Import &amp; Local Board</option>
              {taskLists.map((list) => (
                <option key={list.id} value={list.id}>
                  Google Tasks · {list.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
