/**
 * PLACEHOLDER CONTENT — every piece of content the app shows lives here.
 *
 * All values are deliberately fake ("Event Name 1", "Speaker Name 1", "+91 00000 00000").
 * Replace them with real content; shapes are in ./types.ts and line up with the
 * backend docs, so swapping to live API data later is mechanical.
 */

import type {
  FaqItem,
  PassTier,
  PastSpeaker,
  Speaker,
  SummitEvent,
  SummitInfo,
  Venue,
} from './types';

// ─── Summit ───────────────────────────────────────────────────────────────────

/**
 * The summit itself. Not content from the API (there is no summit endpoint):
 * the name and dates are fixed in mobile-app-guide.md §1 — 15–17 January 2027,
 * MNIT Jaipur. Dates are India dates.
 */
export const summit: SummitInfo = {
  name: 'E-Summit ’27',
  tagline: 'E-Cell MNIT Jaipur’s entrepreneurship summit.',
  startDate: '2027-01-15',
  endDate: '2027-01-17',
  days: [
    { label: 'Day 1', date: '2027-01-15' },
    { label: 'Day 2', date: '2027-01-16' },
    { label: 'Day 3', date: '2027-01-17' },
  ],
  logo: require('../../assets/images/logo.png'),
};

// ─── Venues ───────────────────────────────────────────────────────────────────
// mapX / mapY: position on the campus map image as a fraction (0–1) of its size.

export const venues: Venue[] = [
  { id: 'venue-1', name: 'Venue Name 1', category: 'VENUE', mapX: 0.22, mapY: 0.3, lat: 26.8640, lng: 75.8100 },
  { id: 'venue-2', name: 'Venue Name 2', category: 'VENUE', mapX: 0.55, mapY: 0.24, lat: 26.8645, lng: 75.8112 },
  { id: 'venue-3', name: 'Venue Name 3', category: 'VENUE', mapX: 0.74, mapY: 0.48, lat: 26.8630, lng: 75.8125 },
  { id: 'venue-4', name: 'Venue Name 4', category: 'VENUE', mapX: 0.4, mapY: 0.62, lat: 26.8622, lng: 75.8106 },
  { id: 'venue-5', name: 'Venue Name 5', category: 'VENUE', mapX: 0.16, mapY: 0.78, lat: 26.8612, lng: 75.8095 },
  { id: 'venue-6', name: 'Help Desk Name', category: 'HELP_DESK', mapX: 0.62, mapY: 0.82, lat: 26.8608, lng: 75.8118 },
];

// ─── Events ───────────────────────────────────────────────────────────────────

const RULES = ['Placeholder rule one.', 'Placeholder rule two.', 'Placeholder rule three.'];
const DESCRIPTION =
  'Placeholder description of the event. Explain what happens, who it is for and what participants walk away with.';

