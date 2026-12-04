/** Display formatters for placeholder content (no Intl dependency). */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-02-12" → "Fri, 12 Feb" */
export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]}, ${d} ${MONTHS[m - 1]}`;
}

/** 0 → "Free", 499 → "₹499" */
export function formatPrice(inr: number): string {
  return inr === 0 ? 'Free' : `₹${inr.toLocaleString('en-IN')}`;
}

/** "Jane Doe" → "JD" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/** "2027-02-12" → "12 Feb" */
export function formatDayMonth(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}
