/** Labels for a pass's valid days (India dates "YYYY-MM-DD"). Pure, unit-tested. */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(date: string) {
  return { day: Number(date.slice(8, 10)), month: MONTHS[Number(date.slice(5, 7)) - 1] ?? '' };
}

/** ["2027-01-16","2027-01-17"] → "16–17 Jan"; one day → "16 Jan"; none → null. */
export function validDaysLabel(days: readonly string[]): string | null {
  if (days.length === 0) return null;
  const sorted = [...days].sort();
  const a = parts(sorted[0]);
  if (sorted.length === 1) return `${a.day} ${a.month}`;
  const b = parts(sorted[sorted.length - 1]);
  return a.month === b.month ? `${a.day}–${b.day} ${a.month}` : `${a.day} ${a.month} – ${b.day} ${b.month}`;
}

/** 1 → "1 day", 2 → "2 days". */
export function dayCountLabel(n: number): string {
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}