export const events: SummitEvent[] = [
  {
    id: 'event-1', slug: 'event-name-1', name: 'Event Name 1', category: 'Ceremony',
    day: 1, date: '2027-02-12', startTime: '09:30', endTime: '10:30',
    venue: 'Venue Name 1', venueId: 'venue-1', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 1', phone: '+91 00000 00001' },
    seatsTotal: null, seatsLeft: null, registrationStatus: 'NOT_STARTED',
  },
  {
    id: 'event-2', slug: 'event-name-2', name: 'Event Name 2', category: 'Talk',
    day: 1, date: '2027-02-12', startTime: '11:00', endTime: '12:00',
    venue: 'Venue Name 1', venueId: 'venue-1', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 2', phone: '+91 00000 00002' },
    seatsTotal: 500, seatsLeft: 120, registrationStatus: 'OPEN',
  },
  {
    id: 'event-3', slug: 'event-name-3', name: 'Event Name 3', category: 'Competition',
    day: 1, date: '2027-02-12', startTime: '12:30', endTime: '17:00',
    venue: 'Venue Name 2', venueId: 'venue-2', prizePool: '₹00,000', image: null,
    description: DESCRIPTION, rules: RULES,
    coordinator: { name: 'Coordinator Name 3', phone: '+91 00000 00003' },
    seatsTotal: 60, seatsLeft: 14, registrationStatus: 'OPEN',
  },
  {
    id: 'event-4', slug: 'event-name-4', name: 'Event Name 4', category: 'Workshop',
    day: 1, date: '2027-02-12', startTime: '14:00', endTime: '16:00',
    venue: 'Venue Name 3', venueId: 'venue-3', image: null,
    description: DESCRIPTION, rules: RULES,
    coordinator: { name: 'Coordinator Name 4', phone: '+91 00000 00004' },
    seatsTotal: 80, seatsLeft: 0, registrationStatus: 'CLOSED',
  },
  {
    id: 'event-5', slug: 'event-name-5', name: 'Event Name 5', category: 'Expo',
    day: 2, date: '2027-02-13', startTime: '10:00', endTime: '18:00',
    venue: 'Venue Name 4', venueId: 'venue-4', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 5', phone: '+91 00000 00005' },
    seatsTotal: null, seatsLeft: null, registrationStatus: 'NOT_STARTED',
  },
  {
    id: 'event-6', slug: 'event-name-6', name: 'Event Name 6', category: 'Talk',
    day: 2, date: '2027-02-13', startTime: '11:00', endTime: '12:00',
    venue: 'Venue Name 1', venueId: 'venue-1', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 6', phone: '+91 00000 00006' },
    seatsTotal: 500, seatsLeft: 260, registrationStatus: 'OPEN',
  },
  {
    id: 'event-7', slug: 'event-name-7', name: 'Event Name 7', category: 'Competition',
    day: 2, date: '2027-02-13', startTime: '13:00', endTime: '18:00',
    venue: 'Venue Name 2', venueId: 'venue-2', prizePool: '₹00,000', image: null,
    description: DESCRIPTION, rules: RULES,
    coordinator: { name: 'Coordinator Name 7', phone: '+91 00000 00007' },
    seatsTotal: 100, seatsLeft: 37, registrationStatus: 'OPEN',
  },
  {
    id: 'event-8', slug: 'event-name-8', name: 'Event Name 8', category: 'Networking',
    day: 2, date: '2027-02-13', startTime: '18:30', endTime: '20:00',
    venue: 'Venue Name 5', venueId: 'venue-5', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 8', phone: '+91 00000 00008' },
    seatsTotal: 150, seatsLeft: 150, registrationStatus: 'OPEN',
  },
  {
    id: 'event-9', slug: 'event-name-9', name: 'Event Name 9', category: 'Workshop',
    day: 3, date: '2027-02-14', startTime: '10:00', endTime: '12:00',
    venue: 'Venue Name 3', venueId: 'venue-3', image: null,
    description: DESCRIPTION, rules: RULES,
    coordinator: { name: 'Coordinator Name 9', phone: '+91 00000 00009' },
    seatsTotal: 80, seatsLeft: 22, registrationStatus: 'OPEN',
  },
  {
    id: 'event-10', slug: 'event-name-10', name: 'Event Name 10', category: 'Competition',
    day: 3, date: '2027-02-14', startTime: '11:00', endTime: '15:00',
    venue: 'Venue Name 2', venueId: 'venue-2', prizePool: '₹00,000', image: null,
    description: DESCRIPTION, rules: RULES,
    coordinator: { name: 'Coordinator Name 10', phone: '+91 00000 00010' },
    seatsTotal: 40, seatsLeft: 6, registrationStatus: 'OPEN',
  },
  {
    id: 'event-11', slug: 'event-name-11', name: 'Event Name 11', category: 'Talk',
    day: 3, date: '2027-02-14', startTime: '15:30', endTime: '16:30',
    venue: 'Venue Name 1', venueId: 'venue-1', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 11', phone: '+91 00000 00011' },
    seatsTotal: 500, seatsLeft: 310, registrationStatus: 'OPEN',
  },
  {
    id: 'event-12', slug: 'event-name-12', name: 'Event Name 12', category: 'Ceremony',
    day: 3, date: '2027-02-14', startTime: '17:00', endTime: '18:30',
    venue: 'Venue Name 1', venueId: 'venue-1', image: null,
    description: DESCRIPTION, rules: [],
    coordinator: { name: 'Coordinator Name 12', phone: '+91 00000 00012' },
    seatsTotal: null, seatsLeft: null, registrationStatus: 'NOT_STARTED',
  },
];

