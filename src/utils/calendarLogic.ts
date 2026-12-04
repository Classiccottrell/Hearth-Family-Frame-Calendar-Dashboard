import type {
  CalendarFilter,
  CalendarSource,
  DayEventBucket,
  HouseholdEvent,
  MemberRole,
} from '../types/hearth';

export interface RawGoogleCalendarEvent {
  id?: string;
  summary?: string;
  status?: string;
  location?: string;
  description?: string;
  start?: {
    dateTime?: string;
    date?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
  };
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseEventDate(iso: string, isAllDay: boolean): Date {
  if (isAllDay && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  return new Date(iso);
}

export function suggestCalendarRole(summary: string, primary?: boolean): MemberRole {
  if (primary) return 'me';
  const lower = summary.toLowerCase();
  if (
    lower.includes('family') ||
    lower.includes('household') ||
    lower.includes('home') ||
    lower.includes('shared') ||
    lower.includes('kids')
  ) {
    return 'family';
  }
  return 'wife';
}

export function defaultOwnerLabelForRole(role: MemberRole, calendarTitle?: string): string {
  if (role === 'me') return 'Me';
  if (role === 'wife') {
    if (calendarTitle && !calendarTitle.includes('@') && calendarTitle.length <= 18) {
      return calendarTitle;
    }
    return 'Wife';
  }
  return 'Family';
}

export function normalizeGoogleEvent(
  raw: RawGoogleCalendarEvent,
  source: CalendarSource
): HouseholdEvent | null {
  if (!raw.id || raw.status === 'cancelled') return null;
  const isAllDay = Boolean(raw.start?.date && !raw.start?.dateTime);
  const startIso = raw.start?.dateTime ?? raw.start?.date;
  const endIso = raw.end?.dateTime ?? raw.end?.date ?? startIso;

  if (!startIso || !endIso) return null;

  return {
    id: `${source.id}::${raw.id}`,
    calendarId: source.id,
    role: source.role,
    ownerLabel: source.ownerLabel,
    title: (raw.summary || 'Untitled Event').trim(),
    startIso,
    endIso,
    isAllDay,
    location: raw.location?.trim() || undefined,
    description: raw.description?.trim() || undefined,
  };
}

export function filterAndSortEvents(
  events: HouseholdEvent[],
  filter: CalendarFilter,
  enabledCalendarIds?: Set<string>
): HouseholdEvent[] {
  return events
    .filter((ev) => {
      if (enabledCalendarIds && !enabledCalendarIds.has(ev.calendarId)) {
        return false;
      }
      if (filter !== 'all' && ev.role !== filter) {
        return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const aDate = parseEventDate(a.startIso, a.isAllDay);
      const bDate = parseEventDate(b.startIso, b.isAllDay);
      const aKey = toLocalDateKey(aDate);
      const bKey = toLocalDateKey(bDate);
      if (aKey !== bKey) {
        return aKey.localeCompare(bKey);
      }
      if (a.isAllDay !== b.isAllDay) {
        return a.isAllDay ? -1 : 1;
      }
      return aDate.getTime() - bDate.getTime();
    });
}

export function groupEventsByDay(
  events: HouseholdEvent[],
  referenceDate: Date,
  daysCount = 7
): DayEventBucket[] {
  const startOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );

  const buckets: DayEventBucket[] = [];
  const bucketMap = new Map<string, DayEventBucket>();

  for (let i = 0; i < daysCount; i++) {
    const dayDate = new Date(startOfToday);
    dayDate.setDate(startOfToday.getDate() + i);
    const dateKey = toLocalDateKey(dayDate);

    let label: string;
    if (i === 0) {
      label = 'Today';
    } else if (i === 1) {
      label = 'Tomorrow';
    } else {
      label = dayDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }

    const sublabel = dayDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });

    const bucket: DayEventBucket = {
      dateKey,
      label,
      sublabel,
      isToday: i === 0,
      events: [],
    };
    buckets.push(bucket);
    bucketMap.set(dateKey, bucket);
  }

  for (const ev of events) {
    const start = parseEventDate(ev.startIso, ev.isAllDay);
    const key = toLocalDateKey(start);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.events.push(ev);
    }
  }

  return buckets;
}

export function formatEventTimeRange(event: HouseholdEvent): string {
  if (event.isAllDay) return 'All day';
  const start = new Date(event.startIso);
  const end = new Date(event.endIso);
  const startStr = start.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const endStr = end.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return startStr === endStr ? startStr : `${startStr} – ${endStr}`;
}

export function formatCompactStartTime(event: HouseholdEvent): string {
  if (event.isAllDay) return 'All day';
  const start = new Date(event.startIso);
  return start.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getNextUpcomingEvent(
  events: HouseholdEvent[],
  now: Date
): HouseholdEvent | null {
  const nowMs = now.getTime();
  const todayKey = toLocalDateKey(now);

  const nextTimed = events.find(
    (ev) => !ev.isAllDay && new Date(ev.endIso).getTime() >= nowMs
  );
  if (nextTimed) {
    return nextTimed;
  }

  const nextAllDay = events.find(
    (ev) => ev.isAllDay && toLocalDateKey(parseEventDate(ev.startIso, true)) >= todayKey
  );
  return nextAllDay ?? null;
}
