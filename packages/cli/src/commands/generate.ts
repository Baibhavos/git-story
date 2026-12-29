import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeRepository,
  loadConfig,
  REPORT_PERIODS,
  resolveSafeOutputPath,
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
import { printBanner, printProgress, printReportSummary } from '../output/terminal.js';

export interface GenerateCliOptions {
  period?: string;
  since?: string;
  until?: string;
  format?: string;
  output?: string;
  branch?: string;
  timezone?: string;
  config?: string;
  repo?: string;
  anonymize?: boolean;
  excludeMessages?: boolean;
  excludePath?: string[];
  cache?: boolean;
  quiet?: boolean;
}

function assertValidPeriod(value: string): ReportPeriod {
  if ((REPORT_PERIODS as readonly string[]).includes(value)) {
    return value as ReportPeriod;
  }
  throw new Error(
    `Invalid period "${value}". Supported values: ${REPORT_PERIODS.join(', ')}.`,
  );
}

function assertValidFormat(value: string): ReportFormat {
  const lower = value.toLowerCase();
  if (lower === 'html' || lower === 'svg' || lower === 'json') {
    return lower;
  }
  throw new Error(`Invalid format "${value}". Supported values: html, svg, json.`);
}

export function defaultOutputFile(format: ReportFormat, mode: 'standard' | 'wrapped'): string {
  const prefix = mode === 'wrapped' ? 'git-story-wrapped' : 'git-story-report';
  return `./${prefix}.${format}`;
}

export async function runGenerateCommand(
  opts: GenerateCliOptions,
  mode: 'standard' | 'wrapped',
): Promise<{ outputPath: string; totalCommits: number; totalContributors: number }> {
  const started = Date.now();
  const repoPath = path.resolve(opts.repo ?? process.cwd());
  const { config } = await loadConfig(repoPath, opts.config);

  const period: ReportPeriod = opts.period
    ? assertValidPeriod(opts.period)
    : mode === 'wrapped' && !opts.since && !opts.until && config.period === '30d'
      ? 'this-year'
      : config.period;

  const format: ReportFormat = opts.format ? assertValidFormat(opts.format) : config.format;
  const rawOutput = opts.output ?? (mode === 'wrapped' ? defaultOutputFile(format, mode) : config.output);
  const outputPath = resolveSafeOutputPath(
    // Align extension if user passed default config output with a different CLI --format
    !opts.output && opts.format && rawOutput === config.output
      ? defaultOutputFile(format, mode)
      : rawOutput,
    process.cwd(),
  );

  const since = opts.since ?? (opts.period ? undefined : config.since);
  const until = opts.until ?? (opts.period ? undefined : config.until);
  const branch = opts.branch ?? config.branch;
  const timezone = opts.timezone ?? config.timezone;

  const excludePaths = [
    ...config.privacy.excludePaths,
    ...(opts.excludePath ?? []),
  ];

  if (!opts.quiet) {
    printBanner(mode === 'wrapped' ? 'Developer Wrapped' : 'Local-first Git analytics');
  }

  const report = await analyzeRepository({
    repoPath,
    period,
    since,
    until,
    branch,
    timezone,
    contributors: config.contributors,
    privacy: {
      anonymizeContributors: opts.anonymize ?? config.privacy.anonymizeContributors,
      excludeCommitMessages: opts.excludeMessages ?? config.privacy.excludeCommitMessages,
      excludePaths,
      excludeContributors: config.privacy.excludeContributors,
      excludeBranches: config.privacy.excludeBranches,
    },
    useCache: opts.cache ?? config.cache,
    onProgress: opts.quiet
      ? undefined
      : (p) => {
          printProgress(p.message);
        },
  });

  let content: string;
  if (format === 'json') {
    content = renderJsonReport(report, true);
  } else if (format === 'svg') {
    content = mode === 'wrapped' ? renderWrappedSvg(report) : renderSvgReport(report);
  } else {
    content = mode === 'wrapped' ? renderWrappedHtml(report) : renderHtmlReport(report);
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, content, 'utf8');

  if (!opts.quiet) {
    printReportSummary(report, outputPath, Date.now() - started, mode);
  }

  return {
    outputPath,
    totalCommits: report.commits.totalInPeriod,
    totalContributors: report.contributors.totalUnique,
  };
}
