import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortEvents,
  formatEventTimeRange,
  getNextUpcomingEvent,
  groupEventsByDay,
  normalizeGoogleEvent,
  suggestCalendarRole,
} from './calendarLogic';
import type { CalendarSource, HouseholdEvent } from '../types/hearth';

test('suggestCalendarRole identifies primary, family, and spouse calendars', () => {
  assert.equal(suggestCalendarRole('classiccottrell@gmail.com', true), 'me');
  assert.equal(suggestCalendarRole('Family Shared Schedule', false), 'family');
  assert.equal(suggestCalendarRole('Household Chores', false), 'family');
  assert.equal(suggestCalendarRole('Sarah Cottrell', false), 'wife');
});

test('normalizeGoogleEvent handles timed events, all-day events, and cancelled events', () => {
  const source: CalendarSource = {
    id: 'cal-1',
    title: 'Family',
    role: 'family',
    ownerLabel: 'Family',
    enabled: true,
  };

  const cancelled = normalizeGoogleEvent({ id: 'e0', status: 'cancelled' }, source);
  assert.equal(cancelled, null);

  const allDay = normalizeGoogleEvent(
    {
      id: 'e1',
      summary: 'School Holiday',
      start: { date: '2026-11-26' },
      end: { date: '2026-11-27' },
    },
    source
  );
  assert.ok(allDay);
  assert.equal(allDay.isAllDay, true);
  assert.equal(allDay.title, 'School Holiday');

  const timed = normalizeGoogleEvent(
    {
      id: 'e2',
      summary: 'Dinner',
      location: 'Home',
      start: { dateTime: '2026-11-26T18:30:00-08:00' },
      end: { dateTime: '2026-11-26T20:00:00-08:00' },
    },
    source
  );
  assert.ok(timed);
  assert.equal(timed.isAllDay, false);
  assert.equal(timed.location, 'Home');
});

test('filterAndSortEvents filters by role and places all-day events first each day', () => {
  const events: HouseholdEvent[] = [
    {
      id: '1',
      calendarId: 'c-me',
      role: 'me',
      ownerLabel: 'Me',
      title: 'Afternoon Sync',
      startIso: '2026-11-26T14:00:00',
      endIso: '2026-11-26T15:00:00',
      isAllDay: false,
    },
    {
      id: '2',
      calendarId: 'c-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Trash Day',
      startIso: '2026-11-26',
      endIso: '2026-11-26',
      isAllDay: true,
    },
    {
      id: '3',
      calendarId: 'c-wife',
      role: 'wife',
      ownerLabel: 'Sarah',
      title: 'Morning Yoga',
      startIso: '2026-11-26T08:00:00',
      endIso: '2026-11-26T09:00:00',
      isAllDay: false,
    },
  ];

  const all = filterAndSortEvents(events, 'all');
  assert.deepEqual(
    all.map((e) => e.id),
    ['2', '3', '1']
  );

  const wifeOnly = filterAndSortEvents(events, 'wife');
  assert.deepEqual(
    wifeOnly.map((e) => e.id),
    ['3']
  );
});

test('groupEventsByDay creates 7 labeled buckets and assigns events accurately', () => {
  const ref = new Date(2026, 10, 26, 9, 0, 0); // Nov 26, 2026
  const events: HouseholdEvent[] = [
    {
      id: 'today-1',
      calendarId: 'c-me',
      role: 'me',
      ownerLabel: 'Me',
      title: 'Morning Coffee',
      startIso: new Date(2026, 10, 26, 10, 0, 0).toISOString(),
      endIso: new Date(2026, 10, 26, 11, 0, 0).toISOString(),
      isAllDay: false,
    },
    {
      id: 'tmrw-1',
      calendarId: 'c-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Farmers Market',
      startIso: '2026-11-27',
      endIso: '2026-11-27',
      isAllDay: true,
    },
  ];

  const buckets = groupEventsByDay(events, ref, 7);
  assert.equal(buckets.length, 7);
  assert.equal(buckets[0].label, 'Today');
  assert.equal(buckets[0].isToday, true);
  assert.equal(buckets[0].events.length, 1);
  assert.equal(buckets[1].label, 'Tomorrow');
  assert.equal(buckets[1].events.length, 1);
});

test('formatEventTimeRange and getNextUpcomingEvent behave deterministically', () => {
  const allDay: HouseholdEvent = {
    id: 'a',
    calendarId: 'c',
    role: 'family',
    ownerLabel: 'Family',
    title: 'Holiday',
    startIso: '2026-11-26',
    endIso: '2026-11-26',
    isAllDay: true,
  };
  assert.equal(formatEventTimeRange(allDay), 'All day');

  const past: HouseholdEvent = {
    id: 'p',
    calendarId: 'c',
    role: 'me',
    ownerLabel: 'Me',
    title: 'Past Event',
    startIso: new Date(2026, 10, 26, 7, 0, 0).toISOString(),
    endIso: new Date(2026, 10, 26, 8, 0, 0).toISOString(),
    isAllDay: false,
  };
  const future: HouseholdEvent = {
    id: 'f',
    calendarId: 'c',
    role: 'wife',
    ownerLabel: 'Sarah',
    title: 'Upcoming Lunch',
    startIso: new Date(2026, 10, 26, 12, 0, 0).toISOString(),
    endIso: new Date(2026, 10, 26, 13, 0, 0).toISOString(),
    isAllDay: false,
  };

  const allDayToday: HouseholdEvent = {
    id: 'a-today',
    calendarId: 'c',
    role: 'family',
    ownerLabel: 'Family',
    title: 'Curbside Pickup',
    startIso: '2026-11-26',
    endIso: '2026-11-26',
    isAllDay: true,
  };

  const now = new Date(2026, 10, 26, 9, 30, 0);
  const next = getNextUpcomingEvent([allDayToday, past, future], now);
  assert.equal(next?.id, 'f');
});
