import { afterEach, describe, expect, it } from 'vitest';
import {
  analyzeRepository,
  assertSafeGitRef,
  assertValidDateString,
  assertValidTimezone,
  categorizeCommitMessage,
  computeStreaks,
  loadConfig,
  matchesPathPattern,
  resolveSafeOutputPath,
  resolveTimeRange,
  sanitizeLogMessage,
  validateConfig,
} from '@baibhav.kumar/git-story-core';
import fs from 'node:fs';
import path from 'node:path';
import { createShallowClone, createTempRepo, type TempRepo } from './helpers/git-repo.js';

const cleanupFns: Array<() => void> = [];

afterEach(() => {
  while (cleanupFns.length > 0) {
    cleanupFns.pop()?.();
  }
});

function makeRepo(opts?: Parameters<typeof createTempRepo>[0]): TempRepo {
  const repo = createTempRepo(opts);
  cleanupFns.push(repo.cleanup);
  return repo;
}

describe('timeframe and timezone boundaries', () => {
  it('computes calendar boundaries for last-month and this-year', () => {
    const now = new Date('2026-03-15T12:00:00Z');
    const lastMonth = resolveTimeRange({ period: 'last-month', timezone: 'UTC', now });
    expect(lastMonth.sinceDate).toBe('2026-02-01');
    expect(lastMonth.untilDate).toBe('2026-02-28');

    const thisYear = resolveTimeRange({ period: 'this-year', timezone: 'UTC', now });
    expect(thisYear.sinceDate).toBe('2026-01-01');
    expect(thisYear.untilDate).toBe('2026-03-15');

    const lastYear = resolveTimeRange({ period: 'last-year', timezone: 'UTC', now });
    expect(lastYear.sinceDate).toBe('2025-01-01');
    expect(lastYear.untilDate).toBe('2025-12-31');
  });

  it('respects rolling periods as inclusive calendar ranges', () => {
    const now = new Date('2026-06-10T10:00:00Z');
    const r7 = resolveTimeRange({ period: '7d', timezone: 'UTC', now });
    expect(r7.sinceDate).toBe('2026-06-04');
    expect(r7.untilDate).toBe('2026-06-10');
  });

  it('handles non-UTC timezone day boundaries accurately', () => {
    // 2026-03-01 02:30 UTC is still 2026-02-28 21:30 in America/New_York (EST, UTC-5)
    const rangeNy = resolveTimeRange({
      since: '2026-02-28',
      until: '2026-02-28',
      timezone: 'America/New_York',
    });
    const tsUtc = Date.parse('2026-03-01T02:30:00Z');
    expect(tsUtc).toBeGreaterThanOrEqual(rangeNy.sinceMs!);
    expect(tsUtc).toBeLessThanOrEqual(rangeNy.untilMs!);

    const rangeUtc = resolveTimeRange({
      since: '2026-02-28',
      until: '2026-02-28',
      timezone: 'UTC',
    });
    expect(tsUtc).toBeGreaterThan(rangeUtc.untilMs!);
  });

  it('rejects reversed or invalid custom date ranges', () => {
    expect(() =>
      resolveTimeRange({ since: '2026-05-10', until: '2026-05-01', timezone: 'UTC' }),
    ).toThrow(/must be on or before/);
    expect(() => assertValidDateString('2026-02-30', 'since')).toThrow(/not a valid calendar date/);
    expect(() => assertValidTimezone('Not/A_Zone')).toThrow(/Invalid timezone/);
  });
});

