import type { GitStoryReport } from '@baibhav.kumar/git-story-core';

const supportsColor = (): boolean =>
  Boolean(process.stdout.isTTY) && !process.env.NO_COLOR && process.env.TERM !== 'dumb';

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  purple: '\x1b[38;5;141m',
  cyan: '\x1b[38;5;75m',
  green: '\x1b[38;5;78m',
  yellow: '\x1b[38;5;221m',
  red: '\x1b[38;5;203m',
};

function paint(code: string, text: string): string {
  return supportsColor() ? `${code}${text}${c.reset}` : text;
}

export function printBanner(subtitle = 'Local-first Git analytics'): void {
  const title = paint(`${c.bold}${c.purple}`, 'git-wrapped');
  const sub = paint(c.dim, `· ${subtitle}`);
  process.stdout.write(`\n${title} ${sub}\n`);
}

export function printInfo(msg: string): void {
  process.stdout.write(`${paint(c.cyan, 'ℹ')} ${msg}\n`);
}

export function printSuccess(msg: string): void {
  process.stdout.write(`${paint(c.green, '✔')} ${msg}\n`);
}

export function printWarn(msg: string): void {
  process.stderr.write(`${paint(c.yellow, '⚠')} ${msg}\n`);
}

export function printError(msg: string): void {
  process.stderr.write(`${paint(c.red, '✖')} ${msg}\n`);
}

export function printProgress(message: string): void {
  if (!process.stdout.isTTY) return;
  process.stdout.write(`\r\x1b[K${paint(c.dim, `  ${message}`)}`);
}

export function clearProgress(): void {
  if (!process.stdout.isTTY) return;
  process.stdout.write('\r\x1b[K');
}

export function printReportSummary(
  report: GitStoryReport,
  outputPath: string,
  elapsedMs: number,
  mode: 'standard' | 'wrapped',
): void {
  clearProgress();
  const lines = [
    '',
    `  ${paint(c.bold, report.repository.name)} ${paint(c.dim, `(${report.repository.analyzedBranch})`)}`,
    `  ${paint(c.dim, 'Mode:')}          ${mode === 'wrapped' ? `${report.repository.name} Wrapped` : 'Standard Report'}`,
    `  ${paint(c.dim, 'Period:')}        ${report.timeRange.label}`,
    `  ${paint(c.dim, 'Commits:')}       ${paint(c.bold, report.commits.totalInPeriod.toLocaleString())} ${paint(c.dim, `(${report.commits.totalInHistory.toLocaleString()} total in history)`)}`,
    `  ${paint(c.dim, 'Contributors:')}  ${report.contributors.totalUnique.toLocaleString()}${report.privacy.anonymizeContributors ? ' (anonymized)' : ''}`,
    `  ${paint(c.dim, 'Active Days:')}   ${report.commits.activeDays.toLocaleString()} ${paint(c.dim, `(longest streak: ${report.commits.streak.longestDays}d)`)}`,
    `  ${paint(c.dim, 'Files Changed:')} ${report.files.totalFilesChanged.toLocaleString()} ${paint(c.dim, `(+${report.files.filesCreated} new / -${report.files.filesDeleted} deleted)`)}`,
  ];

  if (report.wrapped.mostActiveContributor && mode === 'wrapped') {
    lines.push(
      `  ${paint(c.dim, 'Top Author:')}    ${report.wrapped.mostActiveContributor.name} (${report.wrapped.mostActiveContributor.commits} commits)`,
    );
  }
  if (report.wrapped.mostActiveMonth && mode === 'wrapped') {
    lines.push(
      `  ${paint(c.dim, 'Peak Month:')}    ${report.wrapped.mostActiveMonth.month} (${report.wrapped.mostActiveMonth.commits} commits)`,
    );
  }

  lines.push(
    `  ${paint(c.dim, 'Output:')}        ${paint(c.cyan, outputPath)}`,
    `  ${paint(c.dim, 'Duration:')}      ${elapsedMs}ms`,
    '',
  );

  process.stdout.write(lines.join('\n') + '\n');

  for (const warning of report.warnings) {
    printWarn(warning);
  }
}
