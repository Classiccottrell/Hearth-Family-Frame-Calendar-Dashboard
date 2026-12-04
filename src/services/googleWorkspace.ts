import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CalendarSource, GroceryItem, HouseholdEvent } from '../types/hearth';
import {
  defaultOwnerLabelForRole,
  normalizeGoogleEvent,
  suggestCalendarRole,
  type RawGoogleCalendarEvent,
} from '../utils/calendarLogic';

export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/tasks',
];

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Workspace access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logout = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};

interface GoogleCalendarListItem {
  id: string;
  summary?: string;
  primary?: boolean;
  backgroundColor?: string;
  selected?: boolean;
}

export async function fetchGoogleCalendars(
  accessToken: string,
  savedOverrides: Record<string, Partial<CalendarSource>> = {}
): Promise<CalendarSource[]> {
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Calendar list failed (${res.status}).`);
  }
  const data = (await res.json()) as { items?: GoogleCalendarListItem[] };
  const items = data.items ?? [];

  return items
    .filter((item) => !item.id.includes('#holiday@group.v.calendar.google.com') || item.selected)
    .map((item) => {
      const title = item.summary || 'Calendar';
      const override = savedOverrides[item.id];
      const role = override?.role ?? suggestCalendarRole(title, item.primary);
      const ownerLabel =
        override?.ownerLabel ?? defaultOwnerLabelForRole(role, title);
      return {
        id: item.id,
        title,
        role,
        ownerLabel,
        enabled: override?.enabled ?? (item.selected !== false),
        primary: item.primary,
        backgroundColor: item.backgroundColor,
      };
    });
}

export async function fetchGoogleEvents(
  accessToken: string,
  sources: CalendarSource[],
  daysAhead = 7
): Promise<HouseholdEvent[]> {
  const now = new Date();
  const timeMin = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0
  ).toISOString();
  const timeMaxDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysAhead,
    23,
    59,
    59
  );
  const timeMax = timeMaxDate.toISOString();

  const activeSources = sources.filter((s) => s.enabled);
  const results = await Promise.all(
    activeSources.map(async (source) => {
      const params = new URLSearchParams({
        timeMin,
        timeMax,
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '100',
      });
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
          source.id
        )}/events?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (!res.ok) {
        return [] as HouseholdEvent[];
      }
      const data = (await res.json()) as { items?: RawGoogleCalendarEvent[] };
      return (data.items ?? [])
        .map((raw) => normalizeGoogleEvent(raw, source))
        .filter((ev): ev is HouseholdEvent => ev !== null);
    })
  );

  return results.flat();
}

export interface GoogleTaskListSummary {
  id: string;
  title: string;
}

export async function fetchGoogleTaskLists(
  accessToken: string
): Promise<GoogleTaskListSummary[]> {
  const res = await fetch(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=20',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Tasks lists failed (${res.status}).`);
  }
  const data = (await res.json()) as { items?: GoogleTaskListSummary[] };
  return data.items ?? [];
}

interface RawGoogleTask {
  id: string;
  title?: string;
  status?: 'needsAction' | 'completed';
  notes?: string;
}

export async function fetchGoogleTasksFromList(
  accessToken: string,
  taskListId: string
): Promise<GroceryItem[]> {
  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
      taskListId
    )}/tasks?showCompleted=true&showHidden=false&maxResults=100`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Tasks items failed (${res.status}).`);
  }
  const data = (await res.json()) as { items?: RawGoogleTask[] };
  return (data.items ?? [])
    .filter((t) => Boolean(t.title?.trim()))
    .map((t) => ({
      id: `gtask_${t.id}`,
      text: t.title!.trim(),
      checked: t.status === 'completed',
      aisle: t.notes?.trim() || undefined,
      source: 'tasks' as const,
      externalTaskId: t.id,
      externalTaskListId: taskListId,
    }));
}

export async function updateGoogleTaskCompleted(
  accessToken: string,
  taskListId: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
      taskListId
    )}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: completed ? 'completed' : 'needsAction',
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to update Google Task (${res.status}).`);
  }
}

export async function insertGoogleTaskItem(
  accessToken: string,
  taskListId: string,
  title: string
): Promise<GroceryItem> {
  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
      taskListId
    )}/tasks`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to add Google Task (${res.status}).`);
  }
  const created = (await res.json()) as RawGoogleTask;
  return {
    id: `gtask_${created.id}`,
    text: created.title || title,
    checked: false,
    source: 'tasks',
    externalTaskId: created.id,
    externalTaskListId: taskListId,
  };
}