// ─── Speakers (this year) ─────────────────────────────────────────────────────

export const speakers: Speaker[] = [
  { id: 'speaker-1', name: 'Speaker Name 1', role: 'Founder & CEO, Company 1', category: 'Founders', photo: null, sessionEventId: 'event-2', sessionTime: '11:00', isKeynote: true },
  { id: 'speaker-2', name: 'Speaker Name 2', role: 'Partner, Fund 1', category: 'Investors', photo: null, sessionEventId: 'event-2', sessionTime: '11:30', isKeynote: false },
  { id: 'speaker-3', name: 'Speaker Name 3', role: 'Co-founder, Company 2', category: 'Founders', photo: null, sessionEventId: 'event-6', sessionTime: '11:00', isKeynote: true },
  { id: 'speaker-4', name: 'Speaker Name 4', role: 'VP Product, Company 3', category: 'Industry', photo: null, sessionEventId: 'event-6', sessionTime: '11:30', isKeynote: false },
  { id: 'speaker-5', name: 'Speaker Name 5', role: 'Angel Investor', category: 'Investors', photo: null, sessionEventId: 'event-8', sessionTime: '18:30', isKeynote: false },
  { id: 'speaker-6', name: 'Speaker Name 6', role: 'Director, Company 4', category: 'Industry', photo: null, sessionEventId: 'event-11', sessionTime: '15:30', isKeynote: true },
];

// ─── Past speakers ────────────────────────────────────────────────────────────

export const pastSpeakers: PastSpeaker[] = [
  { id: 'past-1', name: 'Past Speaker Name 1', role: 'Founder, Company A', talkTitle: 'Talk Title 1', year: 2026, photo: null },
  { id: 'past-2', name: 'Past Speaker Name 2', role: 'Partner, Fund A', talkTitle: 'Talk Title 2', year: 2026, photo: null },
  { id: 'past-3', name: 'Past Speaker Name 3', role: 'CTO, Company B', talkTitle: 'Talk Title 3', year: 2025, photo: null },
  { id: 'past-4', name: 'Past Speaker Name 4', role: 'Author', talkTitle: 'Talk Title 4', year: 2025, photo: null },
];

// ─── Pass tiers ───────────────────────────────────────────────────────────────

export const passTiers: PassTier[] = [
  { id: 'pass-1', name: 'Pass Name 1', price: 0, includes: ['Placeholder perk A', 'Placeholder perk B'] },
  { id: 'pass-2', name: 'Pass Name 2', price: 499, includes: ['Everything in Pass Name 1', 'Placeholder perk C', 'Placeholder perk D'] },
  { id: 'pass-3', name: 'Pass Name 3', price: 999, includes: ['Everything in Pass Name 2', 'Placeholder perk E', 'Placeholder perk F'] },
];

// ─── FAQ ──────────────────────────────────────────────────────────────────────

export const faq: FaqItem[] = [
  { id: 'faq-1', question: 'Placeholder question 1?', answer: 'Placeholder answer 1.' },
  { id: 'faq-2', question: 'Placeholder question 2?', answer: 'Placeholder answer 2.' },
  { id: 'faq-3', question: 'Placeholder question 3?', answer: 'Placeholder answer 3.' },
  { id: 'faq-4', question: 'Placeholder question 4?', answer: 'Placeholder answer 4.' },
];

// ─── Lookups ──────────────────────────────────────────────────────────────────

export const getEvent = (id: string) => events.find((e) => e.id === id);
export const getVenue = (id: string) => venues.find((v) => v.id === id);
