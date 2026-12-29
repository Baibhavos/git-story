import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import {
  DEFAULT_CONFIG,
  detectRepository,
  REPORT_PERIODS,
  validateConfig,
  type ReportFormat,
  type ReportPeriod,
} from '@baibhav.kumar/git-story-core';
import { printBanner, printInfo, printSuccess, printWarn } from '../output/terminal.js';

export interface InitCliOptions {
  githubActions?: boolean;
  force?: boolean;
  repo?: string;
}

export const SAMPLE_GITHUB_WORKFLOW = `name: Git Story

on:
  schedule:
    # Runs at 00:00 UTC on the 1st of every month
    - cron: "0 0 1 * *"
  workflow_dispatch:
    inputs:
      period:
        description: "Reporting timeframe (e.g. last-month, 30d, this-year)"
        required: false
        default: "last-month"
      format:
        description: "Report format (html, svg, json)"
        required: false
        default: "html"

permissions:
  contents: read

jobs:
  generate:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          fetch-depth: 0

      - name: Setup Node.js
        uses: actions/setup-node@39370e3970a6d050c480ffad4ff0ed4d3fdee5af # v4.1.0
        with:
          node-version: "22"

      - name: Generate Git Story report
        run: |
          npx --yes @baibhav.kumar/git-wrapped@latest generate \\
            --period "\${{ inputs.period || 'last-month' }}" \\
            --format "\${{ inputs.format || 'html' }}" \\
            --output git-story-report.\${{ inputs.format || 'html' }}

      - name: Upload Git Story report
        uses: actions/upload-artifact@b4b15b8c7c6ac21ea08fcf658a2d2ee2cde75cf8 # v4.4.3
        with:
          name: git-story-report
          path: git-story-report.*
          retention-days: 90
`;

function writeWorkflowFile(repoRoot: string, force: boolean): string {
  const workflowDir = path.join(repoRoot, '.github', 'workflows');
  const workflowPath = path.join(workflowDir, 'git-story.yml');
  if (fs.existsSync(workflowPath) && !force) {
    printWarn(`Workflow already exists at ${workflowPath} (pass --force to overwrite).`);
    return workflowPath;
  }
  fs.mkdirSync(workflowDir, { recursive: true });
  fs.writeFileSync(workflowPath, SAMPLE_GITHUB_WORKFLOW, 'utf8');
  printSuccess(`Created GitHub Actions workflow: ${workflowPath}`);
  return workflowPath;
}

export async function runInitCommand(opts: InitCliOptions): Promise<void> {
  const targetDir = path.resolve(opts.repo ?? process.cwd());
  printBanner('Project setup');

  let repoRoot = targetDir;
  let defaultBranch = 'main';
  try {
    const detected = await detectRepository(targetDir);
    repoRoot = detected.info.rootPath;
    defaultBranch = detected.info.currentBranch ?? 'main';
    printInfo(`Detected Git repository: ${detected.info.name} (branch: ${defaultBranch})`);
  } catch {
    printWarn(`No Git repository detected at ${targetDir}. Creating files in current directory.`);
  }

  if (opts.githubActions) {
    writeWorkflowFile(repoRoot, Boolean(opts.force));
    return;
  }

  const configPath = path.join(repoRoot, 'git-story.config.json');
  if (fs.existsSync(configPath) && !opts.force) {
    printWarn(`Config file already exists at ${configPath} (pass --force to overwrite).`);
    return;
  }

  const isInteractive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  let format: ReportFormat = DEFAULT_CONFIG.format;
  let period: ReportPeriod = 'last-month';
  let timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let anonymize = false;
  let aliases: Record<string, string[]> = {};
  let setupActions = false;

  if (isInteractive) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const formatAns = (await rl.question(`Default format [html/svg/json] (${format}): `)).trim().toLowerCase();
      if (formatAns === 'html' || formatAns === 'svg' || formatAns === 'json') {
        format = formatAns;
      }

      const periodAns = (
        await rl.question(`Default period [${REPORT_PERIODS.join('/')}] (${period}): `)
      ).trim();
      if ((REPORT_PERIODS as readonly string[]).includes(periodAns)) {
        period = periodAns as ReportPeriod;
      }

      const tzAns = (await rl.question(`Timezone (${timezone}): `)).trim();
      if (tzAns) timezone = tzAns;

      const anonAns = (await rl.question('Anonymize contributor names in reports? [y/N]: ')).trim().toLowerCase();
      anonymize = anonAns === 'y' || anonAns === 'yes';

      const aliasAns = (
        await rl.question('Optional contributor alias (e.g. "Alice: alice@work.com, alice@home.com", blank to skip): ')
      ).trim();
      if (aliasAns.includes(':')) {
        const [canonical, rest] = aliasAns.split(':', 2);
        const list = (rest ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (canonical?.trim() && list.length > 0) {
          aliases = { [canonical.trim()]: list };
        }
      }

      const actionsAns = (await rl.question('Create a GitHub Actions workflow (.github/workflows/git-story.yml)? [Y/n]: '))
        .trim()
        .toLowerCase();
      setupActions = actionsAns !== 'n' && actionsAns !== 'no';
    } finally {
      rl.close();
    }
  } else {
    printInfo('Non-interactive shell detected; writing sensible default configuration.');
  }

  const config = validateConfig({
    period,
    timezone,
    format,
    output: `./git-story-report.${format}`,
    branch: defaultBranch,
    contributors: { aliases },
    privacy: {
      anonymizeContributors: anonymize,
      excludeCommitMessages: false,
      excludePaths: [],
      excludeContributors: [],
      excludeBranches: [],
    },
    cache: false,
  });

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
  printSuccess(`Created configuration: ${configPath}`);

  if (setupActions) {
    writeWorkflowFile(repoRoot, Boolean(opts.force));
  }

  printInfo(
    'Run "git-wrapped" to generate your first report, or "git-wrapped wrapped" for a repository Wrapped report.',
  );
}
