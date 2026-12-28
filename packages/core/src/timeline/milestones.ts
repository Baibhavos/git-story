import type {
  CommitAnalytics,
  CommitCategory,
  CommitRecord,
  ContributorAnalytics,
  FileAnalytics,
  GrowthPoint,
  Milestone,
  TagRecord,
  TimeRange,
  WrappedSummary,
  YearOverYearComparison,
} from '../types.js';
import { addDaysToDateKey, daysBetweenInclusive, timestampToDateKey } from '../timeframe.js';
import type { ResolvedIdentity } from '../contributors/index.js';

const DEPENDENCY_FILES = new Set([
  'package.json',
  'pnpm-lock.yaml',
  'package-lock.json',
  'yarn.lock',
  'cargo.toml',
  'go.mod',
  'pyproject.toml',
  'requirements.txt',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'gemfile',
  'composer.json',
]);

function isReleaseTag(name: string): boolean {
  return /^v?\d+\.\d+/.test(name.trim());
}

function basenameLower(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return (idx === -1 ? filePath : filePath.slice(idx + 1)).toLowerCase();
}

function topLevelDir(filePath: string): string | null {
  const idx = filePath.indexOf('/');
  return idx === -1 ? null : filePath.slice(0, idx);
}

export function detectMilestones(
  allCommitsAsc: readonly CommitRecord[],
  commitsInPeriodAsc: readonly CommitRecord[],
  tags: readonly TagRecord[],
  timeRange: TimeRange,
  isShallow: boolean,
  resolveIdentity: (name: string, email: string) => ResolvedIdentity,
  authorDisplayMap: Map<string, { id: string; name: string }>,
  excludeCommitMessages: boolean,
): Milestone[] {
  const milestones: Milestone[] = [];
  const tz = timeRange.timezone;
  const inRange = (ts: number): boolean => {
    if (timeRange.sinceMs !== null && ts < timeRange.sinceMs) return false;
    if (timeRange.untilMs !== null && ts > timeRange.untilMs) return false;
    return true;
  };

  // 1. First commit in history (if within period)
  if (allCommitsAsc.length > 0) {
    const first = allCommitsAsc[0]!;
    if (inRange(first.authorTimestamp)) {
      const date = timestampToDateKey(first.authorTimestamp, tz);
      milestones.push({
        id: `first-commit-${first.shortHash}`,
        type: 'first-commit',
        date,
        timestamp: first.authorTimestamp,
        title: isShallow ? 'Earliest reachable commit' : 'First commit recorded',
        description: isShallow
          ? `Earliest visible commit in this shallow clone (${first.shortHash}).`
          : `Initial commit ${first.shortHash} started the repository history.`,
        commitHash: first.shortHash,
      });
    }
  }

  // 2. Release tags within period
  const releaseTags = tags.filter((t) => inRange(t.timestamp) && isReleaseTag(t.name));
  const firstReleaseTagEver = tags.find((t) => isReleaseTag(t.name));
  for (const tag of releaseTags.slice(0, 12)) {
    const isFirstEver = firstReleaseTagEver?.name === tag.name;
    milestones.push({
      id: `tag-${tag.name}`,
      type: 'release-tag',
      date: timestampToDateKey(tag.timestamp, tz),
      timestamp: tag.timestamp,
      title: isFirstEver ? `First release tag: ${tag.name}` : `Tag created: ${tag.name}`,
      description:
        !excludeCommitMessages && tag.subject
          ? `Git tag ${tag.name} (${tag.subject.slice(0, 80)}).`
          : `Git tag ${tag.name} recorded in repository history.`,
      tag: tag.name,
      commitHash: tag.commitHash.slice(0, 7),
    });
  }

  // Track seen contributors & top-level dirs prior to period to report genuinely new ones
  const seenContributors = new Set<string>();
  const seenDirs = new Set<string>();
  if (timeRange.sinceMs !== null) {
    for (const c of allCommitsAsc) {
      if (c.authorTimestamp >= timeRange.sinceMs) break;
      seenContributors.add(resolveIdentity(c.authorName, c.authorEmail).canonicalKey);
      for (const f of c.files) {
        const d = topLevelDir(f.path);
        if (d) seenDirs.add(d);
      }
    }
  }

  let newContribMilestones = 0;
  let majorAdditionMilestones = 0;
  let refactorMilestones = 0;
  let depMilestones = 0;
  let structureMilestones = 0;

  for (const commit of commitsInPeriodAsc) {
    const date = timestampToDateKey(commit.authorTimestamp, tz);
    const identity = resolveIdentity(commit.authorName, commit.authorEmail);

    // 3. New contributor appearances (skip very first commit since it's already noted)
    if (!seenContributors.has(identity.canonicalKey)) {
      seenContributors.add(identity.canonicalKey);
      if (newContribMilestones < 8 && seenContributors.size > 1) {
        const displayName = authorDisplayMap.get(commit.hash)?.name ?? identity.displayName;
        milestones.push({
          id: `new-contrib-${commit.shortHash}`,
          type: 'new-contributor',
          date,
          timestamp: commit.authorTimestamp,
          title: `New contributor: ${displayName}`,
          description: `First commit observed from ${displayName} (${commit.shortHash}).`,
          commitHash: commit.shortHash,
        });
        newContribMilestones += 1;
      }
    }

    // 4. Significant file additions (15+ files created in a single commit)
    const createdFiles = commit.files.filter((f) => f.status === 'A').length;
    if (createdFiles >= 15 && majorAdditionMilestones < 6) {
      milestones.push({
        id: `major-add-${commit.shortHash}`,
        type: 'major-addition',
        date,
        timestamp: commit.authorTimestamp,
        title: `Added ${createdFiles} files`,
        description: `Commit ${commit.shortHash} created ${createdFiles} new files (+${commit.additions} / -${commit.deletions} lines).`,
        commitHash: commit.shortHash,
        meta: { filesCreated: createdFiles },
      });
      majorAdditionMilestones += 1;
    }

    // 5. Large refactor commit (heavy simultaneous additions + deletions across >= 8 files)
    if (
      !commit.isMerge &&
      commit.files.length >= 8 &&
      commit.additions >= 200 &&
      commit.deletions >= 200 &&
      refactorMilestones < 6
    ) {
      milestones.push({
        id: `refactor-${commit.shortHash}`,
        type: 'major-refactor',
        date,
        timestamp: commit.authorTimestamp,
        title: `Large code restructuring (${commit.files.length} files)`,
        description: `Commit ${commit.shortHash} modified ${commit.files.length} files (+${commit.additions} / -${commit.deletions} lines).`,
        commitHash: commit.shortHash,
      });
      refactorMilestones += 1;
    }

    // 6. Major dependency manifest updates
    if (depMilestones < 5 && !commit.isMerge) {
      const depFiles = commit.files.filter(
        (f) =>
          DEPENDENCY_FILES.has(basenameLower(f.path)) &&
          (f.status === 'A' || f.additions + f.deletions >= 25),
      );
      if (depFiles.length > 0 && !depFiles.every((f) => f.path.endsWith('lock.yaml') || f.path.endsWith('lock.json'))) {
        const manifest = depFiles[0]!;
        milestones.push({
          id: `dep-${commit.shortHash}`,
          type: 'dependency-change',
          date,
          timestamp: commit.authorTimestamp,
          title: `Dependency file updated: ${manifest.path}`,
          description: `Commit ${commit.shortHash} changed ${manifest.path} (+${manifest.additions} / -${manifest.deletions} lines).`,
          commitHash: commit.shortHash,
        });
        depMilestones += 1;
      }
    }

    // 7. New top-level directory added (structure change)
    if (structureMilestones < 6 && seenDirs.size > 0) {
      const newDirs: string[] = [];
      for (const f of commit.files) {
        const d = topLevelDir(f.path);
        if (d && !seenDirs.has(d)) {
          seenDirs.add(d);
          newDirs.push(d);
        }
      }
      if (newDirs.length > 0 && createdFiles >= 2) {
        milestones.push({
          id: `struct-${commit.shortHash}`,
          type: 'structure-change',
          date,
          timestamp: commit.authorTimestamp,
          title: `New top-level directory: ${newDirs[0]}/`,
          description: `Commit ${commit.shortHash} introduced ${newDirs.map((d) => `${d}/`).join(', ')}.`,
          commitHash: commit.shortHash,
        });
        structureMilestones += 1;
      }
    } else {
      for (const f of commit.files) {
        const d = topLevelDir(f.path);
        if (d) seenDirs.add(d);
      }
    }
  }

  return milestones.sort((a, b) => a.timestamp - b.timestamp).slice(0, 30);
}