describe('commit parsing, contributors, aliases, and privacy', () => {
  it('parses commits, merges email aliases, tracks file lifecycle, and detects milestones', async () => {
    const repo = makeRepo();
    repo.commitFile({
      file: 'src/index.ts',
      content: 'export const v = 1;\n',
      message: 'feat: initial commit',
      authorName: 'Alice Work',
      authorEmail: 'alice@work.com',
      dateIso: '2026-01-05T10:00:00Z',
    });
    repo.commitFile({
      file: 'src/index.ts',
      content: 'export const v = 2;\n',
      message: 'fix(core): bump version',
      authorName: 'Alice Personal',
      authorEmail: 'alice@personal.dev',
      dateIso: '2026-01-06T12:00:00Z',
    });
    repo.commitFile({
      file: 'docs/readme.md',
      content: '# Docs\n',
      message: 'docs: add readme',
      authorName: 'Bob',
      authorEmail: 'bob@example.com',
      dateIso: '2026-01-07T15:00:00Z',
    });
    repo.commitFile({
      file: 'secrets/api.key',
      content: 'TOP_SECRET\n',
      message: 'chore: temp secret',
      authorName: 'Bob',
      authorEmail: 'bob@example.com',
      dateIso: '2026-01-08T09:00:00Z',
    });
    repo.removeFileAndCommit({
      file: 'docs/readme.md',
      message: 'chore: remove unused doc',
      authorName: 'Alice Work',
      authorEmail: 'alice@work.com',
      dateIso: '2026-01-09T11:00:00Z',
    });
    repo.tag('v1.0.0', 'First stable release', '2026-01-09T12:00:00Z');

    const report = await analyzeRepository({
      repoPath: repo.dir,
      period: 'all',
      timezone: 'UTC',
      contributors: {
        aliases: {
          Alice: ['alice@work.com', 'alice@personal.dev'],
        },
      },
      privacy: {
        excludePaths: ['secrets/**'],
      },
    });

    expect(report.commits.totalInPeriod).toBe(5);
    expect(report.contributors.totalUnique).toBe(2);
    expect(report.contributors.allContributors[0]?.name).toBe('Alice');
    expect(report.contributors.allContributors[0]?.commits).toBe(3);
    expect(report.contributors.allContributors[0]?.aliasesMerged).toBe(1);
    expect(report.commits.streak.longestDays).toBe(5);
    expect(report.files.filesCreated).toBeGreaterThanOrEqual(2);
    expect(report.files.filesDeleted).toBe(1);
    expect(report.files.topFiles.some((f) => f.path.includes('secrets'))).toBe(false);
    expect(report.commits.byCategory.feat).toBe(1);
    expect(report.commits.byCategory.fix).toBe(1);
    expect(report.commits.byCategory.docs).toBe(1);
    expect(report.milestones.some((m) => m.type === 'first-commit')).toBe(true);
    expect(report.milestones.some((m) => m.type === 'release-tag' && m.tag === 'v1.0.0')).toBe(true);
    expect(report.milestones.some((m) => m.type === 'new-contributor')).toBe(true);
    expect(report.repository.tagsCount).toBe(1);
    expect(report.repository.totalBranches).toBe(1);
  });

  it('anonymizes contributors and hides commit messages when privacy options are enabled', async () => {
    const repo = makeRepo();
    repo.commitFile({
      file: 'app.ts',
      content: 'console.log(1)\n',
      message: 'feat: private launch detail',
      authorName: 'Jane Secret',
      authorEmail: 'jane@private.corp',
      dateIso: '2026-02-01T10:00:00Z',
    });

    const report = await analyzeRepository({
      repoPath: repo.dir,
      period: 'all',
      privacy: {
        anonymizeContributors: true,
        excludeCommitMessages: true,
      },
    });

    expect(report.contributors.allContributors[0]?.name).toBe('Contributor 1');
    expect(report.contributors.allContributors[0]?.email).toBeNull();
    expect(report.commits.recentCommits[0]?.subject).not.toContain('private launch');
  });

  it('filters by branch and tracks merge commits accurately', async () => {
    const repo = makeRepo({ initialBranch: 'main' });
    repo.commitFile({
      file: 'a.txt',
      content: '1',
      message: 'feat: base',
      dateIso: '2026-03-01T10:00:00Z',
    });
    repo.git(['checkout', '-b', 'feature/x']);
    repo.commitFile({
      file: 'b.txt',
      content: '2',
      message: 'feat: feature work',
      dateIso: '2026-03-02T10:00:00Z',
    });
    repo.git(['checkout', 'main']);
    repo.commitFile({
      file: 'c.txt',
      content: '3',
      message: 'fix: main hotfix',
      dateIso: '2026-03-03T10:00:00Z',
    });
    repo.git(['merge', '--no-ff', 'feature/x', '-m', 'chore: merge feature/x'], {
      GIT_AUTHOR_DATE: '2026-03-04T10:00:00Z',
      GIT_COMMITTER_DATE: '2026-03-04T10:00:00Z',
    });

    const mainReport = await analyzeRepository({ repoPath: repo.dir, branch: 'main', period: 'all' });
    expect(mainReport.commits.totalInPeriod).toBe(4);
    expect(mainReport.commits.mergeCommits).toBe(1);

    const featReport = await analyzeRepository({
      repoPath: repo.dir,
      branch: 'feature/x',
      period: 'all',
    });
    expect(featReport.commits.totalInPeriod).toBe(2);
    expect(featReport.commits.mergeCommits).toBe(0);
  });

  it('handles empty repositories gracefully without throwing', async () => {
    const repo = makeRepo();
    const report = await analyzeRepository({ repoPath: repo.dir, period: 'all' });
    expect(report.repository.isEmpty).toBe(true);
    expect(report.commits.totalInPeriod).toBe(0);
    expect(report.contributors.totalUnique).toBe(0);
    expect(report.warnings.length).toBeGreaterThan(0);
  });

  it('detects shallow clones and emits an honest limitation warning', async () => {
    const repo = makeRepo();
    repo.commitFile({
      file: 'a.ts',
      content: '1',
      message: 'feat: first',
      dateIso: '2025-01-01T10:00:00Z',
    });
    repo.commitFile({
      file: 'a.ts',
      content: '2',
      message: 'feat: second',
      dateIso: '2026-01-01T10:00:00Z',
    });

    const shallow = createShallowClone(repo.dir, 1);
    cleanupFns.push(shallow.cleanup);

    const report = await analyzeRepository({ repoPath: shallow.dir, period: 'all' });
    expect(report.repository.isShallow).toBe(true);
    expect(report.repository.shallowWarning).toContain('Shallow clone detected');
    expect(report.commits.totalInHistory).toBe(1);
  });

  it('computes year-over-year comparison when prior year history exists', async () => {
    const repo = makeRepo();
    repo.commitFile({
      file: 'app.ts',
      content: 'v1',
      message: 'feat: 2025 start',
      dateIso: '2025-02-10T10:00:00Z',
    });
    repo.commitFile({
      file: 'app.ts',
      content: 'v2',
      message: 'feat: 2026 start',
      dateIso: '2026-02-10T10:00:00Z',
    });
    repo.commitFile({
      file: 'app.ts',
      content: 'v3',
      message: 'fix: 2026 update',
      dateIso: '2026-02-12T10:00:00Z',
    });

    const report = await analyzeRepository({
      repoPath: repo.dir,
      period: 'this-year',
      timezone: 'UTC',
      now: new Date('2026-03-01T00:00:00Z'),
    });

    expect(report.wrapped.yearOverYear).not.toBeNull();
    expect(report.wrapped.yearOverYear?.previousCommits).toBe(1);
    expect(report.wrapped.yearOverYear?.currentCommits).toBe(2);
    expect(report.wrapped.yearOverYear?.commitsDeltaPercent).toBe(100);
  });

  it('supports local report caching keyed by HEAD hash', async () => {
    const repo = makeRepo();
    repo.commitFile({
      file: 'index.ts',
      content: 'a',
      message: 'feat: init',
      dateIso: '2026-01-01T10:00:00Z',
    });

    const first = await analyzeRepository({
      repoPath: repo.dir,
      period: 'all',
      useCache: true,
    });
    const second = await analyzeRepository({
      repoPath: repo.dir,
      period: 'all',
      useCache: true,
    });
    expect(second.commits.totalInPeriod).toBe(first.commits.totalInPeriod);
    expect(fs.existsSync(path.join(repo.dir, '.git-story-cache'))).toBe(true);
  });
});

