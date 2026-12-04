import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Download, Maximize2, Minimize2, Moon, Sun, WifiOff } from 'lucide-react';
import { ArtFrameOverlay } from './components/ArtFrameOverlay';
import { CalendarPanel } from './components/CalendarPanel';
import { CalendarSettingsModal } from './components/CalendarSettingsModal';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import { GroceryPanel } from './components/GroceryPanel';
import { KeepImportModal } from './components/KeepImportModal';
import { TopBar } from './components/TopBar';
import { TVSetupModal } from './components/TVSetupModal';
import {
  buildDemoEvents,
  DEMO_CALENDAR_SOURCES,
  FRAME_ARTWORKS,
  INITIAL_DEMO_GROCERIES,
} from './data/demoData';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import {
  fetchGoogleCalendars,
  fetchGoogleEvents,
  fetchGoogleTaskLists,
  fetchGoogleTasksFromList,
  getAccessToken,
  googleSignIn,
  initAuth,
  insertGoogleTaskItem,
  logout,
  updateGoogleTaskCompleted,
  type GoogleTaskListSummary,
} from './services/googleWorkspace';
import type {
  CalendarFilter,
  CalendarSource,
  DashboardView,
  DisplayTheme,
  GroceryItem,
  HouseholdEvent,
} from './types/hearth';
import {
  filterAndSortEvents,
  getNextUpcomingEvent,
  groupEventsByDay,
} from './utils/calendarLogic';
import {
  addGroceryItem,
  clearCheckedGroceries,
  removeGroceryItem,
  sortGroceryItems,
  toggleGroceryItem,
} from './utils/groceryLogic';

const STORAGE_KEYS = {
  theme: 'hearth_theme_v1',
  groceries: 'hearth_groceries_v1',
  calendarOverrides: 'hearth_calendar_overrides_v1',
  taskListId: 'hearth_google_tasklist_v1',
  artworkIndex: 'hearth_artwork_index_v1',
};

