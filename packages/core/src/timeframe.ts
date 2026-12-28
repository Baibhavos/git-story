import type { ReportPeriod, TimeRange } from './types.js';
import { assertValidDateString, assertValidTimezone } from './security.js';

export const REPORT_PERIODS: readonly ReportPeriod[] = [
  '7d',
  '30d',
  '90d',
  'last-month',
  'last-3-months',
  'last-6-months',
  'this-year',
  'last-year',
  'all',
] as const;

export interface ZonedDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number;
  second: number;
  weekday: number; // 0=Sun..6=Sat
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timezone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timezone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
    formatterCache.set(timezone, fmt);
  }
  return fmt;
}

export function getZonedParts(timestampMs: number, timezone: string): ZonedDateParts {
  const parts = getFormatter(timezone).formatToParts(new Date(timestampMs));
  let year = 0;
  let month = 1;
  let day = 1;
  let hour = 0;
  let minute = 0;
  let second = 0;
  let weekday = 0;

  for (const p of parts) {
    switch (p.type) {
      case 'year':
        year = Number(p.value);
        break;
      case 'month':
        month = Number(p.value);
        break;
      case 'day':
        day = Number(p.value);
        break;
      case 'hour':
        hour = Number(p.value) === 24 ? 0 : Number(p.value);
        break;
      case 'minute':
        minute = Number(p.value);
        break;
      case 'second':
        second = Number(p.value);
        break;
      case 'weekday':
        weekday = WEEKDAY_MAP[p.value] ?? 0;
        break;
    }
  }
  return { year, month, day, hour, minute, second, weekday };
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function timestampToDateKey(timestampMs: number, timezone: string): string {
  const { year, month, day } = getZonedParts(timestampMs, timezone);
  return formatDateKey(year, month, day);
}

/**
 * Computes ISO 8601 week string (YYYY-Www) and Monday start date from a YYYY-MM-DD key.
 */
export function dateKeyToIsoWeek(dateKey: string): { week: string; startDate: string } {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7; // Mon=1..Sun=7
  // Monday of this week
  const monday = new Date(date.getTime());
  monday.setUTCDate(date.getUTCDate() - (dayNum - 1));
  const startDate = formatDateKey(
    monday.getUTCFullYear(),
    monday.getUTCMonth() + 1,
    monday.getUTCDate(),
  );

  // Thursday determines the ISO week-year
  const thursday = new Date(date.getTime());
  thursday.setUTCDate(date.getUTCDate() + (4 - dayNum));
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return {
    week: `${thursday.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    startDate,
  };
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return formatDateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function daysBetweenInclusive(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split('-').map(Number) as [number, number, number];
  const [ey, em, ed] = endKey.split('-').map(Number) as [number, number, number];
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  if (endMs < startMs) return 0;
  return Math.floor((endMs - startMs) / 86400000) + 1;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Converts a local wall-clock timestamp in `timezone` into a UTC epoch millisecond value.
 * Handles DST transitions accurately with a two-pass offset calculation.
 */
export function zonedDateTimeToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timezone: string,
): number {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const pass1Parts = getZonedParts(targetAsUtc, timezone);
  const pass1AsUtc = Date.UTC(
    pass1Parts.year,
    pass1Parts.month - 1,
    pass1Parts.day,
    pass1Parts.hour,
    pass1Parts.minute,
    pass1Parts.second,
    ms,
  );
  const offset1 = pass1AsUtc - targetAsUtc;
  const guess = targetAsUtc - offset1;

  const pass2Parts = getZonedParts(guess, timezone);
  const pass2AsUtc = Date.UTC(
    pass2Parts.year,
    pass2Parts.month - 1,
    pass2Parts.day,
    pass2Parts.hour,
    pass2Parts.minute,
    pass2Parts.second,
    ms,
  );
  const offset2 = pass2AsUtc - guess;
  return targetAsUtc - offset2;
}

export function startOfDayUtcMs(dateKey: string, timezone: string): number {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  return zonedDateTimeToUtcMs(y, m, d, 0, 0, 0, 0, timezone);
}

export function endOfDayUtcMs(dateKey: string, timezone: string): number {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  return zonedDateTimeToUtcMs(y, m, d, 23, 59, 59, 999, timezone);
}

export interface ResolveTimeRangeInput {
  period?: ReportPeriod;
  since?: string;
  until?: string;
  timezone?: string;
  now?: Date;
}

function shiftMonth(year: number, month: number, deltaMonths: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + deltaMonths;
  return {
    year: Math.floor(total / 12),
    month: (total % 12 + 12) % 12 + 1,
  };
}

/**
 * Resolves a timeframe option into exact calendar boundaries in the configured timezone.
 * Both `sinceDate` and `untilDate` are INCLUSIVE calendar dates in `timezone`.
 */
export function resolveTimeRange(input: ResolveTimeRangeInput): TimeRange {
  const timezone = assertValidTimezone(input.timezone ?? 'UTC');
  const nowMs = (input.now ?? new Date()).getTime();
  const today = getZonedParts(nowMs, timezone);
  const todayKey = formatDateKey(today.year, today.month, today.day);

  const boundaryNote = `Dates are inclusive in timezone ${timezone} (00:00:00.000 on start date through 23:59:59.999 on end date).`;

  if (input.since || input.until) {
    const sinceDate = input.since ? assertValidDateString(input.since, 'since') : null;
    const untilDate = input.until ? assertValidDateString(input.until, 'until') : todayKey;
    if (sinceDate && untilDate && sinceDate > untilDate) {
      throw new Error(`Invalid date range: --since (${sinceDate}) must be on or before --until (${untilDate}).`);
    }
    return {
      label: sinceDate ? `${sinceDate} to ${untilDate}` : `Up to ${untilDate}`,
      period: 'custom',
      timezone,
      sinceDate,
      untilDate,
      sinceMs: sinceDate ? startOfDayUtcMs(sinceDate, timezone) : null,
      untilMs: untilDate ? endOfDayUtcMs(untilDate, timezone) : null,
      boundaryNote,
    };
  }

  const period: ReportPeriod = input.period ?? '30d';

  let sinceDate: string | null = null;
  let untilDate: string | null = todayKey;
  let label = '';

  switch (period) {
    case '7d':
      sinceDate = addDaysToDateKey(todayKey, -6);
      label = 'Last 7 days';
      break;
    case '30d':
      sinceDate = addDaysToDateKey(todayKey, -29);
      label = 'Last 30 days';
      break;
    case '90d':
      sinceDate = addDaysToDateKey(todayKey, -89);
      label = 'Last 90 days';
      break;
    case 'last-month': {
      const prev = shiftMonth(today.year, today.month, -1);
      sinceDate = formatDateKey(prev.year, prev.month, 1);
      untilDate = formatDateKey(prev.year, prev.month, daysInMonth(prev.year, prev.month));
      label = `Last month (${formatMonthKey(prev.year, prev.month)})`;
      break;
    }
    case 'last-3-months': {
      const start = shiftMonth(today.year, today.month, -3);
      const end = shiftMonth(today.year, today.month, -1);
      sinceDate = formatDateKey(start.year, start.month, 1);
      untilDate = formatDateKey(end.year, end.month, daysInMonth(end.year, end.month));
      label = `Last 3 months (${formatMonthKey(start.year, start.month)} to ${formatMonthKey(end.year, end.month)})`;
      break;
    }
    case 'last-6-months': {
      const start = shiftMonth(today.year, today.month, -6);
      const end = shiftMonth(today.year, today.month, -1);
      sinceDate = formatDateKey(start.year, start.month, 1);
      untilDate = formatDateKey(end.year, end.month, daysInMonth(end.year, end.month));
      label = `Last 6 months (${formatMonthKey(start.year, start.month)} to ${formatMonthKey(end.year, end.month)})`;
      break;
    }
    case 'this-year':
      sinceDate = formatDateKey(today.year, 1, 1);
      untilDate = todayKey;
      label = `This year (${today.year})`;
      break;
    case 'last-year': {
      const y = today.year - 1;
      sinceDate = formatDateKey(y, 1, 1);
      untilDate = formatDateKey(y, 12, 31);
      label = `Last year (${y})`;
      break;
    }
    case 'all':
      sinceDate = null;
      untilDate = null;
      label = 'All time';
      break;
  }

  return {
    label,
    period,
    timezone,
    sinceDate,
    untilDate,
    sinceMs: sinceDate ? startOfDayUtcMs(sinceDate, timezone) : null,
    untilMs: untilDate ? endOfDayUtcMs(untilDate, timezone) : null,
    boundaryNote,
  };
}
