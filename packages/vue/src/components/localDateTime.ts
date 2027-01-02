/**
 * Local date-time wire helpers — the pure string ↔ segment conversions shared
 * by HkDateTimeField and hosts that need to pre-fill one half of the field.
 *
 * A value is a LOCAL wall-clock date-time ("YYYY-MM-DDTHH:mm", the native
 * datetime-local wire shape without seconds): it carries no offset, so the
 * host owns every timezone decision. An empty string means unset. Parsing is
 * deliberately strict — no space separator, fractional seconds, zone suffix,
 * padding, or calendar rollover is accepted — so both halves round-trip
 * byte-for-byte and the pickers always receive a valid segment.
 */
export interface LocalDateTimeParts {
  /** Local calendar day as `YYYY-MM-DD`. */
  date: string;
  /** Local wall-clock time as `HH:mm` (24-hour). */
  time: string;
}

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_TIME_RE = /^(\d{2}):(\d{2})$/;
const LOCAL_DATE_TIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;

// Arithmetic validation instead of `new Date(year, ...)`: the Date
// constructor maps years 0–99 to 1900–1999, which would mis-judge historic
// leap years. The proleptic Gregorian rules below are exact for every
// four-digit year.
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  }
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

function isValidLocalDate(value: string): boolean {
  const match = LOCAL_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  // HTML's valid-date rule requires a year greater than zero.
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

function isValidLocalTime(value: string): boolean {
  const match = LOCAL_TIME_RE.exec(value);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour <= 23 && minute <= 59;
}

/**
 * Split a local datetime string into its two picker segments.
 * Returns `null` for the empty/unset sentinel, partial input, or any invalid
 * date/time; never throws and never consults the timezone database.
 */
export function parseLocalDateTime(value: string): LocalDateTimeParts | null {
  if (typeof value !== "string") return null;
  const match = LOCAL_DATE_TIME_RE.exec(value);
  if (!match) return null;
  const date = match[1];
  const time = match[2];
  return isValidLocalDate(date) && isValidLocalTime(time) ? { date, time } : null;
}

/**
 * Compose two segments into the canonical local datetime string.
 * Returns the empty sentinel unless BOTH halves are valid, so a host can never
 * accidentally publish a half-filled value or a padded one.
 */
export function formatLocalDateTime(parts: Readonly<LocalDateTimeParts>): string {
  if (!parts || typeof parts.date !== "string" || typeof parts.time !== "string") return "";
  if (!isValidLocalDate(parts.date) || !isValidLocalTime(parts.time)) return "";
  return `${parts.date}T${parts.time}`;
}
