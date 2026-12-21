import type { Period, Season } from "./seasons";

const MONTHS_DE = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

/** "09-01" → "1. September"; "02-29" means end of February in any year → "Ende Februar". */
export function formatMonthDay(mmdd: string): string {
  if (mmdd === "02-29") return "Ende Februar";
  const [month, day] = mmdd.split("-").map(Number);
  return `${day}. ${MONTHS_DE[month - 1]}`;
}

/** "1. September – 31. Januar" for one open window. */
export function formatPeriod(period: Period): string {
  return `${formatMonthDay(period.start)} – ${formatMonthDay(period.end)}`;
}

/**
 * Shown for a season without fixed dates. Neutral on purpose: some need an individual
 * permit (Bavaria), others open under a management plan (Brandenburg wolf). The exact
 * rule is in `conditionNotes`.
 */
export const NO_CALENDAR_TEXT = "nur in Ausnahmefällen";

/** The season's calendar in words, independent of today's date. */
export function seasonCalendarText(season: Season): string {
  if (season.type === "year-round") return "ganzjährig";
  if (season.type === "closed") return "keine Jagdzeit";
  const periods = season.periods ?? [];
  if (periods.length === 0) return NO_CALENDAR_TEXT;
  return periods.map(formatPeriod).join(" · ");
}
