import type {
  CalendarSource,
  GalleryArtwork,
  GroceryItem,
  HouseholdEvent,
} from '../types/hearth';

export const FRAME_ARTWORKS: GalleryArtwork[] = [
  {
    id: 'autumn-still',
    title: 'Stoneware & Dried Olive',
    artist: 'Hearth Curatorial Collection',
    medium: 'Oil on linen · 16:9 Matte',
    src: '/src/assets/images/frame_art_autumn_still_1795715773229.jpg',
  },
  {
    id: 'coastal-horizon',
    title: 'Morning Fog, Big Sur',
    artist: 'Hearth Curatorial Collection',
    medium: 'Impasto oil on canvas · 16:9 Matte',
    src: '/src/assets/images/frame_art_coastal_horizon_1795715774015.jpg',
  },
  {
    id: 'botanical-study',
    title: 'Olea & Eucalyptus Study',
    artist: 'Hearth Curatorial Collection',
    medium: 'Watercolor & ink on rag paper',
    src: '/src/assets/images/frame_art_botanical_etching_1795715774728.jpg',
  },
];

export const DEMO_CALENDAR_SOURCES: CalendarSource[] = [
  {
    id: 'demo-me',
    title: 'My Calendar',
    role: 'me',
    ownerLabel: 'Me',
    enabled: true,
    primary: true,
  },
  {
    id: 'demo-wife',
    title: "Sarah's Calendar",
    role: 'wife',
    ownerLabel: 'Sarah',
    enabled: true,
  },
  {
    id: 'demo-family',
    title: 'Family Calendar',
    role: 'family',
    ownerLabel: 'Family',
    enabled: true,
  },
];

function atLocalDayTime(
  base: Date,
  dayOffset: number,
  hour: number,
  minute: number
): string {
  const d = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + dayOffset,
    hour,
    minute,
    0,
    0
  );
  return d.toISOString();
}

function localAllDay(base: Date, dayOffset: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildDemoEvents(referenceDate: Date = new Date()): HouseholdEvent[] {
  return [
    {
      id: 'demo-ev-1',
      calendarId: 'demo-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Trash & Recycling Curbside',
      startIso: localAllDay(referenceDate, 0),
      endIso: localAllDay(referenceDate, 0),
      isAllDay: true,
    },
    {
      id: 'demo-ev-2',
      calendarId: 'demo-me',
      role: 'me',
      ownerLabel: 'Me',
      title: 'Product Design Architecture Review',
      startIso: atLocalDayTime(referenceDate, 0, 9, 30),
      endIso: atLocalDayTime(referenceDate, 0, 10, 30),
      isAllDay: false,
      location: 'Home Studio',
    },
    {
      id: 'demo-ev-3',
      calendarId: 'demo-wife',
      role: 'wife',
      ownerLabel: 'Sarah',
      title: 'Pilates & Coffee Catch-up',
      startIso: atLocalDayTime(referenceDate, 0, 12, 0),
      endIso: atLocalDayTime(referenceDate, 0, 13, 15),
      isAllDay: false,
      location: 'Cedar Street Studio',
    },
    {
      id: 'demo-ev-4',
      calendarId: 'demo-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Dinner with Mom & Dad',
      startIso: atLocalDayTime(referenceDate, 0, 18, 30),
      endIso: atLocalDayTime(referenceDate, 0, 20, 30),
      isAllDay: false,
      location: 'Osteria Mozza',
    },
    {
      id: 'demo-ev-5',
      calendarId: 'demo-wife',
      role: 'wife',
      ownerLabel: 'Sarah',
      title: 'Pediatric Dentist Checkup',
      startIso: atLocalDayTime(referenceDate, 1, 9, 0),
      endIso: atLocalDayTime(referenceDate, 1, 10, 0),
      isAllDay: false,
      location: 'Oakwood Dental',
    },
    {
      id: 'demo-ev-6',
      calendarId: 'demo-me',
      role: 'me',
      ownerLabel: 'Me',
      title: 'Quarterly Roadmap Sync',
      startIso: atLocalDayTime(referenceDate, 1, 14, 0),
      endIso: atLocalDayTime(referenceDate, 1, 15, 0),
      isAllDay: false,
    },
    {
      id: 'demo-ev-7',
      calendarId: 'demo-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Farmers Market & Bakery Run',
      startIso: atLocalDayTime(referenceDate, 2, 9, 30),
      endIso: atLocalDayTime(referenceDate, 2, 11, 0),
      isAllDay: false,
      location: 'Ferry Plaza',
    },
    {
      id: 'demo-ev-8',
      calendarId: 'demo-family',
      role: 'family',
      ownerLabel: 'Family',
      title: 'Sunday Roast Prep & Garden Pruning',
      startIso: atLocalDayTime(referenceDate, 3, 16, 0),
      endIso: atLocalDayTime(referenceDate, 3, 18, 0),
      isAllDay: false,
      location: 'Backyard',
    },
    {
      id: 'demo-ev-9',
      calendarId: 'demo-me',
      role: 'me',
      ownerLabel: 'Me',
      title: 'Morning Run Along the Embarcadero',
      startIso: atLocalDayTime(referenceDate, 4, 7, 15),
      endIso: atLocalDayTime(referenceDate, 4, 8, 0),
      isAllDay: false,
    },
    {
      id: 'demo-ev-10',
      calendarId: 'demo-wife',
      role: 'wife',
      ownerLabel: 'Sarah',
      title: 'Book Club Evening',
      startIso: atLocalDayTime(referenceDate, 5, 19, 0),
      endIso: atLocalDayTime(referenceDate, 5, 21, 0),
      isAllDay: false,
      location: "Claire's House",
    },
  ];
}

export const INITIAL_DEMO_GROCERIES: GroceryItem[] = [
  { id: 'dg-1', text: 'Honeycrisp apples (4)', checked: false, aisle: 'Produce', source: 'keep' },
  { id: 'dg-2', text: 'Organic whole milk', checked: false, aisle: 'Dairy', source: 'keep' },
  { id: 'dg-3', text: 'Country sourdough loaf', checked: false, aisle: 'Bakery', source: 'keep' },
  { id: 'dg-4', text: 'Heirloom cherry tomatoes', checked: false, aisle: 'Produce', source: 'keep' },
  { id: 'dg-5', text: 'Castelvetrano olives', checked: false, aisle: 'Pantry', source: 'keep' },
  { id: 'dg-6', text: 'Oat barista blend', checked: false, aisle: 'Dairy', source: 'keep' },
  { id: 'dg-7', text: 'Fresh basil bunch', checked: true, aisle: 'Produce', source: 'keep' },
  { id: 'dg-8', text: 'Espresso beans', checked: true, aisle: 'Pantry', source: 'keep' },
];
