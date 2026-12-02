import { schoolMonths } from "./months";

/** The columns of the month-by-month look of "Grades by subject". */
export interface MonthCols {
  /** "YYYY-MM", oldest first. */
  months: string[];
  /** Index of the first column that belongs wholly to the second semester in the whole-year
   * period (a dashed line is drawn before it); -1 when there is no such column. */
  split: number;
  /** The month that is running now ("YYYY-MM"). */
  now: string;
}

/** "2026-01-30" -> "2026-01-31" (local dates, no time zone shifts). */
export function nextDay(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  d.setDate(d.getDate() + 1);
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The months a period of the school year spans.
 * `first` is the last day of the first semester. A month the period covers only in part
 * (the semester ends or starts in the middle of it) is kept when a grade of this period was
 * given in it (`used`), it is the month that is running, or (end of the first semester) it
 * is still to come; an empty month that is already past is dropped. */
export function periodMonths(a: {
  start?: string;
  end?: string;
  first?: string;
  period: 1 | 2 | "year";
  today: string;
  used: Set<string>;
}): MonthCols {
  const now = a.today.slice(0, 7);
  const all = schoolMonths(a.start, a.end, a.first ?? a.today);
  const first = a.first?.slice(0, 10);
  if (!first || a.period === "year") {
    let split = -1;
    if (first) {
      const from = nextDay(first);
      const m = from.slice(0, 7);
      const at = all.indexOf(m);
      if (at >= 0) split = from.endsWith("-01") ? at : at + 1 < all.length ? at + 1 : -1;
    }
    return { months: all, split, now };
  }
  const keep = (m: string): boolean => a.used.has(m) || m === now;
  let months: string[];
  if (a.period === 1) {
    const last = first.slice(0, 7);
    months = all.filter((m) => m <= last);
    // The first semester ends before the last day of its last month: that month is partial.
    // It is dropped only when it is wholly past and empty; a month still to come stays (dimmed),
    // so the table shows that the semester is not over and does not grow a column later.
    if (nextDay(first).slice(0, 7) === last && months[months.length - 1] === last && !keep(last) && last < now) months.pop();
  } else {
    const from = nextDay(first);
    const head = from.slice(0, 7);
    months = all.filter((m) => m >= head);
    // The second semester starts after the 1st: its first month is partial, dropped
    // (like semester 1's last one) only when it is wholly past and empty.
    if (!from.endsWith("-01") && months[0] === head && !keep(head) && head < now) months.shift();
  }
  return { months, split: -1, now };
}

/** The column of a grade: no date -> the last one, before the first -> the first, after the last -> the last. */
export function monthIndex(date: string | null | undefined, months: string[]): number {
  const last = Math.max(0, months.length - 1);
  if (!date) return last;
  const m = date.slice(0, 7);
  if (m < months[0]) return 0;
  if (m > months[last]) return last;
  const i = months.indexOf(m);
  return i < 0 ? last : i;
}