export function computeGrowthSeries(
  commitsInPeriodAsc: readonly CommitRecord[],
  timezone: string,
): GrowthPoint[] {
  const byDate = new Map<string, { commits: number; netLines: number }>();
  for (const c of commitsInPeriodAsc) {
    const date = timestampToDateKey(c.authorTimestamp, timezone);
    const entry = byDate.get(date) ?? { commits: 0, netLines: 0 };
    entry.commits += 1;
    entry.netLines += c.additions - c.deletions;
    byDate.set(date, entry);
  }

  let cumulativeCommits = 0;
  let cumulativeNetLines = 0;
  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => {
      cumulativeCommits += data.commits;
      cumulativeNetLines += data.netLines;
      return { date, cumulativeCommits, cumulativeNetLines };
    });
}

function pctDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function computeYearOverYear(
  allCommitsAsc: readonly CommitRecord[],
  commitsInPeriodAsc: readonly CommitRecord[],
  timeRange: TimeRange,
  resolveIdentity: (name: string, email: string) => ResolvedIdentity,
): YearOverYearComparison | null {
  if (!timeRange.sinceDate || !timeRange.untilDate || allCommitsAsc.length === 0) {
    return null;
  }

  const tz = timeRange.timezone;
  const shiftYear = (dateKey: string, delta: number): string => {
    const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
    const safeDay = m === 2 && d === 29 ? 28 : d;
    return `${String(y + delta).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
  };

  const prevStart = shiftYear(timeRange.sinceDate, -1);
  const prevEnd = shiftYear(timeRange.untilDate, -1);

  const earliestDate = timestampToDateKey(allCommitsAsc[0]!.authorTimestamp, tz);
  // Only show YoY when repository history reaches into the previous comparison window
  if (earliestDate > prevEnd) {
    return null;
  }

  const prevCommits = allCommitsAsc.filter((c) => {
    const d = timestampToDateKey(c.authorTimestamp, tz);
    return d >= prevStart && d <= prevEnd;
  });

  if (prevCommits.length === 0) return null;

  const currContribs = new Set(
    commitsInPeriodAsc.map((c) => resolveIdentity(c.authorName, c.authorEmail).canonicalKey),
  );
  const prevContribs = new Set(
    prevCommits.map((c) => resolveIdentity(c.authorName, c.authorEmail).canonicalKey),
  );

  const currDays = new Set(commitsInPeriodAsc.map((c) => timestampToDateKey(c.authorTimestamp, tz)));
  const prevDays = new Set(prevCommits.map((c) => timestampToDateKey(c.authorTimestamp, tz)));

  let currAdd = 0;
  let currDel = 0;
  for (const c of commitsInPeriodAsc) {
    currAdd += c.additions;
    currDel += c.deletions;
  }

  let prevAdd = 0;
  let prevDel = 0;
  for (const c of prevCommits) {
    prevAdd += c.additions;
    prevDel += c.deletions;
  }

  return {
    currentLabel: `${timeRange.sinceDate} – ${timeRange.untilDate}`,
    previousLabel: `${prevStart} – ${prevEnd}`,
    currentCommits: commitsInPeriodAsc.length,
    previousCommits: prevCommits.length,
    commitsDeltaPercent: pctDelta(commitsInPeriodAsc.length, prevCommits.length),
    currentContributors: currContribs.size,
    previousContributors: prevContribs.size,
    contributorsDeltaPercent: pctDelta(currContribs.size, prevContribs.size),
    currentActiveDays: currDays.size,
    previousActiveDays: prevDays.size,
    activeDaysDeltaPercent: pctDelta(currDays.size, prevDays.size),
    currentAdditions: currAdd,
    previousAdditions: prevAdd,
    currentDeletions: currDel,
    previousDeletions: prevDel,
  };
}

export function buildWrappedSummary(
  timeRange: TimeRange,
  commits: CommitAnalytics,
  contributors: ContributorAnalytics,
  files: FileAnalytics,
  milestones: readonly Milestone[],
  yearOverYear: YearOverYearComparison | null,
): WrappedSummary {
  const categoryEntries = Object.entries(commits.byCategory) as Array<[CommitCategory, number]>;
  const nonOther = categoryEntries
    .filter(([cat, count]) => cat !== 'other' && count > 0)
    .sort((a, b) => b[1] - a[1]);

  const topCatEntry = nonOther[0] ?? categoryEntries.sort((a, b) => b[1] - a[1])[0];
  const topCategory =
    topCatEntry && topCatEntry[1] > 0 && commits.totalInPeriod > 0
      ? {
          category: topCatEntry[0],
          count: topCatEntry[1],
          percentage: Number(((topCatEntry[1] / commits.totalInPeriod) * 100).toFixed(1)),
        }
      : null;

  const mostActiveContributor = contributors.allContributors[0] ?? null;
  const mostChangedFile = files.topFiles[0] ?? null;
  const mostActiveDirectory = files.topDirectories[0] ?? null;

  const highlights: string[] = [];
  if (commits.totalInPeriod > 0) {
    highlights.push(
      `${commits.totalInPeriod.toLocaleString()} commit${commits.totalInPeriod === 1 ? '' : 's'} recorded across ${commits.activeDays} active day${commits.activeDays === 1 ? '' : 's'}.`,
    );
  }
  if (commits.mostActiveMonth) {
    highlights.push(
      `Peak month was ${commits.mostActiveMonth.month} with ${commits.mostActiveMonth.commits} commits.`,
    );
  }
  if (commits.streak.longestDays > 1) {
    highlights.push(
      `Longest consecutive commit activity streak lasted ${commits.streak.longestDays} days (${commits.streak.longestStart} to ${commits.streak.longestEnd}).`,
    );
  }
  if (mostActiveDirectory) {
    highlights.push(
      `Most frequently updated directory was "${mostActiveDirectory.directory}" (${mostActiveDirectory.commits} commits).`,
    );
  }
  if (yearOverYear && yearOverYear.commitsDeltaPercent !== null) {
    const dir = yearOverYear.commitsDeltaPercent >= 0 ? 'up' : 'down';
    highlights.push(
      `Commit count is ${dir} ${Math.abs(yearOverYear.commitsDeltaPercent)}% compared to ${yearOverYear.previousLabel}.`,
    );
  }

  return {
    periodLabel: timeRange.label,
    totalCommits: commits.totalInPeriod,
    totalContributors: contributors.totalUnique,
    activeDays: commits.activeDays,
    mostActiveMonth: commits.mostActiveMonth,
    mostActiveDay: commits.mostActiveDay,
    mostActiveContributor,
    mostChangedFile,
    mostActiveDirectory,
    longestStreak: commits.streak,
    topCategory,
    highlights,
    milestones: milestones.slice(0, 12),
    yearOverYear,
    disclaimer:
      'Commit-based activity reflects recorded Git history only. It is not a measure of coding hours, effort, code quality, or individual productivity.',
  };
}

/**
 * Computes the comparison window immediately preceding a time range (for trend delta %).
 */
export function getPreviousWindowBounds(
  timeRange: TimeRange,
): { sinceDate: string; untilDate: string } | null {
  if (!timeRange.sinceDate || !timeRange.untilDate) return null;
  const spanDays = daysBetweenInclusive(timeRange.sinceDate, timeRange.untilDate);
  if (spanDays <= 0) return null;
  const prevUntil = addDaysToDateKey(timeRange.sinceDate, -1);
  const prevSince = addDaysToDateKey(prevUntil, -(spanDays - 1));
  return { sinceDate: prevSince, untilDate: prevUntil };
}
