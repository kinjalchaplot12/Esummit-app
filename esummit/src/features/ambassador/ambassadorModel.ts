/**
 * Campus Ambassador section (mobile-app-guide.md §9, mobile-api-v1.md §14): the small
 * rules the screen needs. All wording about the programme comes from the server.
 */

import type { AmbassadorApplication } from '../../lib/schemas';

/** WhatsApp with the message filled in; the web link is the fallback. */
export function whatsAppShare(message: string): { app: string; web: string } {
  const text = encodeURIComponent(message);
  return { app: `whatsapp://send?text=${text}`, web: `https://wa.me/?text=${text}` };
}

/** "Climb 3 places to reach the top 5" / "You're in the top 5 right now…". */
export function topLine(inTop: boolean, places: number, topCount: number): string {
  if (inTop) return `You're in the top ${topCount} right now. Stay there until the programme ends to win.`;
  return `Climb ${places} ${places === 1 ? 'place' : 'places'} to reach the top ${topCount}`;
}

/** "#3 of 48", or "–" before anyone counts. */
export function rankLabel(rank: number | null, total: number): string {
  return rank === null ? '–' : `#${rank} of ${total}`;
}

/** What's still needed for the next milestone tier. */
export function nextTierLine(t: { name: string; passesNeeded?: number | null; registrationsNeeded?: number | null }): string {
  const parts: string[] = [];
  if (t.passesNeeded) parts.push(`${t.passesNeeded} more ${t.passesNeeded === 1 ? 'pass' : 'passes'}`);
  if (t.registrationsNeeded) {
    parts.push(`${t.registrationsNeeded} more ${t.registrationsNeeded === 1 ? 'registration' : 'registrations'}`);
  }
  return parts.length ? `${parts.join(' and ')} to reach ${t.name}` : `Next: ${t.name}`;
}

/** Client-side checks matching §14.2, so mistakes show before sending. */
export function applicationProblems(v: AmbassadorApplication): Record<string, string> {
  const out: Record<string, string> = {};
  const len = (s: string | undefined) => (s ?? '').trim().length;
  if (len(v.college) < 2 || len(v.college) > 160) out.college = 'Enter your college (2–160 characters).';
  if (len(v.yearOfStudy) > 40) out.yearOfStudy = 'Keep it under 40 characters.';
  if (len(v.city) < 2 || len(v.city) > 80) out.city = 'Enter your city (2–80 characters).';
  const phone = v.phone.trim();
  if (phone.length < 7 || phone.length > 20 || !/^[+0-9\s\-()]+$/.test(phone)) {
    out.phone = 'Enter a phone number (digits, spaces and + - ( ) only).';
  }
  if (!v.instagram.trim()) out.instagram = 'Enter your Instagram ID, e.g. @yourname.';
  else if (len(v.instagram) > 200) out.instagram = 'Keep it under 200 characters.';
  if (len(v.linkedin) > 200) out.linkedin = 'Keep it under 200 characters.';
  if (len(v.motivation) < 30 || len(v.motivation) > 2000) out.motivation = 'Write 30–2000 characters.';
  return out;
}
