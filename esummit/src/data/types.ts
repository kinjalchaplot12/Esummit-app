/**
 * Frontend content types.
 *
 * Each type notes the backend model it maps to (mobile-api-v1.md §2 and
 * esummit_app_spec §9). Fields the backend does not have yet are marked
 * UI-ONLY so the API adapter can fill them or drop them later.
 */

/** Backend enum `RegistrationStatus` (mobile-api-v1.md §2.2). */
export type RegistrationStatus = 'NOT_STARTED' | 'OPEN' | 'CLOSED';

export type EventCategory =
  | 'Competition'
  | 'Talk'
  | 'Workshop'
  | 'Expo'
  | 'Networking'
  | 'Ceremony';

/** 1-indexed summit day. */
export type SummitDay = 1 | 2 | 3;

export interface Coordinator {
  name: string;
  phone: string;
}

/**
 * Backend `Event` (GET /events, GET /events/{slug}):
 *   id                 ← id
 *   slug               ← slug
 *   name               ← title
 *   description        ← description
 *   date + startTime   ← date (ISO datetime)
 *   venue              ← location (text fallback)
 *   venueId            ← venueId → CampusLocation (spec §9, planned)
 *   image              ← bannerImageUrl
 *   seatsTotal         ← capacity
 *   seatsLeft          ← capacity - registeredCount
 *   registrationStatus ← registrationStatus
 *   category, day, endTime, prizePool, rules, coordinator → UI-ONLY for now
 */
export interface SummitEvent {
  id: string;
  slug: string;
  name: string;
  category: EventCategory;
  day: SummitDay;
  /** ISO date, e.g. "2027-02-12". */
  date: string;
  /** 24h "HH:mm". */
  startTime: string;
  endTime: string;
  venue: string;
  /** Points to a `Venue.id`. */
  venueId: string;
  /** Display string, e.g. "₹50,000". Omit when there is no prize. */
  prizePool?: string;
  /** Remote URL. `null` → secondary-colored placeholder. */
  image: string | null;
  description: string;
  rules: string[];
  coordinator: Coordinator;
  /** `null` = unlimited (backend `capacity` is nullable). */
  seatsTotal: number | null;
  seatsLeft: number | null;
  registrationStatus: RegistrationStatus;
}

/** Backend `CampusLocation.category` (spec §9.3). */
export type VenueCategory =
  | 'HOSTEL'
  | 'VENUE'
  | 'FOOD'
  | 'PARKING'
  | 'HELP_DESK'
  | 'MEDICAL'
  | 'WASHROOM'
  | 'ATM'
  | 'GATE'
  | 'OTHER';

/**
 * Backend `CampusLocation`: name, category, latitude → lat, longitude → lng.
 * mapX / mapY are UI-ONLY: position on the campus map image, as fractions 0–1
 * of its width / height so they survive any image size.
 */
export interface Venue {
  id: string;
  name: string;
  category: VenueCategory;
  mapX: number;
  mapY: number;
  lat: number;
  lng: number;
}

export type SpeakerCategory = 'Founders' | 'Investors' | 'Industry';

/**
 * Backend `Speaker` + `EventSpeaker`:
 *   role           ← `${designation}, ${organization}`
 *   photo          ← photoUrl
 *   isKeynote      ← isFeatured
 *   sessionEventId ← EventSpeaker.eventId
 *   category, sessionTime → UI-ONLY
 */
export interface Speaker {
  id: string;
  name: string;
  role: string;
  category: SpeakerCategory;
  /** Remote URL. `null` → initials avatar. */
  photo: string | null;
  sessionEventId: string;
  /** 24h "HH:mm". */
  sessionTime: string;
  isKeynote: boolean;
}

/** UI-ONLY (no backend model yet): speakers from earlier editions. */
export interface PastSpeaker {
  id: string;
  name: string;
  role: string;
  talkTitle: string;
  year: number;
  photo: string | null;
}

/** Backend `TicketType`: name, price. `includes` ← description split into lines (UI-ONLY). */
export interface PassTier {
  id: string;
  name: string;
  /** INR. 0 = free. */
  price: number;
  includes: string[];
}

/** Backend `FAQItem` (ordered by displayOrder). */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SummitDayInfo {
  label: string;
  /** ISO date. */
  date: string;
}

export interface SummitInfo {
  name: string;
  tagline: string;
  /** ISO dates, inclusive. */
  startDate: string;
  endDate: string;
  days: SummitDayInfo[];
  /** Result of `require()` on the local logo image. */
  logo: number;
}