type PendingTaskMutation =
  | {
      type: 'toggle';
      item: GroceryItem;
      nextCompleted: boolean;
    }
  | {
      type: 'add';
      title: string;
    };

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [now, setNow] = useState<Date>(() => new Date());
  const [theme, setTheme] = useState<DisplayTheme>(() =>
    loadFromStorage<DisplayTheme>(STORAGE_KEYS.theme, 'light')
  );
  const [activeView, setActiveView] = useState<DashboardView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'week') return 'week';
      if (params.get('view') === 'frame') return 'frame';
    }
    return 'dashboard';
  });
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('all');
  const [artworkIndex, setArtworkIndex] = useState<number>(() =>
    loadFromStorage<number>(STORAGE_KEYS.artworkIndex, 0)
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [showTVSetup, setShowTVSetup] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [showKeepImport, setShowKeepImport] = useState(false);

  // Google Workspace State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [calendarOverrides, setCalendarOverrides] = useState<
    Record<string, Partial<CalendarSource>>
  >(() => loadFromStorage(STORAGE_KEYS.calendarOverrides, {}));

  const [calendars, setCalendars] = useState<CalendarSource[]>(() =>
    DEMO_CALENDAR_SOURCES.map((c) => ({
      ...c,
      ...(loadFromStorage<Record<string, Partial<CalendarSource>>>(
        STORAGE_KEYS.calendarOverrides,
        {}
      )[c.id] ?? {}),
    }))
  );
  const [events, setEvents] = useState<HouseholdEvent[]>(() => buildDemoEvents(new Date()));

  // Groceries & Google Tasks
  const [localGroceries, setLocalGroceries] = useState<GroceryItem[]>(() =>
    loadFromStorage<GroceryItem[]>(STORAGE_KEYS.groceries, INITIAL_DEMO_GROCERIES)
  );
  const [taskLists, setTaskLists] = useState<GoogleTaskListSummary[]>([]);
  const [selectedTaskListId, setSelectedTaskListId] = useState<string | null>(() =>
    loadFromStorage<string | null>(STORAGE_KEYS.taskListId, null)
  );
  const [taskGroceries, setTaskGroceries] = useState<GroceryItem[]>([]);
  const [groceryError, setGroceryError] = useState<string | null>(null);
  const [pendingTaskMutation, setPendingTaskMutation] =
    useState<PendingTaskMutation | null>(null);
  const [isMutatingTask, setIsMutatingTask] = useState(false);

  // Clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Theme class sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore storage quota errors
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#111210' : '#F7F5F0');
    }
  }, [theme]);

  // Persist local groceries, overrides, artwork index
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.groceries, JSON.stringify(localGroceries));
    } catch {
      // ignore
    }
  }, [localGroceries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.calendarOverrides,
        JSON.stringify(calendarOverrides)
      );
    } catch {
      // ignore
    }
  }, [calendarOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.taskListId,
        JSON.stringify(selectedTaskListId)
      );
    } catch {
      // ignore
    }
  }, [selectedTaskListId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.artworkIndex, JSON.stringify(artworkIndex));
    } catch {
      // ignore
    }
  }, [artworkIndex]);

  // Fullscreen listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const syncGoogleWorkspace = useCallback(
    async (token: string, overridesSnapshot: Record<string, Partial<CalendarSource>>) => {
      setIsSyncing(true);
      setAuthError(null);
      try {
        const [fetchedCalendars, fetchedTaskLists] = await Promise.all([
          fetchGoogleCalendars(token, overridesSnapshot),
          fetchGoogleTaskLists(token).catch(() => [] as GoogleTaskListSummary[]),
        ]);
        setCalendars(fetchedCalendars);
        setTaskLists(fetchedTaskLists);

        const fetchedEvents = await fetchGoogleEvents(token, fetchedCalendars, 7);
        setEvents(fetchedEvents);

        if (selectedTaskListId) {
          const tasks = await fetchGoogleTasksFromList(token, selectedTaskListId);
          setTaskGroceries(sortGroceryItems(tasks));
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to sync Google Workspace data.';
        setAuthError(message);
      } finally {
        setIsSyncing(false);
      }
    },
    [selectedTaskListId]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setIsGoogleConnected(true);
        void syncGoogleWorkspace(token, calendarOverrides);
      },
      () => {
        setIsGoogleConnected(false);
      }
    );
    return () => unsubscribe();
  }, [calendarOverrides, syncGoogleWorkspace]);

  // Periodic background refresh for TV display (every 5 minutes when signed in)
  useEffect(() => {
    if (!isGoogleConnected) return;
    const id = window.setInterval(() => {
      const token = getAccessToken();
      if (token) {
        void syncGoogleWorkspace(token, calendarOverrides);
      }
    }, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [isGoogleConnected, calendarOverrides, syncGoogleWorkspace]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser(user);
      setIsGoogleConnected(true);
      await syncGoogleWorkspace(accessToken, calendarOverrides);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
      setAuthError(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setIsGoogleConnected(false);
    setTaskLists([]);
    setSelectedTaskListId(null);
    setCalendars(DEMO_CALENDAR_SOURCES);
    setEvents(buildDemoEvents(new Date()));
  };

  const handleSyncNow = () => {
    const token = getAccessToken();
    if (token) {
      void syncGoogleWorkspace(token, calendarOverrides);
    } else {
      void handleSignIn();
    }
  };

  const handleUpdateCalendar = (
    calendarId: string,
    patch: Partial<Pick<CalendarSource, 'enabled' | 'role' | 'ownerLabel'>>
  ) => {
    const nextOverrides = {
      ...calendarOverrides,
      [calendarId]: {
        ...(calendarOverrides[calendarId] ?? {}),
        ...patch,
      },
    };
    setCalendarOverrides(nextOverrides);
    const nextCalendars = calendars.map((cal) =>
      cal.id === calendarId ? { ...cal, ...patch } : cal
    );
    setCalendars(nextCalendars);

    // Update existing event owner labels & roles immediately
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.calendarId !== calendarId) return ev;
        return {
          ...ev,
          role: patch.role ?? ev.role,
          ownerLabel: patch.ownerLabel ?? ev.ownerLabel,
        };
      })
    );

    const token = getAccessToken();
    if (isGoogleConnected && token && patch.enabled !== undefined) {
      void fetchGoogleEvents(token, nextCalendars, 7).then(setEvents).catch(() => {});
    }
  };

  const handleSelectTaskList = async (taskListId: string | null) => {
    setSelectedTaskListId(taskListId);
    setGroceryError(null);
    if (!taskListId) return;
    const token = getAccessToken();
    if (token) {
      try {
        const items = await fetchGoogleTasksFromList(token, taskListId);
        setTaskGroceries(sortGroceryItems(items));
      } catch (err) {
        setGroceryError(
          err instanceof Error ? err.message : 'Failed to load Google Tasks list.'
        );
      }
    }
  };

  // Active grocery list source
  const usingGoogleTasks = Boolean(isGoogleConnected && selectedTaskListId);
  const activeTaskList = taskLists.find((l) => l.id === selectedTaskListId);
  const displayedGroceries = usingGoogleTasks ? taskGroceries : localGroceries;

  const handleAddGrocery = (label: string) => {
    const validation = addGroceryItem(displayedGroceries, label, undefined, 'local');
    if (validation.error) {
      setGroceryError(validation.error);
      return;
    }
    setGroceryError(null);
    if (usingGoogleTasks && selectedTaskListId) {
      setPendingTaskMutation({ type: 'add', title: label.trim() });
    } else {
      setLocalGroceries(validation.items);
    }
  };

  const handleToggleGrocery = (item: GroceryItem) => {
    if (usingGoogleTasks && item.source === 'tasks' && item.externalTaskId) {
      setPendingTaskMutation({
        type: 'toggle',
        item,
        nextCompleted: !item.checked,
      });
    } else {
      setLocalGroceries((prev) => toggleGroceryItem(prev, item.id));
    }
  };

  const handleRemoveGrocery = (item: GroceryItem) => {
    setLocalGroceries((prev) => removeGroceryItem(prev, item.id));
  };

  const handleClearChecked = () => {
    setLocalGroceries((prev) => clearCheckedGroceries(prev));
  };

  const handleApplyKeepImport = (imported: GroceryItem[], mode: 'replace' | 'merge') => {
    setSelectedTaskListId(null);
    if (mode === 'replace') {
      setLocalGroceries(imported);
    } else {
      setLocalGroceries((prev) => {
        const existingLower = new Set(prev.map((i) => i.text.toLowerCase()));
        const uniqueNew = imported.filter(
          (i) => !existingLower.has(i.text.toLowerCase())
        );
        return sortGroceryItems([...uniqueNew, ...prev]);
      });
    }
  };

  const handleConfirmTaskMutation = async () => {
    if (!pendingTaskMutation || !selectedTaskListId) return;
    const token = getAccessToken();
    if (!token) {
      setPendingTaskMutation(null);
      setAuthError('Your Google session expired. Sign in again to update Google Tasks.');
      return;
    }

    setIsMutatingTask(true);
    try {
      if (pendingTaskMutation.type === 'toggle') {
        const { item, nextCompleted } = pendingTaskMutation;
        if (item.externalTaskId) {
          await updateGoogleTaskCompleted(
            token,
            selectedTaskListId,
            item.externalTaskId,
            nextCompleted
          );
          setTaskGroceries((prev) => toggleGroceryItem(prev, item.id));
        }
      } else if (pendingTaskMutation.type === 'add') {
        const created = await insertGoogleTaskItem(
          token,
          selectedTaskListId,
          pendingTaskMutation.title
        );
        setTaskGroceries((prev) => sortGroceryItems([created, ...prev]));
      }
      setPendingTaskMutation(null);
    } catch (err) {
      setGroceryError(
        err instanceof Error ? err.message : 'Unable to update Google Tasks.'
      );
    } finally {
      setIsMutatingTask(false);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded preview iframes
    }
  };

  const enabledIds = useMemo(
    () => new Set(calendars.filter((c) => c.enabled).map((c) => c.id)),
    [calendars]
  );

  const filteredEvents = useMemo(
    () => filterAndSortEvents(events, calendarFilter, enabledIds),
    [events, calendarFilter, enabledIds]
  );

  const dayBuckets = useMemo(
    () => groupEventsByDay(filteredEvents, now, 7),
    [filteredEvents, now]
  );

  const nextUpcomingEvent = useMemo(
    () => getNextUpcomingEvent(filteredEvents, now),
    [filteredEvents, now]
  );

  const wifeLabel = useMemo(() => {
    const wifeCal = calendars.find((c) => c.role === 'wife');
    return wifeCal?.ownerLabel || 'Wife';
  }, [calendars]);

  const currentArtwork = FRAME_ARTWORKS[artworkIndex % FRAME_ARTWORKS.length];

  const handleNextArtwork = () =>
    setArtworkIndex((i) => (i + 1) % FRAME_ARTWORKS.length);
  const handlePrevArtwork = () =>
    setArtworkIndex((i) => (i - 1 + FRAME_ARTWORKS.length) % FRAME_ARTWORKS.length);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1C1917] dark:bg-[#111210] dark:text-[#F2EFE9] transition-colors">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenTVSetup={() => setShowTVSetup(true)}
        onOpenGoogleModal={() => setShowGoogleModal(true)}
        isGoogleConnected={isGoogleConnected}
        userDisplayName={googleUser?.displayName}
      />

      {/* Workspace Filter & Display Toolbar (below TopBar per contract) */}
      <div className="border-b border-[#E5E0D5] dark:border-[#242521] bg-[#F7F5F0] dark:bg-[#111210]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-6 py-3 lg:px-10">
          {/* Calendar Role Filter Buttons */}
          <div
            role="group"
            aria-label="Filter by household member"
            className="flex items-center gap-1 rounded-lg bg-[#EDEAE2] dark:bg-[#1A1B18] p-1"
          >
            {(
              [
                { id: 'all', label: 'All Calendars' },
                { id: 'me', label: 'Me' },
                { id: 'wife', label: wifeLabel },
                { id: 'family', label: 'Family' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCalendarFilter(tab.id)}
                aria-pressed={calendarFilter === tab.id}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  calendarFilter === tab.id
                    ? 'bg-white dark:bg-[#2A2B26] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                    : 'text-[#6B655D] dark:text-[#A39E93] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Utilities: Source indicator, Offline, Theme, PWA Install, Fullscreen */}
          <div className="flex flex-wrap items-center gap-3">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] dark:text-[#E59D54]">
                <WifiOff className="h-3.5 w-3.5" />
                Offline · Cached view
              </span>
            )}

            <span className="text-xs text-[#6B655D] dark:text-[#A39E93]">
              {isGoogleConnected ? 'Google Calendar live' : 'Sample household view'}
            </span>

            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-white dark:bg-[#1A1B18] px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EDEAE2] dark:hover:bg-[#242521] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={
                theme === 'light'
                  ? 'Switch to Evening Frame dark theme'
                  : 'Switch to Gallery Matte light theme'
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-white dark:bg-[#1A1B18] px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EDEAE2] dark:hover:bg-[#242521] whitespace-nowrap"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Evening Mode
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  Gallery Matte
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit TV fullscreen' : 'Enter TV fullscreen'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-white dark:bg-[#1A1B18] px-3 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EDEAE2] dark:hover:bg-[#242521] whitespace-nowrap"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              {isFullscreen ? 'Exit Fullscreen' : 'TV Fullscreen'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Widescreen Samsung Frame TV Canvas */}
      <main className="mx-auto max-w-[1600px] px-6 py-8 lg:px-10">
        {activeView === 'week' ? (
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1fr_340px] items-start">
            <CalendarPanel
              view="week"
              buckets={dayBuckets}
              now={now}
              isLoading={isSyncing}
              artwork={currentArtwork}
              onEnterArtFrame={() => setActiveView('frame')}
              onNextArtwork={handleNextArtwork}
              onResetFilter={() => setCalendarFilter('all')}
              onOpenCalendarSettings={() => setShowGoogleModal(true)}
              isFiltered={calendarFilter !== 'all'}
            />
            <GroceryPanel
              items={displayedGroceries}
              sourceMode={usingGoogleTasks ? 'tasks' : 'keep'}
              taskListTitle={activeTaskList?.title}
              validationError={groceryError}
              onAddItem={handleAddGrocery}
              onToggleItem={handleToggleGrocery}
              onRemoveItem={handleRemoveGrocery}
              onClearChecked={handleClearChecked}
              onOpenKeepImport={() => setShowKeepImport(true)}
              onClearValidation={() => setGroceryError(null)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px] items-start">
            <CalendarPanel
              view="dashboard"
              buckets={dayBuckets}
              now={now}
              isLoading={isSyncing}
              artwork={currentArtwork}
              onEnterArtFrame={() => setActiveView('frame')}
              onNextArtwork={handleNextArtwork}
              onResetFilter={() => setCalendarFilter('all')}
              onOpenCalendarSettings={() => setShowGoogleModal(true)}
              isFiltered={calendarFilter !== 'all'}
            />
            <GroceryPanel
              items={displayedGroceries}
              sourceMode={usingGoogleTasks ? 'tasks' : 'keep'}
              taskListTitle={activeTaskList?.title}
              validationError={groceryError}
              onAddItem={handleAddGrocery}
              onToggleItem={handleToggleGrocery}
              onRemoveItem={handleRemoveGrocery}
              onClearChecked={handleClearChecked}
              onOpenKeepImport={() => setShowKeepImport(true)}
              onClearValidation={() => setGroceryError(null)}
            />
          </div>
        )}
      </main>

      {/* Ambient Samsung Frame TV Art Mode Overlay */}
      {activeView === 'frame' && (
        <ArtFrameOverlay
          artworks={FRAME_ARTWORKS}
          activeIndex={artworkIndex}
          onPrev={handlePrevArtwork}
          onNext={handleNextArtwork}
          onExit={() => setActiveView('dashboard')}
          now={now}
          nextEvent={nextUpcomingEvent}
          openGroceriesCount={displayedGroceries.filter((i) => !i.checked).length}
        />
      )}

      {/* Modals */}
      <TVSetupModal
        open={showTVSetup}
        onClose={() => setShowTVSetup(false)}
        onEnterFullscreen={() => void toggleFullscreen()}
      />

      <CalendarSettingsModal
        open={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        isGoogleConnected={isGoogleConnected}
        isLoggingIn={isLoggingIn}
        isSyncing={isSyncing}
        authError={authError}
        userEmail={googleUser?.email}
        userName={googleUser?.displayName}
        calendars={calendars}
        taskLists={taskLists}
        selectedTaskListId={selectedTaskListId}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onSyncNow={handleSyncNow}
        onUpdateCalendar={handleUpdateCalendar}
        onSelectTaskList={(id) => void handleSelectTaskList(id)}
      />

      <KeepImportModal
        open={showKeepImport}
        currentItems={localGroceries}
        onClose={() => setShowKeepImport(false)}
        onApply={handleApplyKeepImport}
      />

      <ConfirmActionModal
        open={Boolean(pendingTaskMutation)}
        title={
          pendingTaskMutation?.type === 'add'
            ? 'Add item to Google Tasks?'
            : 'Update Google Tasks item?'
        }
        description={
          pendingTaskMutation?.type === 'add'
            ? `This will add "${pendingTaskMutation.title}" to your Google Tasks list "${
                activeTaskList?.title ?? 'Groceries'
              }".`
            : pendingTaskMutation?.type === 'toggle'
            ? `This will mark "${pendingTaskMutation.item.text}" as ${
                pendingTaskMutation.nextCompleted ? 'completed' : 'active'
              } in your Google Tasks list.`
            : ''
        }
        confirmLabel="Confirm Update"
        isSubmitting={isMutatingTask}
        onConfirm={() => void handleConfirmTaskMutation()}
        onCancel={() => setPendingTaskMutation(null)}
      />
    </div>
  );
}
