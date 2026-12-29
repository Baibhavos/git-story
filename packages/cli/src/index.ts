#!/usr/bin/env node
import { Command } from 'commander';
import { runGenerateCommand, type GenerateCliOptions } from './commands/generate.js';
import { runInitCommand, type InitCliOptions } from './commands/init.js';
import { printError } from './output/terminal.js';

function addReportOptions(cmd: Command): Command {
  return cmd
    .option('-p, --period <period>', 'Timeframe: 7d, 30d, 90d, last-month, last-3-months, last-6-months, this-year, last-year, all')
    .option('--since <date>', 'Inclusive start date (YYYY-MM-DD)')
    .option('--until <date>', 'Inclusive end date (YYYY-MM-DD)')
    .option('-f, --format <format>', 'Output format: html, svg, json')
    .option('-o, --output <path>', 'Output file path')
    .option('-b, --branch <branch>', 'Branch or ref to analyze')
    .option('--timezone <tz>', 'IANA timezone (e.g. UTC, America/New_York)')
    .option('-c, --config <path>', 'Path to git-story config file')
    .option('-r, --repo <path>', 'Path to Git repository (defaults to current directory)')
    .option('--anonymize', 'Anonymize contributor names and omit emails')
    .option('--exclude-messages', 'Exclude commit messages from the report')
    .option('--exclude-path <pattern>', 'Exclude file path or glob (repeatable)', (val: string, prev: string[]) => [
      ...prev,
      val,
    ], [] as string[])
    .option('--cache', 'Enable local report caching keyed by HEAD commit')
    .option('-q, --quiet', 'Suppress progress output');
}

export function createProgram(): Command {
  const program = new Command();

  program
    .name('git-wrapped')
    .description('Transform local Git commit history into beautiful, interactive, shareable reports.')
    .version('0.1.0');

  // Default command: supports both `git-wrapped --period 30d` and `git-wrapped generate --period 30d`
  addReportOptions(
    program
      .command('generate', { isDefault: true })
      .description('Generate a Git Story analytics report for a repository'),
  ).action(async (opts: GenerateCliOptions) => {
    await runGenerateCommand(opts, 'standard');
  });

  addReportOptions(
    program.command('wrapped').description('Generate a shareable Developer Wrapped storytelling report'),
  ).action(async (opts: GenerateCliOptions) => {
    await runGenerateCommand(opts, 'wrapped');
  });

  program
    .command('init')
    .description('Initialize git-story configuration and optionally GitHub Actions automation')
    .option('--github-actions', 'Create a sample GitHub Actions workflow (.github/workflows/git-story.yml)')
    .option('--force', 'Overwrite existing configuration or workflow file')
    .option('-r, --repo <path>', 'Path to Git repository')
    .action(async (opts: InitCliOptions) => {
      await runInitCommand(opts);
    });

  return program;
}

const program = createProgram();
program.parseAsync(process.argv).catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  printError(message);
  process.exitCode = 1;
});
