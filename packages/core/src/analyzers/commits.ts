import type {
  CommitAnalytics,
  CommitCategory,
  CommitRecord,
  CommitSummary,
  DateBucket,
  HourBucket,
  MonthBucket,
  StreakInfo,
  TimeRange,
  WeekdayBucket,
  WeekBucket,
} from '../types.js';
import {
  addDaysToDateKey,
  dateKeyToIsoWeek,
  daysBetweenInclusive,
  formatMonthKey,
  getZonedParts,
  timestampToDateKey,
} from '../timeframe.js';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function emptyCategoryCounts(): Record<CommitCategory, number> {
  return {
    feat: 0,
    fix: 0,
    refactor: 0,
    docs: 0,
    test: 0,
    chore: 0,
    perf: 0,
    style: 0,
    build: 0,
    ci: 0,
    revert: 0,
    other: 0,
  };
}

export function computeStreaks(sortedUniqueDates: readonly string[]): StreakInfo {
  if (sortedUniqueDates.length === 0) {
    return {
      longestDays: 0,
      longestStart: null,
      longestEnd: null,
      currentDays: 0,
      currentStart: null,
      currentEnd: null,
    };
  }

  let longestLen = 1;
  let longestStart = sortedUniqueDates[0]!;
  let longestEnd = sortedUniqueDates[0]!;

  let runLen = 1;
  let runStart = sortedUniqueDates[0]!;
  let prev = sortedUniqueDates[0]!;

  for (let i = 1; i < sortedUniqueDates.length; i++) {
    const curr = sortedUniqueDates[i]!;
    if (addDaysToDateKey(prev, 1) === curr) {
      runLen += 1;
    } else {
      if (runLen > longestLen) {
        longestLen = runLen;
        longestStart = runStart;
        longestEnd = prev;
      }
      runLen = 1;
      runStart = curr;
    }
    prev = curr;
  }

  if (runLen > longestLen) {
    longestLen = runLen;
    longestStart = runStart;
    longestEnd = prev;
  }

  return {
    longestDays: longestLen,
    longestStart,
    longestEnd,
    currentDays: runLen,
    currentStart: runStart,
    currentEnd: prev,
  };
}