describe('config validation and security hardening', () => {
  it('validates and loads git-story.config.json cleanly', async () => {
    const repo = makeRepo();
    fs.writeFileSync(
      path.join(repo.dir, 'git-story.config.json'),
      JSON.stringify({
        period: 'last-month',
        timezone: 'UTC',
        format: 'html',
        output: './custom.html',
        privacy: { anonymizeContributors: true },
      }),
    );

    const loaded = await loadConfig(repo.dir);
    expect(loaded.configPath).not.toBeNull();
    expect(loaded.config.period).toBe('last-month');
    expect(loaded.config.privacy.anonymizeContributors).toBe(true);
    expect(() => validateConfig({ period: 'invalid-period' })).toThrow(/Invalid git-story configuration/);
  });

  it('applies native config defaults and validates nested values and keys', () => {
    const config = validateConfig({
      contributors: {
        aliases: {
          Alice: ['alice@work.example', 'alice@home.example'],
          Bob: 'bob@example.com',
        },
      },
      privacy: { excludePaths: ['secrets/**'] },
    });

    expect(config.period).toBe('30d');
    expect(config.format).toBe('html');
    expect(config.contributors.aliases.Alice).toEqual(['alice@work.example', 'alice@home.example']);
    expect(config.privacy.excludePaths).toEqual(['secrets/**']);
    expect(() => validateConfig({ unknownOption: true })).toThrow(/unknownOption: Unrecognized key/);
    expect(() =>
      validateConfig({ privacy: { anonymizeContributors: 'false' } }),
    ).toThrow(/privacy\.anonymizeContributors: Expected a boolean/);
    expect(() =>
      validateConfig({ contributors: { aliases: { Alice: [''] } } }),
    ).toThrow(/contributors\.aliases\.Alice\.0: Must not be empty/);
    expect(() => validateConfig({ since: '2026-02-30' })).toThrow(/Invalid since date/);
  });

  it('rejects flag-injection git refs and directory traversal output paths', () => {
    expect(() => assertSafeGitRef('--exec=whoami')).toThrow(/must not start with/);
    expect(() => assertSafeGitRef('-n')).toThrow(/must not start with/);
    expect(() => assertSafeGitRef('main..dev')).toThrow(/disallowed characters/);
    expect(() => resolveSafeOutputPath('../outside.html', '/repo/root', false)).toThrow(/escapes/);
  });

  it('matches excluded path globs and redacts secrets from logs', () => {
    expect(matchesPathPattern('secrets/prod.env', 'secrets/**')).toBe(true);
    expect(matchesPathPattern('src/app.ts', 'secrets/**')).toBe(false);
    expect(matchesPathPattern('.env.local', '.env.*')).toBe(true);
    const redacted = sanitizeLogMessage('failed pushing to https://user:secret@github.com/org/repo');
    expect(redacted).not.toContain('secret');
    expect(redacted).toContain('[REDACTED]');
  });

  it('categorizes conventional commits and computes streaks correctly', () => {
    expect(categorizeCommitMessage('feat(ui): add dark theme')).toBe('feat');
    expect(categorizeCommitMessage('fix!: handle null date')).toBe('fix');
    expect(categorizeCommitMessage('random message')).toBe('other');
    const streak = computeStreaks(['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-10']);
    expect(streak.longestDays).toBe(3);
    expect(streak.longestStart).toBe('2026-01-01');
    expect(streak.longestEnd).toBe('2026-01-03');
  });
});
