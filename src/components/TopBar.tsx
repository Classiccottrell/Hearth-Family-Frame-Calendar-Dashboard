import React from 'react';
import type { DashboardView } from '../types/hearth';

interface TopBarProps {
  activeView: DashboardView;
  onSelectView: (view: DashboardView) => void;
  onOpenTVSetup: () => void;
  onOpenGoogleModal: () => void;
  isGoogleConnected: boolean;
  userDisplayName?: string | null;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onOpenTVSetup,
  onOpenGoogleModal,
  isGoogleConnected,
  userDisplayName,
}) => {
  const navItems: Array<{ label: string; action: () => void; active: boolean }> = [
    {
      label: 'Overview',
      action: () => onSelectView('dashboard'),
      active: activeView === 'dashboard',
    },
    {
      label: 'Week Grid',
      action: () => onSelectView('week'),
      active: activeView === 'week',
    },
    {
      label: 'Art Frame',
      action: () => onSelectView('frame'),
      active: activeView === 'frame',
    },
    {
      label: 'TV Setup',
      action: onOpenTVSetup,
      active: false,
    },
  ];

  return (
    <header className="border-b border-[#E2DDD3] dark:border-[#2A2B26] bg-[#F7F5F0]/90 dark:bg-[#111210]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-6 py-4 lg:px-10">
        {/* Zone 1: Brand wordmark (single text element) */}
        <button
          type="button"
          onClick={() => onSelectView('dashboard')}
          className="font-display text-2xl font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2B4C7E] rounded"
        >
          Hearth
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary dashboard views"
          className="flex items-center gap-6 md:gap-8 overflow-x-auto"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              aria-current={item.active ? 'page' : undefined}
              className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-[#2B4C7E] ${
                item.active
                  ? 'border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9]'
                  : 'border-transparent text-[#6B655D] dark:text-[#A39E93] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenGoogleModal}
            className="rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] px-4 py-2 text-xs font-semibold tracking-wide text-[#F7F5F0] dark:text-[#111210] transition-colors hover:bg-[#332E2A] dark:hover:bg-[#E2DDD3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2B4C7E]"
          >
            {isGoogleConnected
              ? userDisplayName
                ? `Calendars · ${userDisplayName.split(' ')[0]}`
                : 'Calendars & Sync'
              : 'Connect Google'}
          </button>
        </div>
      </div>
    </header>
  );
};
