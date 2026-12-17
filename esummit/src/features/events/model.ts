/**
 * AppEvent — an API event (mobile-api-v1.md §3.1) prepared for screens.
 *
 * The server sends UTC instants; screens show India time (Asia/Kolkata,
 * UTC+5:30, no daylight saving), whatever the phone's own time zone. Events
 * with `dateTba` have no usable date: `startsAt`, `day` etc. are null.
 */

import { summit } from '../../data/placeholder';
import type { ApiEvent, ContentTrack, EventFeature, Profession, RegistrationMode } from '../../lib/schemas';

export type SummitDay = 1 | 2 | 3;

export interface AppEvent {
  id: string;
  slug: string;
  name: string;
  /** Simple-formatted text (§3.1); render with FormattedText, never raw. */
  description: string;
  /** List-card image (card, else banner), or null. */
  image: string | null;
  /** Event-page image (banner, else card), or null. */
  bannerImage: string | null;
  dateTba: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  /** India date "YYYY-MM-DD", or null when TBA. */
  istDate: string | null;
  /** India time "HH:mm", or null when TBA. */
  startTime: string | null;
  endTime: string | null;
  /** 1–3 when the event falls on a summit day, else null. */
  day: SummitDay | null;
  venue: string;
  category: string | null;
  speakerSessionType: string | null;
  registrationOpen: boolean;
  registrationMode: RegistrationMode;
  isRegistered: boolean;
  capacity: number | null;
  registeredCount: number;
  /** null = unlimited. */
  seatsLeft: number | null;
  minTeamSize: number;
  maxTeamSize: number;
  feature: EventFeature;
  track: ContentTrack;
  eligibleProfessions: Profession[];
  requiresSubmission: boolean;
}

const IST_OFFSET_MS = 330 * 60_000;
const pad = (n: number) => String(n).padStart(2, '0');

/** UTC instant → India date and time parts. */
export function istParts(d: Date): { date: string; time: string } {
  const t = new Date(d.getTime() + IST_OFFSET_MS);
  return {
    date: `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`,
    time: `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`,
  };
}

/** India calendar date (e.g. "2027-01-15") at a time of day → the UTC instant. */
export function istInstant(date: string, time = '00:00'): Date {
  return new Date(`${date}T${time}:00+05:30`);
}

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function summitDayOf(istDate: string | null): SummitDay | null {
  if (!istDate) return null;
  const i = summit.days.findIndex((d) => d.date === istDate);
  return i >= 0 ? ((i + 1) as SummitDay) : null;
}

export function toAppEvent(e: ApiEvent): AppEvent {
  const startsAt = e.dateTba ? null : parseDate(e.date);
  const endsAt = e.dateTba ? null : parseDate(e.endsAt);
  const start = startsAt ? istParts(startsAt) : null;
  const capacity = e.capacity ?? null;

  return {
    id: e.id,
    slug: e.slug,
    name: e.title,
    description: e.description,
    image: e.cardImageUrl ?? e.bannerImageUrl ?? null,
    bannerImage: e.bannerImageUrl ?? e.cardImageUrl ?? null,
    dateTba: e.dateTba,
    startsAt,
    endsAt,
    istDate: start?.date ?? null,
    startTime: start?.time ?? null,
    endTime: endsAt ? istParts(endsAt).time : null,
    day: summitDayOf(start?.date ?? null),
    venue: e.location?.trim() || 'Venue to be announced',
    category: e.category ?? null,
    speakerSessionType: e.category === 'SPEAKER_SESSION' ? e.speakerSessionType ?? null : null,
    registrationOpen: e.registrationOpen,
    registrationMode: e.registrationMode,
    isRegistered: e.isRegistered,
    capacity,
    registeredCount: e.registeredCount,
    seatsLeft: capacity === null ? null : Math.max(0, capacity - e.registeredCount),
    minTeamSize: e.minTeamSize,
    maxTeamSize: e.maxTeamSize,
    feature: e.feature,
    track: e.track,
    eligibleProfessions: e.eligibleProfessions,
    requiresSubmission: e.requiresSubmission,
  };
}

/** "09:30" or "09:30 – 11:00"; "Time to be announced" when TBA. */
export function timeLabel(e: Pick<AppEvent, 'startTime' | 'endTime'>): string {
  if (!e.startTime) return 'Time to be announced';
  return e.endTime ? `${e.startTime} – ${e.endTime}` : e.startTime;
}

const PROFESSION_PLURAL: Record<Profession, string> = {
  COLLEGE_STUDENT: 'college students',
  SCHOOL_STUDENT: 'school students',
  PROFESSIONAL: 'professionals',
  ENTREPRENEUR: 'entrepreneurs',
  OTHER: 'others',
};

/** "Only for school students" — or null when open to everyone. */
export function eligibilityLabel(professions: Profession[]): string | null {
  if (professions.length === 0) return null;
  const names = professions.map((p) => PROFESSION_PLURAL[p]);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `Only for ${list}`;
}

export type EventStatusKind = 'live' | 'registered' | 'open' | 'soon' | 'closed';

/**
 * The one status an event card shows, first match wins:
 * live (startsAt ≤ now < endsAt) → registered → registration open → date TBA ("Coming soon") → closed.
 */
export function eventStatusKind(
  e: Pick<AppEvent, 'startsAt' | 'endsAt' | 'isRegistered' | 'registrationOpen' | 'dateTba'>,
  now: Date,
): EventStatusKind {
  const t = now.getTime();
  if (e.startsAt && e.endsAt && e.startsAt.getTime() <= t && t < e.endsAt.getTime()) return 'live';
  if (e.isRegistered) return 'registered';
  if (e.registrationOpen) return 'open';
  if (e.dateTba) return 'soon';
  return 'closed';
}

/** "08:00" → "8:00 AM", "14:30" → "2:30 PM". */
export function clock12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function dateBits(istDate: string) {
  const [y, m, d] = istDate.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { weekday, day: d, month: MONTHS[m - 1] };
}

/** Event page day line: "Day 1, Saturday 16 January", "Friday 12 December", or "Date to be announced". */
export function dayLine(e: Pick<AppEvent, 'dateTba' | 'istDate' | 'day'>): string {
  if (e.dateTba || !e.istDate) return 'Date to be announced';
  const { weekday, day, month } = dateBits(e.istDate);
  const text = `${weekday} ${day} ${month}`;
  return e.day ? `Day ${e.day}, ${text}` : text;
}

/** "Saturday 16 Jan" (India date). */
export function weekdayShortDate(istDate: string): string {
  const { weekday, day, month } = dateBits(istDate);
  return `${weekday} ${day} ${month.slice(0, 3)}`;
}

/** "10:00 AM to 1:00 PM", "10:00 AM", or "Time to be announced". */
export function timeRange(e: Pick<AppEvent, 'startTime' | 'endTime'>): string {
  if (!e.startTime) return 'Time to be announced';
  return e.endTime ? `${clock12(e.startTime)} to ${clock12(e.endTime)}` : clock12(e.startTime);
}

/** "Teams of 2 to 4", "Teams of 3", "Alone or in teams of 2 to 4", "Individual". */
export function teamSizeLabel(e: Pick<AppEvent, 'registrationMode' | 'minTeamSize' | 'maxTeamSize'>): string {
  if (e.registrationMode === 'INDIVIDUAL_ONLY') return 'Individual';
  const size = e.minTeamSize === e.maxTeamSize ? `${e.maxTeamSize}` : `${e.minTeamSize} to ${e.maxTeamSize}`;
  return e.registrationMode === 'TEAM_ONLY' ? `Teams of ${size}` : `Alone or in teams of ${size}`;
}
