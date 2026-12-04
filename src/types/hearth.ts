export type MemberRole = 'me' | 'wife' | 'family';

export type CalendarFilter = 'all' | MemberRole;

export type DashboardView = 'dashboard' | 'week' | 'frame';

export type DisplayTheme = 'light' | 'dark';

export interface CalendarSource {
  id: string;
  title: string;
  role: MemberRole;
  ownerLabel: string;
  enabled: boolean;
  primary?: boolean;
  backgroundColor?: string;
}

export interface HouseholdEvent {
  id: string;
  calendarId: string;
  role: MemberRole;
  ownerLabel: string;
  title: string;
  startIso: string;
  endIso: string;
  isAllDay: boolean;
  location?: string;
  description?: string;
}

export interface DayEventBucket {
  dateKey: string; // YYYY-MM-DD in local calendar coordinates
  label: string;   // "Today", "Tomorrow", or "Sat, Nov 28"
  sublabel: string; // "Thursday, November 26"
  isToday: boolean;
  events: HouseholdEvent[];
}

export interface GroceryItem {
  id: string;
  text: string;
  checked: boolean;
  aisle?: string;
  source: 'keep' | 'tasks' | 'local';
  externalTaskId?: string;
  externalTaskListId?: string;
}

export interface GalleryArtwork {
  id: string;
  title: string;
  artist: string;
  medium: string;
  src: string;
}
