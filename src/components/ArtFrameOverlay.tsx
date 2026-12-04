import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryArtwork, HouseholdEvent } from '../types/hearth';
import { formatEventTimeRange } from '../utils/calendarLogic';

interface ArtFrameOverlayProps {
  artworks: GalleryArtwork[];
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
  now: Date;
  nextEvent: HouseholdEvent | null;
  openGroceriesCount: number;
}

export const ArtFrameOverlay: React.FC<ArtFrameOverlayProps> = ({
  artworks,
  activeIndex,
  onPrev,
  onNext,
  onExit,
  now,
  nextEvent,
  openGroceriesCount,
}) => {
  const artwork = artworks[activeIndex] ?? artworks[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
      if (e.key === 'ArrowRight') onNext();
      if (e.key === 'ArrowLeft') onPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExit, onNext, onPrev]);

  const timeString = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateString = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between bg-[#EAE5DC] dark:bg-[#111210] p-6 md:p-12 transition-colors"
      aria-label="Samsung Frame Art Mode"
    >
      {/* Top quiet gallery controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs text-[#6B655D] dark:text-[#A39E93]">
          <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {artwork.title}
          </span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>{artwork.medium}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous artwork"
            className="rounded-lg border border-[#D6CEBE] dark:border-[#2A2B26] bg-[#F7F5F0]/80 dark:bg-[#1A1B18]/80 p-2 text-[#1C1917] dark:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#242521]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next artwork"
            className="rounded-lg border border-[#D6CEBE] dark:border-[#2A2B26] bg-[#F7F5F0]/80 dark:bg-[#1A1B18]/80 p-2 text-[#1C1917] dark:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#242521]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#2A2B26] bg-[#F7F5F0]/90 dark:bg-[#1A1B18]/90 px-3.5 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#242521] whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            Return to Dashboard
          </button>
        </div>
      </div>

      {/* Passe-partout museum matte frame */}
      <div className="my-auto mx-auto w-full max-w-5xl rounded-sm border border-[#D6CEBE] dark:border-[#2A2B26] bg-[#FBF9F5] dark:bg-[#1A1B18] p-6 md:p-10 shadow-sm">
        <div className="relative aspect-16/9 w-full overflow-hidden bg-[#E5E0D5] dark:bg-[#242521]">
          <img
            src={artwork.src}
            alt={artwork.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <p className="font-mono-tabular text-3xl md:text-4xl font-medium tracking-tight">
                {timeString}
              </p>
              <p className="mt-0.5 text-xs md:text-sm text-white/85">
                {dateString}
              </p>
            </div>
            <div className="text-right">
              {nextEvent ? (
                <>
                  <p className="text-xs uppercase tracking-wider text-white/75">
                    Up Next · {nextEvent.ownerLabel}
                  </p>
                  <p className="mt-0.5 text-sm md:text-base font-medium">
                    {nextEvent.title} · {formatEventTimeRange(nextEvent)}
                  </p>
                </>
              ) : (
                <p className="text-xs text-white/85">
                  Clear schedule · {openGroceriesCount} grocery items
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-[#6B655D] dark:text-[#A39E93]">
        Use left and right arrows to rotate gallery plates · Press Escape to return
      </div>
    </div>
  );
};
