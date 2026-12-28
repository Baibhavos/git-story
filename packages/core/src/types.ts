export type ReportPeriod =
  | '7d'
  | '30d'
  | '90d'
  | 'last-month'
  | 'last-3-months'
  | 'last-6-months'
  | 'this-year'
  | 'last-year'
  | 'all';

export type ReportFormat = 'html' | 'svg' | 'json';

export type CommitCategory =
  | 'feat'
  | 'fix'
  | 'refactor'
  | 'docs'
  | 'test'
  | 'chore'
  | 'perf'
  | 'style'
  | 'build'
  | 'ci'
  | 'revert'
  | 'other';

export interface FileChange {
  path: string;
  additions: number;
  deletions: number;
  status: 'A' | 'M' | 'D' | 'R' | 'C' | 'T' | 'U' | 'other';
  isBinary: boolean;
}

export interface CommitRecord {
  hash: string;
  shortHash: string;
  parents: string[];
  isMerge: boolean;
  authorName: string;
  authorEmail: string;
  authorDateIso: string;
  authorTimestamp: number;
  subject: string;
  category: CommitCategory;
  files: FileChange[];
  additions: number;
  deletions: number;
}

export interface TagRecord {
  name: string;
  dateIso: string;
  timestamp: number;
  commitHash: string;
  subject: string;
}

export interface BranchInfo {
  name: string;
  isCurrent: boolean;
  lastCommitHash: string;
  lastCommitDateIso: string;
  lastCommitTimestamp: number;
}

export interface TimeRange {
  label: string;
  period: ReportPeriod | 'custom';
  timezone: string;
  /** Inclusive start date in YYYY-MM-DD (local to timezone), or null for all-time. */
  sinceDate: string | null;
  /** Inclusive end date in YYYY-MM-DD (local to timezone), or null for all-time. */
  untilDate: string | null;
  /** Inclusive UTC epoch ms start bound, or null. */
  sinceMs: number | null;
  /** Inclusive UTC epoch ms end bound, or null. */
  untilMs: number | null;
  /** Human-readable note documenting boundary semantics. */
  boundaryNote: string;
}

export interface PrivacyConfig {
  anonymizeContributors: boolean;
  excludeCommitMessages: boolean;
  excludePaths: string[];
  excludeContributors: string[];
  excludeBranches: string[];
}

export interface ContributorsConfig {
  /**
   * Either maps canonical name/email -> list of alias emails/names,
   * or maps alias email/name -> canonical string.
   */
  aliases: Record<string, string | string[]>;
}

export interface GitStoryConfig {
  period: ReportPeriod;
  timezone: string;
  format: ReportFormat;
  output: string;
  branch?: string;
  since?: string;
  until?: string;
  contributors: ContributorsConfig;
  privacy: PrivacyConfig;
  cache: boolean;
}

export interface AnalyzeOptions {
  repoPath: string;
  period?: ReportPeriod;
  since?: string;
  until?: string;
  timezone?: string;
  branch?: string;
  contributors?: Partial<ContributorsConfig>;
  privacy?: Partial<PrivacyConfig>;
  now?: Date;
  useCache?: boolean;
  onProgress?: (progress: AnalysisProgress) => void;
}

export interface AnalysisProgress {
  phase: 'detecting' | 'reading-log' | 'analyzing' | 'done';
  commitsProcessed: number;
  message: string;
}

export interface RepositoryInfo {
  name: string;
  rootPath: string;
  currentBranch: string | null;
  analyzedBranch: string;
  isShallow: boolean;
  isEmpty: boolean;
  headHash: string | null;
  totalBranches: number;
  branches: BranchInfo[];
  tagsCount: number;
  shallowWarning: string | null;
}

export interface DateBucket {
  date: string;
  commits: number;
  additions: number;
  deletions: number;
  contributors: number;
}

export interface WeekBucket {
  week: string;
  startDate: string;
  commits: number;
  additions: number;
  deletions: number;
}

export interface MonthBucket {
  month: string;
  commits: number;
  additions: number;
  deletions: number;
  contributors: number;
}

export interface HourBucket {
  hour: number;
  commits: number;
}

export interface WeekdayBucket {
  weekday: number;
  label: string;
  commits: number;
}

export interface CommitSummary {
  hash: string;
  shortHash: string;
  date: string;
  timestamp: number;
  authorId: string;
  authorName: string;
  subject: string;
  category: CommitCategory;
  isMerge: boolean;
  filesChanged: number;
  additions: number;
  deletions: number;
}

