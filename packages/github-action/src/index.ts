import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import {
  analyzeRepository,
  assertSafeGitRef,
  assertValidDateString,
  assertValidTimezone,
  execGit,
  loadConfig,
  REPORT_PERIODS,
  resolveSafeOutputPath,
  sanitizeLogMessage,
  type ReportFormat,
  type ReportPeriod,
} from '@baibhav.kumar/git-story-core';
import {
  renderHtmlReport,
  renderJsonReport,
  renderSvgReport,
  renderWrappedHtml,
  renderWrappedSvg,
} from '@baibhav.kumar/git-story-renderer';

function parseBool(value: string | undefined, fallback = false): boolean {
  if (!value || !value.trim()) return fallback;
  const v = value.trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes') return true;
  if (v === 'false' || v === '0' || v === 'no') return false;
  throw new Error(`Invalid boolean input "${value}". Expected "true" or "false".`);
}

export const actionInputsSchema = z.object({
  period: z.enum(REPORT_PERIODS as [string, ...string[]]).default('last-month'),
  since: z.string().optional(),
  until: z.string().optional(),
  branch: z.string().optional(),
  format: z.enum(['html', 'svg', 'json']).default('html'),
  output: z.string().min(1).default('git-story-report.html'),
  timezone: z.string().default('UTC'),
  anonymizeContributors: z.boolean().default(false),
  excludeCommitMessages: z.boolean().default(false),
  excludePaths: z.array(z.string()).default([]),
  wrapped: z.boolean().default(false),
  config: z.string().optional(),
  publishBranch: z.string().optional(),
});

export type ActionInputs = z.infer<typeof actionInputsSchema>;

export function readActionInputs(env: NodeJS.ProcessEnv = process.env): ActionInputs {
  const get = (name: string): string => {
    const key = `INPUT_${name.toUpperCase().replaceAll(' ', '_')}`;
    // GitHub Actions preserves hyphens in INPUT_<NAME> env vars.
    return (env[key] ?? env[key.replaceAll('-', '_')] ?? '').trim();
  };

  const rawPeriod = get('period') || 'last-month';
  const rawSince = get('since');
  const rawUntil = get('until');
  const rawBranch = get('branch');
  const rawFormat = (get('format') || 'html').toLowerCase();
  const rawOutput = get('output') || `git-story-report.${rawFormat}`;
  const rawTimezone = get('timezone') || 'UTC';
  const rawConfig = get('config');
  const rawPublishBranch = get('publish-branch');
  const rawExcludePaths = get('exclude-paths');

  if (rawSince) assertValidDateString(rawSince, 'since');
  if (rawUntil) assertValidDateString(rawUntil, 'until');
  if (rawBranch) assertSafeGitRef(rawBranch);
  if (rawPublishBranch) assertSafeGitRef(rawPublishBranch);
  assertValidTimezone(rawTimezone);

  const parsed = actionInputsSchema.safeParse({
    period: rawPeriod,
    since: rawSince || undefined,
    until: rawUntil || undefined,
    branch: rawBranch || undefined,
    format: rawFormat,
    output: rawOutput,
    timezone: rawTimezone,
    anonymizeContributors: parseBool(get('anonymize-contributors'), false),
    excludeCommitMessages: parseBool(get('exclude-commit-messages'), false),
    excludePaths: rawExcludePaths
      ? rawExcludePaths
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    wrapped: parseBool(get('wrapped'), false),
    config: rawConfig || undefined,
    publishBranch: rawPublishBranch || undefined,
  });

  if (!parsed.success) {
    const msg = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'input'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid GitHub Action inputs: ${msg}`);
  }

  return parsed.data;
}

export function formatGitHubOutputs(outputs: {
  totalCommits: number;
  totalContributors: number;
  activeDays: number;
  reportPath: string;
}): string {
  return [
    `total-commits=${outputs.totalCommits}`,
    `total-contributors=${outputs.totalContributors}`,
    `active-days=${outputs.activeDays}`,
    `report-path=${outputs.reportPath}`,
    '',
  ].join('\n');
}

function writeGitHubOutput(
  outputs: {
    totalCommits: number;
    totalContributors: number;
    activeDays: number;
    reportPath: string;
  },
  env: NodeJS.ProcessEnv,
): void {
  const outputFile = env.GITHUB_OUTPUT;
  if (!outputFile) return;
  fs.appendFileSync(outputFile, formatGitHubOutputs(outputs), 'utf8');
}

function writeStepSummary(
  summary: {
    periodLabel: string;
    totalCommits: number;
    totalContributors: number;
    activeDays: number;
    reportPath: string;
  },
  env: NodeJS.ProcessEnv,
): void {
  const summaryFile = env.GITHUB_STEP_SUMMARY;
  if (!summaryFile) return;
  // Intentionally omits commit messages, author names, and file paths so private repo details stay out of logs/summaries.
  const md = [
    '## Git Story Report Generated',
    '',
    '| Metric | Value |',
    '| --- | ---: |',
    `| Period | ${summary.periodLabel} |`,
    `| Total Commits | ${summary.totalCommits} |`,
    `| Unique Contributors | ${summary.totalContributors} |`,
    `| Active Days | ${summary.activeDays} |`,
    '',
    `Report saved to \`${path.basename(summary.reportPath)}\`.`,
    '',
  ].join('\n');
  fs.appendFileSync(summaryFile, md, 'utf8');
}

