import type { AnalyzeOptions, CommitRecord, GitStoryReport } from './types.js';
import { detectRepository } from './git/repository.js';
import { streamCommits } from './git/parser.js';
import { resolveTimeRange, timestampToDateKey } from './timeframe.js';
import {
  analyzeContributors,
  buildAliasResolver,
  isContributorExcluded,
} from './contributors/index.js';
import { computeCommitAnalytics } from './analyzers/commits.js';
import { analyzeFiles } from './analyzers/files.js';
import {
  buildWrappedSummary,
  computeGrowthSeries,
  computeYearOverYear,
  detectMilestones,
  getPreviousWindowBounds,
} from './timeline/milestones.js';
import { buildCacheKey, readCachedReport, writeCachedReport } from './metrics/cache.js';

export async function analyzeRepository(options: AnalyzeOptions): Promise<GitStoryReport> {
  const onProgress = options.onProgress;
  onProgress?.({ phase: 'detecting', commitsProcessed: 0, message: 'Inspecting Git repository...' });

  const privacy = {
    anonymizeContributors: options.privacy?.anonymizeContributors ?? false,
    excludeCommitMessages: options.privacy?.excludeCommitMessages ?? false,
    excludePaths: options.privacy?.excludePaths ?? [],
    excludeContributors: options.privacy?.excludeContributors ?? [],
    excludeBranches: options.privacy?.excludeBranches ?? [],
  };

  const detected = await detectRepository(options.repoPath, {
    branch: options.branch,
    excludeBranches: privacy.excludeBranches,
  });

  const timeRange = resolveTimeRange({
    period: options.period,
    since: options.since,
    until: options.until,
    timezone: options.timezone,
    now: options.now,
  });

  const cacheKey =
    options.useCache && detected.info.headHash
      ? buildCacheKey({
          head: detected.info.headHash,
          branch: detected.info.analyzedBranch,
          timeRange: {
            period: timeRange.period,
            sinceDate: timeRange.sinceDate,
            untilDate: timeRange.untilDate,
            timezone: timeRange.timezone,
          },
          contributors: options.contributors ?? {},
          privacy,
        })
      : null;

  if (cacheKey) {
    const cached = readCachedReport(detected.info.rootPath, cacheKey);
    if (cached) {
      onProgress?.({
        phase: 'done',
        commitsProcessed: cached.commits.totalInHistory,
        message: 'Loaded report from local cache.',
      });
      return cached;
    }
  }

  const resolveIdentity = buildAliasResolver(options.contributors);
  const allCommits: CommitRecord[] = [];
  const excludedContribs = privacy.excludeContributors;

  if (!detected.info.isEmpty) {
    onProgress?.({
      phase: 'reading-log',
      commitsProcessed: 0,
      message: `Reading history for branch "${detected.info.analyzedBranch}"...`,
    });

    await streamCommits({
      repoRoot: detected.info.rootPath,
      ref: detected.info.analyzedBranch,
      excludePaths: privacy.excludePaths,
      onCommit: (commit) => {
        const identity = resolveIdentity(commit.authorName, commit.authorEmail);
        if (isContributorExcluded(identity, commit.authorName, commit.authorEmail, excludedContribs)) {
          return;
        }
        allCommits.push(commit);
      },
      onProgress: (count) => {
        onProgress?.({
          phase: 'reading-log',
          commitsProcessed: count,
          message: `Parsed ${count.toLocaleString()} commits...`,
        });
      },
    });
  }

  onProgress?.({
    phase: 'analyzing',
    commitsProcessed: allCommits.length,
    message: 'Computing analytics and milestones...',
  });

  const allCommitsAsc = [...allCommits].sort((a, b) => a.authorTimestamp - b.authorTimestamp);

  const commitsInPeriodAsc = allCommitsAsc.filter((c) => {
    if (timeRange.sinceMs !== null && c.authorTimestamp < timeRange.sinceMs) return false;
    if (timeRange.untilMs !== null && c.authorTimestamp > timeRange.untilMs) return false;
    return true;
  });

  // Compute previous window commit count for period-over-period trend delta
  let previousPeriodCommitCount: number | null = null;
  const prevBounds = getPreviousWindowBounds(timeRange);
  if (prevBounds && allCommitsAsc.length > 0) {
    const earliestDate = timestampToDateKey(allCommitsAsc[0]!.authorTimestamp, timeRange.timezone);
    if (earliestDate <= prevBounds.untilDate) {
      previousPeriodCommitCount = allCommitsAsc.filter((c) => {
        const d = timestampToDateKey(c.authorTimestamp, timeRange.timezone);
        return d >= prevBounds.sinceDate && d <= prevBounds.untilDate;
      }).length;
    }
  }

  // Gather month keys represented across the period for contributor timelines
  const monthKeySet = new Set<string>();
  for (const c of commitsInPeriodAsc) {
    monthKeySet.add(timestampToDateKey(c.authorTimestamp, timeRange.timezone).slice(0, 7));
  }
  const allMonthKeys = Array.from(monthKeySet).sort((a, b) => a.localeCompare(b));

  const contributorResult = analyzeContributors(
    commitsInPeriodAsc,
    timeRange.timezone,
    resolveIdentity,
    privacy.anonymizeContributors,
    allMonthKeys,
  );

  const commitAnalytics = computeCommitAnalytics(
    commitsInPeriodAsc,
    allCommitsAsc.length,
    previousPeriodCommitCount,
    timeRange,
    contributorResult.commitAuthorMap,
    privacy.excludeCommitMessages,
  );

  const fileAnalytics = analyzeFiles(commitsInPeriodAsc);

  const milestones = detectMilestones(
    allCommitsAsc,
    commitsInPeriodAsc,
    detected.tags,
    timeRange,
    detected.info.isShallow,
    resolveIdentity,
    contributorResult.commitAuthorMap,
    privacy.excludeCommitMessages,
  );

  const growth = computeGrowthSeries(commitsInPeriodAsc, timeRange.timezone);

  const yearOverYear = computeYearOverYear(
    allCommitsAsc,
    commitsInPeriodAsc,
    timeRange,
    resolveIdentity,
  );

  const wrapped = buildWrappedSummary(
    timeRange,
    commitAnalytics,
    contributorResult.analytics,
    fileAnalytics,
    milestones,
    yearOverYear,
  );

  const warnings = [...detected.warnings];
  if (
    !detected.info.isEmpty &&
    commitsInPeriodAsc.length === 0 &&
    allCommitsAsc.length > 0
  ) {
    warnings.push(
      `No commits found in the selected period (${timeRange.label}). Total commits in history: ${allCommitsAsc.length}.`,
    );
  }

  const report: GitStoryReport = {
    schemaVersion: '1.0.0',
    generatedAt: (options.now ?? new Date()).toISOString(),
    repository: detected.info,
    timeRange,
    privacy: {
      anonymizeContributors: privacy.anonymizeContributors,
      excludeCommitMessages: privacy.excludeCommitMessages,
      excludedPathsCount: privacy.excludePaths.length,
      excludedContributorsCount: privacy.excludeContributors.length,
      excludedBranchesCount: privacy.excludeBranches.length,
    },
    commits: commitAnalytics,
    contributors: contributorResult.analytics,
    files: fileAnalytics,
    growth,
    milestones,
    wrapped,
    warnings,
  };

  if (cacheKey) {
    writeCachedReport(detected.info.rootPath, cacheKey, report);
  }

  onProgress?.({
    phase: 'done',
    commitsProcessed: allCommitsAsc.length,
    message: 'Analysis complete.',
  });

  return report;
}
