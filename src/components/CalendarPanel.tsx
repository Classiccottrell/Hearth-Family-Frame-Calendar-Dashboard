import React from 'react';
import { ChevronRight } from 'lucide-react';
import type {
  DashboardView,
  DayEventBucket,
  GalleryArtwork,
  HouseholdEvent,
  MemberRole,
} from '../types/hearth';
import {
  formatCompactStartTime,
  formatEventTimeRange,
  getNextUpcomingEvent,
} from '../utils/calendarLogic';

interface CalendarPanelProps {
  view: Exclude<DashboardView, 'frame'>;
  buckets: DayEventBucket[];
  now: Date;
  isLoading: boolean;
  artwork: GalleryArtwork;
  onEnterArtFrame: () => void;
  onNextArtwork: () => void;
  onResetFilter: () => void;
  onOpenCalendarSettings: () => void;
  isFiltered: boolean;
}

function getRoleAccentText(role: MemberRole): string {
  switch (role) {
    case 'me':
      return 'text-[#2B4C7E] dark:text-[#8FB0E3]';
    case 'wife':
      return 'text-[#3B6E5C] dark:text-[#84C2AB]';
    case 'family':
      return 'text-[#B45309] dark:text-[#E59D54]';
  }
}

const EventRow: React.FC<{ event: HouseholdEvent }> = ({ event }) => {
  return (
    <div className="group flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-5 border-b border-[#E5E0D5] dark:border-[#242521] last:border-b-0">
      <div className="w-36 shrink-0 font-mono-tabular text-xs font-medium text-[#57534E] dark:text-[#A39E93]">
        {formatEventTimeRange(event)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
          {event.title}
        </p>
        <p className="mt-0.5 text-xs text-[#6B655D] dark:text-[#969186]">
          <span className={`font-semibold ${getRoleAccentText(event.role)}`}>
            {event.ownerLabel}
          </span>
          {event.location && (
            <>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{event.location}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
};

export const CalendarPanel: React.FC<CalendarPanelProps> = ({
  view,
  buckets,
  now,
  isLoading,
  artwork,
  onEnterArtFrame,
  onNextArtwork,
  onResetFilter,
  onOpenCalendarSettings,
  isFiltered,
}) => {
  const todayBucket = buckets[0];
  const upcomingBuckets = buckets.slice(1);

  const timeFormatted = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const weekdayFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
  });
  const dateFormatted = now.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading household calendar">
        <div className="h-40 animate-pulse rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#EDEAE2] dark:bg-[#1A1B18]" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-12 animate-pulse rounded-lg bg-[#EDEAE2] dark:bg-[#1A1B18]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (view === 'week') {
    return (
      <section aria-label="Seven day household schedule" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-4">
          <div>
            <h1 className="font-display text-3xl font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
              7-Day Family Schedule
            </h1>
            <p className="mt-1 text-xs text-[#6B655D] dark:text-[#A39E93]">
              {weekdayFormatted}, {dateFormatted} · Unified household calendars
            </p>
          </div>
          <p className="font-mono-tabular text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {timeFormatted}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#E2DDD3] dark:bg-[#2A2B26] md:grid-cols-2 xl:grid-cols-7">
          {buckets.map((bucket) => (
            <div
              key={bucket.dateKey}
              className={`flex min-h-[260px] flex-col p-4 ${
                bucket.isToday
                  ? 'bg-[#FFFFFF] dark:bg-[#1D1E1A]'
                  : 'bg-[#FBF9F5] dark:bg-[#161714]'
              }`}
            >
              <div className="border-b border-[#E5E0D5] dark:border-[#2A2B26] pb-2.5">
                <p
                  className={`text-xs font-semibold tracking-wide ${
                    bucket.isToday
                      ? 'text-[#2B4C7E] dark:text-[#8FB0E3]'
                      : 'text-[#6B655D] dark:text-[#A39E93]'
                  }`}
                >
                  {bucket.label}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] dark:text-[#969186] whitespace-nowrap">
                  {bucket.dateKey.slice(5).replace('-', '/')}
                </p>
              </div>

              <div className="mt-3 flex-1 space-y-3">
                {bucket.events.length === 0 ? (
                  <p className="text-xs italic text-[#8C877C] dark:text-[#78716C]">
                    Open day
                  </p>
                ) : (
                  bucket.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="border-b border-[#EFECE4] dark:border-[#242521] pb-2.5 last:border-b-0"
                    >
                      <p className="font-mono-tabular text-[11px] text-[#6B655D] dark:text-[#A39E93] whitespace-nowrap">
                        {formatCompactStartTime(ev)}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                        {ev.title}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] font-semibold ${getRoleAccentText(
                          ev.role
                        )}`}
                      >
                        {ev.ownerLabel}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Default Overview Mode
  const totalEventsCount = buckets.reduce((sum, b) => sum + b.events.length, 0);
  const allVisibleEvents = buckets.flatMap((b) => b.events);
  const nextEvent = getNextUpcomingEvent(allVisibleEvents, now);

  return (
    <div className="space-y-8">
      {/* Frame TV Hero Strip: Time & Curated Gallery Plate */}
      <section
        aria-label="Current time and Frame artwork"
        className="grid grid-cols-1 items-stretch gap-6 rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6 lg:grid-cols-[1.2fr_1fr]"
      >
        <div className="flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#6B655D] dark:text-[#A39E93]">
              {weekdayFormatted} · {dateFormatted}
            </p>
            <h1 className="mt-2 font-display text-5xl lg:text-6xl font-medium tracking-tight tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {timeFormatted}
            </h1>
            {nextEvent && (
              <p className="mt-3 text-sm text-[#57534E] dark:text-[#B5B0A6]">
                <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Up next:
                </span>{' '}
                {nextEvent.title}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-tabular text-xs">
                  {formatEventTimeRange(nextEvent)}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className={`text-xs font-semibold ${getRoleAccentText(nextEvent.role)}`}>
                  {nextEvent.ownerLabel}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 border-t border-[#E5E0D5] dark:border-[#2A2B26] pt-4 text-xs text-[#57534E] dark:text-[#A39E93]">
            <span>
              <strong className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] font-mono-tabular">
                {todayBucket?.events.length ?? 0}
              </strong>{' '}
              events today
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] font-mono-tabular">
                {totalEventsCount}
              </strong>{' '}
              this week
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onEnterArtFrame}
              className="inline-flex items-center gap-1 font-medium text-[#2B4C7E] dark:text-[#8FB0E3] hover:underline"
            >
              Open Art Frame
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Curated Samsung Frame Art Plate */}
        <div className="flex flex-col justify-between gap-2">
          <div className="relative aspect-16/9 w-full overflow-hidden rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#EDEAE2] dark:bg-[#242521]">
            <button
              type="button"
              onClick={onEnterArtFrame}
              aria-label={`Open Art Frame mode featuring ${artwork.title}`}
              className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-[#2B4C7E]"
            >
              <img
                src={artwork.src}
                alt={artwork.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B655D] dark:text-[#A39E93]">
            <span className="truncate">
              {artwork.title} · {artwork.medium}
            </span>
            <button
              type="button"
              onClick={onNextArtwork}
              className="shrink-0 font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline"
            >
              Next plate
            </button>
          </div>
        </div>
      </section>

      {/* Empty state if filtered to zero events */}
      {totalEventsCount === 0 ? (
        <div className="rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-8 text-center">
          <h2 className="font-display text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            No events in this calendar view
          </h2>
          <p className="mt-1.5 text-sm text-[#6B655D] dark:text-[#A39E93]">
            {isFiltered
              ? 'No upcoming events match the selected household calendar filter.'
              : 'Enable one or more calendars or connect Google Calendar to view your week.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {isFiltered && (
              <button
                type="button"
                onClick={onResetFilter}
                className="rounded-lg border border-[#D6CEBE] dark:border-[#363730] px-4 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F7F5F0] dark:hover:bg-[#242521]"
              >
                Show All Calendars
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCalendarSettings}
              className="rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] px-4 py-2 text-xs font-semibold text-[#F7F5F0] dark:text-[#111210]"
            >
              Manage Calendars
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 items-start">
          {/* Today's Agenda */}
          <section
            aria-label="Today's events"
            className="rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6"
          >
            <div className="flex items-baseline justify-between border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-3">
              <h2 className="font-display text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Today
              </h2>
              <span className="text-xs text-[#6B655D] dark:text-[#A39E93]">
                {todayBucket?.sublabel}
              </span>
            </div>

            {todayBucket && todayBucket.events.length > 0 ? (
              <div className="mt-2">
                {todayBucket.events.map((ev) => (
                  <EventRow key={ev.id} event={ev} />
                ))}
              </div>
            ) : (
              <p className="py-8 text-sm text-[#6B655D] dark:text-[#A39E93]">
                Nothing scheduled for the rest of today.
              </p>
            )}
          </section>

          {/* Upcoming Days */}
          <section
            aria-label="Upcoming week events"
            className="rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6"
          >
            <div className="flex items-baseline justify-between border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-3">
              <h2 className="font-display text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Coming Up
              </h2>
              <span className="text-xs text-[#6B655D] dark:text-[#A39E93]">
                Next 6 days
              </span>
            </div>

            <div className="mt-2 divide-y divide-[#E5E0D5] dark:divide-[#2A2B26]">
              {upcomingBuckets
                .filter((b) => b.events.length > 0)
                .map((bucket) => (
                  <div key={bucket.dateKey} className="py-4 first:pt-2 last:pb-0">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B655D] dark:text-[#A39E93]">
                      {bucket.label}
                      <span className="mx-1.5 font-normal" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-normal normal-case">
                        {bucket.sublabel}
                      </span>
                    </h3>
                    <div className="mt-1">
                      {bucket.events.map((ev) => (
                        <EventRow key={ev.id} event={ev} />
                      ))}
                    </div>
                  </div>
                ))}

              {upcomingBuckets.every((b) => b.events.length === 0) && (
                <p className="py-8 text-sm text-[#6B655D] dark:text-[#A39E93]">
                  Clear schedule across the next six days.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