async function publishToDedicatedBranch(
  repoRoot: string,
  reportPath: string,
  targetBranch: string,
): Promise<void> {
  const safeBranch = assertSafeGitRef(targetBranch);
  const currentRes = await execGit(['symbolic-ref', '--short', 'HEAD'], {
    cwd: repoRoot,
    allowNonZero: true,
  });
  const currentBranch = currentRes.stdout.trim();
  if (currentBranch && currentBranch === safeBranch) {
    throw new Error(
      `Refusing to publish report onto the active source branch "${safeBranch}". Use a dedicated reports branch.`,
    );
  }

  const worktreeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-story-publish-'));
  try {
    const branchExists =
      (
        await execGit(['rev-parse', '--verify', '--quiet', `refs/heads/${safeBranch}`], {
          cwd: repoRoot,
          allowNonZero: true,
        })
      ).exitCode === 0;

    if (branchExists) {
      await execGit(['worktree', 'add', worktreeDir, safeBranch], { cwd: repoRoot });
    } else {
      await execGit(['worktree', 'add', '--detach', worktreeDir], { cwd: repoRoot });
      await execGit(['checkout', '--orphan', safeBranch], { cwd: worktreeDir });
      await execGit(['rm', '-rf', '--ignore-unmatch', '.'], { cwd: worktreeDir, allowNonZero: true });
    }

    const destName = path.basename(reportPath);
    fs.copyFileSync(reportPath, path.join(worktreeDir, destName));
    await execGit(['add', destName], { cwd: worktreeDir });
    const status = await execGit(['status', '--porcelain'], { cwd: worktreeDir });
    if (!status.stdout.trim()) {
      process.stdout.write('No report changes to publish.\n');
      return;
    }

    await execGit(
      [
        '-c',
        'user.name=git-story[bot]',
        '-c',
        'user.email=41898282+github-actions[bot]@users.noreply.github.com',
        'commit',
        '-m',
        `chore(report): update ${destName}`,
      ],
      { cwd: worktreeDir },
    );
    await execGit(['push', 'origin', safeBranch], { cwd: worktreeDir });
    process.stdout.write(`Published report to dedicated branch "${safeBranch}".\n`);
  } finally {
    await execGit(['worktree', 'remove', '--force', worktreeDir], {
      cwd: repoRoot,
      allowNonZero: true,
    }).catch(() => undefined);
    fs.rmSync(worktreeDir, { recursive: true, force: true });
  }
}

export async function runAction(env: NodeJS.ProcessEnv = process.env): Promise<{
  totalCommits: number;
  totalContributors: number;
  activeDays: number;
  reportPath: string;
}> {
  const inputs = readActionInputs(env);
  const workspace = env.GITHUB_WORKSPACE ? path.resolve(env.GITHUB_WORKSPACE) : process.cwd();
  const { config } = await loadConfig(workspace, inputs.config);

  const outputPath = resolveSafeOutputPath(inputs.output, workspace, false);

  const report = await analyzeRepository({
    repoPath: workspace,
    period: inputs.period as ReportPeriod,
    since: inputs.since,
    until: inputs.until,
    branch: inputs.branch ?? config.branch,
    timezone: inputs.timezone,
    contributors: config.contributors,
    privacy: {
      anonymizeContributors: inputs.anonymizeContributors || config.privacy.anonymizeContributors,
      excludeCommitMessages: inputs.excludeCommitMessages || config.privacy.excludeCommitMessages,
      excludePaths: [...config.privacy.excludePaths, ...inputs.excludePaths],
      excludeContributors: config.privacy.excludeContributors,
      excludeBranches: config.privacy.excludeBranches,
    },
  });

  const format = inputs.format as ReportFormat;
  let rendered: string;
  if (format === 'json') {
    rendered = renderJsonReport(report, true);
  } else if (format === 'svg') {
    rendered = inputs.wrapped ? renderWrappedSvg(report) : renderSvgReport(report);
  } else {
    rendered = inputs.wrapped ? renderWrappedHtml(report) : renderHtmlReport(report);
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, rendered, 'utf8');

  const outputs = {
    totalCommits: report.commits.totalInPeriod,
    totalContributors: report.contributors.totalUnique,
    activeDays: report.commits.activeDays,
    reportPath: outputPath,
  };

  writeGitHubOutput(outputs, env);
  writeStepSummary(
    {
      periodLabel: report.timeRange.label,
      totalCommits: outputs.totalCommits,
      totalContributors: outputs.totalContributors,
      activeDays: outputs.activeDays,
      reportPath: outputPath,
    },
    env,
  );

  // Privacy-safe log summary (does not print author names, emails, paths, or commit messages)
  process.stdout.write(
    `Generated Git Story report (${report.timeRange.label}): ${outputs.totalCommits} commits, ${outputs.totalContributors} contributors, ${outputs.activeDays} active days.\n`,
  );

  if (inputs.publishBranch) {
    await publishToDedicatedBranch(report.repository.rootPath, outputPath, inputs.publishBranch);
  }

  return outputs;
}

// Execute only when invoked directly as the GitHub Action entrypoint (not when imported in tests)
const isMain =
  process.argv[1] &&
  import.meta.url.endsWith(path.basename(process.argv[1]).replaceAll('\\', '/'));

if (isMain) {
  runAction().catch((err: unknown) => {
    const raw = err instanceof Error ? err.message : String(err);
    process.stderr.write(`::error::${sanitizeLogMessage(raw)}\n`);
    process.exitCode = 1;
  });
}
