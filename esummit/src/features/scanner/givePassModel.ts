/**
 * Give a pass at the scanner (mobile-app-guide.md §9C, mobile-api-v1.md §18.8): when to
 * offer it, which pass to pre-select, and the lines the sheet shows. The server decides
 * everything else (stock, prices, codes, who may take back).
 */

import type { ScanTarget } from '../../api/client';
import { formatPrice } from '../../lib/format';
import type { IssuablePass, PassGiven, PassQuote } from '../../lib/schemas';

/** Red results / search statuses that get a "Give a pass" button. */
export const GIVE_PASS_REASONS = new Set(['NO_PASS', 'PASS_NOT_TODAY', 'NO_EVENT_PASS', 'EVENT_PASS_ONLY']);

/** This event's own pass when scanning an event; at the gate the first on-sale pass with no event. */
export function defaultPass(passes: IssuablePass[], target: ScanTarget): IssuablePass | null {
  const usable = passes.filter((p) => p.left !== 0);
  if (target.mode === 'EVENT') {
    const own = usable.find((p) => p.event?.id === target.eventId);
    if (own) return own;
  }
  return usable.find((p) => p.status === 'ON_SALE' && !p.event) ?? usable[0] ?? null;
}

/** "E-Summit pass, ₹499, 412 left" / "…, not on sale" / "…, sold out". */
export function passOptionLabel(p: IssuablePass): string {
  const parts = [p.name, formatPrice(p.price)];
  if (p.perTeam) parts.push('per team');
  if (p.left === 0) parts.push('sold out');
  else if (p.status !== 'ON_SALE') parts.push('not on sale');
  else if (p.left !== null) parts.push(`${p.left} left`);
  return parts.join(', ');
}

/** "Price ₹1,200. Code RAHUL27 (10% off, Campus Ambassador): −₹120. To pay ₹1,080." */
export function quoteLine(q: PassQuote): string {
  const parts = [`Price ${formatPrice(q.pass.price)}`];
  if (q.code) {
    const what = [q.code.label, q.code.ambassador ? 'Campus Ambassador' : null].filter(Boolean).join(', ');
    parts.push(`Code ${q.code.code}${what ? ` (${what})` : ''}: −${formatPrice(q.discount)}`);
  }
  parts.push(`To pay ${formatPrice(q.amount)}`);
  return `${parts.join('. ')}.`;
}

/** "Team pass for Team Nova: all 3 members get it (Riya, Aman, Kabir)". */
export function teamLine(q: PassQuote): string | null {
  if (!q.pass.perTeam || !q.team) return null;
  const names = q.holders.length ? ` (${q.holders.join(', ')})` : '';
  return `Team pass for ${q.team.name}: all ${q.team.members} members get it${names}`;
}

/** "Given: Genisys team pass to Team Nova (3 people, ES27-K7M2QX9A)". */
export function givenLine(g: PassGiven, personName: string): string {
  if (g.team) return `Given: ${g.pass.name} to ${g.team.name} (${g.holders.length} people, ${g.orderNumber})`;
  return `Given: ${g.pass.name} to ${personName} (${g.orderNumber})`;
}

/** Amount box → rupees with at most 2 decimals, or null when it isn't a valid amount. */
export function parseAmount(text: string): number | null {
  const t = text.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}
