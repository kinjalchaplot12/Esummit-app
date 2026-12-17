/**
 * Contact us (mobile-app-guide.md §9B, mobile-api-v1.md §17): grouping the team cards and
 * the WhatsApp link. Nothing here is hard-coded content: it all comes from GET /contact.
 */

import type { ContactPerson } from '../../lib/schemas';

export const OUR_TEAM = 'Our team';

export interface ContactGroup {
  title: string;
  /** Full-size cards (HEAD, and anyone without a level). */
  heads: ContactPerson[];
  /** Smaller cards just below the heads (MANAGER). */
  managers: ContactPerson[];
}

const groupKey = (category: string | null | undefined) =>
  (category ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * People grouped by `category` (ignoring case and extra spaces), in the order each category's
 * first person appears; no category → "Our team". In each group, heads then managers, each in
 * list order.
 */
export function groupContactPeople(people: ContactPerson[]): ContactGroup[] {
  const groups = new Map<string, ContactGroup>();
  for (const p of people) {
    const key = groupKey(p.category);
    let g = groups.get(key);
    if (!g) {
      g = { title: key ? (p.category ?? '').trim().replace(/\s+/g, ' ') : OUR_TEAM, heads: [], managers: [] };
      groups.set(key, g);
    }
    (p.level === 'MANAGER' ? g.managers : g.heads).push(p);
  }
  return [...groups.values()];
}

/** WhatsApp link for a phone number: digits only, 91 added to a 10-digit Indian number. */
export function whatsAppUrl(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

/** Client-side checks matching §17.2, so mistakes show before sending. */
export function contactProblems(v: {
  name: string;
  email: string;
  phone: string;
  topic: string | null;
  message: string;
  signedIn: boolean;
}): Record<string, string> {
  const out: Record<string, string> = {};
  const name = v.name.trim();
  if (name.length < 2 || name.length > 100) out.name = 'Enter your name (2–100 characters).';
  if (!v.signedIn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) out.email = 'Enter a valid email address.';
  const phoneDigits = v.phone.replace(/\D/g, '');
  if (v.phone.trim() && (phoneDigits.length < 7 || phoneDigits.length > 15 || !/^[+\d\s()-]+$/.test(v.phone.trim()))) {
    out.phone = 'Enter 7–15 digits, or leave it empty.';
  }
  if (!v.topic) out.topic = 'Choose what it is about.';
  const message = v.message.trim();
  if (message.length < 10 || message.length > 3000) out.message = 'Write 10–3000 characters.';
  return out;
}