export function computeCommitAnalytics(
  commitsInPeriod: readonly CommitRecord[],
  totalInHistory: number,
  previousPeriodCommitCount: number | null,
  timeRange: TimeRange,
  authorMap: Map<string, { id: string; name: string }>,
  excludeCommitMessages: boolean,
): CommitAnalytics {
  const tz = timeRange.timezone;
  const perDayMap = new Map<
    string,
    { commits: number; additions: number; deletions: number; contributors: Set<string> }
  >();
  const perWeekMap = new Map<
    string,
    { startDate: string; commits: number; additions: number; deletions: number }
  >();
  const perMonthMap = new Map<
    string,
    { commits: number; additions: number; deletions: number; contributors: Set<string> }
  >();

  const byHour: HourBucket[] = Array.from({ length: 24 }, (_, hour) => ({ hour, commits: 0 }));
  const byWeekday: WeekdayBucket[] = WEEKDAY_LABELS.map((label, weekday) => ({
    weekday,
    label,
    commits: 0,
  }));
  const byCategory = emptyCategoryCounts();

  let mergeCommits = 0;

  // Sort chronologically ascending for consistent first/latest and growth calculation
  const sorted = [...commitsInPeriod].sort((a, b) => a.authorTimestamp - b.authorTimestamp);

  for (const commit of sorted) {
    const parts = getZonedParts(commit.authorTimestamp, tz);
    const dateKey = timestampToDateKey(commit.authorTimestamp, tz);
    const { week, startDate } = dateKeyToIsoWeek(dateKey);
    const monthKey = formatMonthKey(parts.year, parts.month);
    const authorId = authorMap.get(commit.hash)?.id ?? 'unknown';

    if (commit.isMerge) mergeCommits += 1;

    let day = perDayMap.get(dateKey);
    if (!day) {
      day = { commits: 0, additions: 0, deletions: 0, contributors: new Set() };
      perDayMap.set(dateKey, day);
    }
    day.commits += 1;
    day.additions += commit.additions;
    day.deletions += commit.deletions;
    day.contributors.add(authorId);

    let wk = perWeekMap.get(week);
    if (!wk) {
      wk = { startDate, commits: 0, additions: 0, deletions: 0 };
      perWeekMap.set(week, wk);
    }
    wk.commits += 1;
    wk.additions += commit.additions;
    wk.deletions += commit.deletions;

    let mo = perMonthMap.get(monthKey);
    if (!mo) {
      mo = { commits: 0, additions: 0, deletions: 0, contributors: new Set() };
      perMonthMap.set(monthKey, mo);
    }
    mo.commits += 1;
    mo.additions += commit.additions;
    mo.deletions += commit.deletions;
    mo.contributors.add(authorId);

    byHour[parts.hour]!.commits += 1;
    byWeekday[parts.weekday]!.commits += 1;
    byCategory[commit.category] += 1;
  }

  const perDay: DateBucket[] = Array.from(perDayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({
      date,
      commits: data.commits,
      additions: data.additions,
      deletions: data.deletions,
      contributors: data.contributors.size,
    }));

  const perWeek: WeekBucket[] = Array.from(perWeekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, data]) => ({
      week,
      startDate: data.startDate,
      commits: data.commits,
      additions: data.additions,
      deletions: data.deletions,
    }));

  const perMonth: MonthBucket[] = Array.from(perMonthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      commits: data.commits,
      additions: data.additions,
      deletions: data.deletions,
      contributors: data.contributors.size,
    }));

  const activeDays = perDay.length;
  const totalDaysInRange = (() => {
    if (timeRange.sinceDate && timeRange.untilDate) {
      return daysBetweenInclusive(timeRange.sinceDate, timeRange.untilDate);
    }
    if (perDay.length > 0) {
      return daysBetweenInclusive(perDay[0]!.date, perDay[perDay.length - 1]!.date);
    }
    return 0;
  })();

  const averagePerActiveDay =
    activeDays > 0 ? Number((sorted.length / activeDays).toFixed(2)) : 0;
  const averagePerCalendarDay =
    totalDaysInRange > 0 ? Number((sorted.length / totalDaysInRange).toFixed(2)) : 0;

  const toSummary = (c: CommitRecord): CommitSummary => {
    const author = authorMap.get(c.hash) ?? { id: 'unknown', name: 'Unknown' };
    return {
      hash: c.hash,
      shortHash: c.shortHash,
      date: timestampToDateKey(c.authorTimestamp, tz),
      timestamp: c.authorTimestamp,
      authorId: author.id,
      authorName: author.name,
      subject: excludeCommitMessages ? '[Commit message hidden by privacy settings]' : c.subject,
      category: c.category,
      isMerge: c.isMerge,
      filesChanged: c.files.length,
      additions: c.additions,
      deletions: c.deletions,
    };
  };

  const firstCommit = sorted.length > 0 ? toSummary(sorted[0]!) : null;
  const latestCommit = sorted.length > 0 ? toSummary(sorted[sorted.length - 1]!) : null;

  const streak = computeStreaks(perDay.map((d) => d.date));

  const mostActiveDay = perDay.reduce<DateBucket | null>(
    (best, curr) => (!best || curr.commits > best.commits ? curr : best),
    null,
  );
  const mostActiveWeek = perWeek.reduce<WeekBucket | null>(
    (best, curr) => (!best || curr.commits > best.commits ? curr : best),
    null,
  );
  const mostActiveMonth = perMonth.reduce<MonthBucket | null>(
    (best, curr) => (!best || curr.commits > best.commits ? curr : best),
    null,
  );

  let trendDeltaPercent: number | null = null;
  if (previousPeriodCommitCount !== null && previousPeriodCommitCount > 0) {
    trendDeltaPercent = Number(
      (((sorted.length - previousPeriodCommitCount) / previousPeriodCommitCount) * 100).toFixed(1),
    );
  }

  // Keep latest 100 commits for interactive timeline exploration without bloating JSON/HTML
  const recentCommits = sorted.slice(-100).reverse().map(toSummary);

  return {
    totalInHistory,
    totalInPeriod: sorted.length,
    mergeCommits,
    activeDays,
    totalDaysInRange,
    averagePerActiveDay,
    averagePerCalendarDay,
    firstCommit,
    latestCommit,
    streak,
    perDay,
    perWeek,
    perMonth,
    byHour,
    byWeekday,
    byCategory,
    mostActiveDay,
    mostActiveWeek,
    mostActiveMonth,
    trendDeltaPercent,
    recentCommits,
  };
}
