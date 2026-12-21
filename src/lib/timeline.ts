import type { Season } from "./seasons";
import { berlinDate } from "./status";

/** One shaded stretch on the year bar, as percentages of the full width. */
export interface Segment {
  leftPct: number;
  widthPct: number;
  conditional: boolean;
}

// Days before the 1st of each month in a non-leap year.
const DAYS_BEFORE_MONTH = [
  0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334,
];

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/**
 * Position of a MM-DD date on the axis of `year`, as a fraction 0..1. The axis has
 * 366 days in a leap year, so 29 February gets its own day; otherwise 365, and an
 * "02-29" end (end of February) counts as the 28th. With `inclusiveEnd`, returns
 * the point *after* that day, so an end date covers its whole box.
 */
export function dayFraction(
  mmdd: string,
  inclusiveEnd: boolean,
  year: number,
): number {
  const leap = isLeapYear(year);
  const [month, day] = (!leap && mmdd === "02-29" ? "02-28" : mmdd)
    .split("-")
    .map(Number);
  const dayOfYear =
    DAYS_BEFORE_MONTH[month - 1] +
    (leap && month > 2 ? 1 : 0) +
    (day - 1) +
    (inclusiveEnd ? 1 : 0);
  return dayOfYear / (leap ? 366 : 365);
}

/**
 * The open stretches of a season as bar segments. A period wrapping the year end
 * (end < start) becomes two segments — one to Dec 31, one from Jan 1 — which is
 * how it reads on a Jan→Dec axis. `year` picks the 365- or 366-day axis. Closed and permit-only seasons have none.
 */
export function seasonSegments(season: Season, year: number): Segment[] {
  const conditional = season.conditional === true;
  if (season.type === "closed") return [];
  if (season.type === "year-round") {
    return [{ leftPct: 0, widthPct: 100, conditional }];
  }

  const segments: Segment[] = [];
  for (const period of season.periods ?? []) {
    const start = dayFraction(period.start, false, year);
    const end = dayFraction(period.end, true, year);
    if (start < end) {
      segments.push({
        leftPct: start * 100,
        widthPct: (end - start) * 100,
        conditional,
      });
    } else {
      segments.push({
        leftPct: start * 100,
        widthPct: (1 - start) * 100,
        conditional,
      });
      segments.push({ leftPct: 0, widthPct: end * 100, conditional });
    }
  }
  return segments;
}

/** Where the "heute" marker sits on this year's axis, as a fraction 0..1 (Berlin). */
export function todayFraction(now: Date): number {
  const { year, month, day } = berlinDate(now);
  return dayFraction(
    `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    false,
    year,
  );
}