export interface StreakInfo {
  longestDays: number;
  longestStart: string | null;
  longestEnd: string | null;
  currentDays: number;
  currentStart: string | null;
  currentEnd: string | null;
}

export interface CommitAnalytics {
  totalInHistory: number;
  totalInPeriod: number;
  mergeCommits: number;
  activeDays: number;
  totalDaysInRange: number;
  averagePerActiveDay: number;
  averagePerCalendarDay: number;
  firstCommit: CommitSummary | null;
  latestCommit: CommitSummary | null;
  streak: StreakInfo;
  perDay: DateBucket[];
  perWeek: WeekBucket[];
  perMonth: MonthBucket[];
  byHour: HourBucket[];
  byWeekday: WeekdayBucket[];
  byCategory: Record<CommitCategory, number>;
  mostActiveDay: DateBucket | null;
  mostActiveWeek: WeekBucket | null;
  mostActiveMonth: MonthBucket | null;
  trendDeltaPercent: number | null;
  recentCommits: CommitSummary[];
}

export interface ContributorStats {
  id: string;
  name: string;
  email: string | null;
  commits: number;
  percentage: number;
  additions: number;
  deletions: number;
  filesChanged: number;
  activeDays: number;
  firstContributionDate: string;
  latestContributionDate: string;
  aliasesMerged: number;
  monthlyTimeline: Array<{ month: string; commits: number }>;
}

export interface ContributorAnalytics {
  totalUnique: number;
  topContributors: ContributorStats[];
  allContributors: ContributorStats[];
  anonymized: boolean;
}

export interface FileStat {
  path: string;
  commits: number;
  additions: number;
  deletions: number;
  created: number;
  modified: number;
  deleted: number;
  extension: string;
  directory: string;
}

export interface DirectoryStat {
  directory: string;
  commits: number;
  filesCount: number;
  additions: number;
  deletions: number;
}

export interface ExtensionStat {
  extension: string;
  filesCount: number;
  commits: number;
  percentage: number;
}

export interface FileAnalytics {
  totalFilesChanged: number;
  filesCreated: number;
  filesDeleted: number;
  filesModified: number;
  totalAdditions: number;
  totalDeletions: number;
  topFiles: FileStat[];
  topDirectories: DirectoryStat[];
  extensions: ExtensionStat[];
}

export type MilestoneType =
  | 'first-commit'
  | 'release-tag'
  | 'major-addition'
  | 'major-refactor'
  | 'dependency-change'
  | 'new-contributor'
  | 'structure-change';

export interface Milestone {
  id: string;
  type: MilestoneType;
  date: string;
  timestamp: number;
  title: string;
  description: string;
  commitHash?: string;
  tag?: string;
  meta?: Record<string, string | number>;
}

export interface YearOverYearComparison {
  currentLabel: string;
  previousLabel: string;
  currentCommits: number;
  previousCommits: number;
  commitsDeltaPercent: number | null;
  currentContributors: number;
  previousContributors: number;
  contributorsDeltaPercent: number | null;
  currentActiveDays: number;
  previousActiveDays: number;
  activeDaysDeltaPercent: number | null;
  currentAdditions: number;
  previousAdditions: number;
  currentDeletions: number;
  previousDeletions: number;
}

export interface WrappedSummary {
  periodLabel: string;
  totalCommits: number;
  totalContributors: number;
  activeDays: number;
  mostActiveMonth: MonthBucket | null;
  mostActiveDay: DateBucket | null;
  mostActiveContributor: ContributorStats | null;
  mostChangedFile: FileStat | null;
  mostActiveDirectory: DirectoryStat | null;
  longestStreak: StreakInfo;
  topCategory: { category: CommitCategory; count: number; percentage: number } | null;
  highlights: string[];
  milestones: Milestone[];
  yearOverYear: YearOverYearComparison | null;
  disclaimer: string;
}

export interface GrowthPoint {
  date: string;
  cumulativeCommits: number;
  cumulativeNetLines: number;
}

export interface GitStoryReport {
  schemaVersion: '1.0.0';
  generatedAt: string;
  repository: RepositoryInfo;
  timeRange: TimeRange;
  privacy: {
    anonymizeContributors: boolean;
    excludeCommitMessages: boolean;
    excludedPathsCount: number;
    excludedContributorsCount: number;
    excludedBranchesCount: number;
  };
  commits: CommitAnalytics;
  contributors: ContributorAnalytics;
  files: FileAnalytics;
  growth: GrowthPoint[];
  milestones: Milestone[];
  wrapped: WrappedSummary;
  warnings: string[];
}
