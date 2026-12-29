import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  formatGitHubOutputs,
  readActionInputs,
  runAction,
} from '@git-story/github-action';
import { createTempRepo } from './helpers/git-repo.js';

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.();
});

describe('github-action integration', () => {
  it('validates action inputs and rejects unsafe values', () => {
    const defaults = readActionInputs({});
    expect(defaults.period).toBe('last-month');
    expect(defaults.format).toBe('html');
    expect(defaults.output).toBe('git-story-report.html');
    expect(readActionInputs({ INPUT_FORMAT: 'svg' }).output).toBe('git-story-report.svg');
    expect(readActionInputs({ INPUT_FORMAT: 'json' }).output).toBe('git-story-report.json');

    const inputs = readActionInputs({
      INPUT_PERIOD: 'last-month',
      INPUT_FORMAT: 'html',
      INPUT_OUTPUT: 'report.html',
      INPUT_TIMEZONE: 'UTC',
      'INPUT_ANONYMIZE-CONTRIBUTORS': 'true',
      'INPUT_EXCLUDE-PATHS': 'secrets/**, .env*',
    });
    expect(inputs.period).toBe('last-month');
    expect(inputs.anonymizeContributors).toBe(true);
    expect(inputs.excludePaths).toEqual(['secrets/**', '.env*']);

    expect(() => readActionInputs({ INPUT_PERIOD: 'invalid-period' })).toThrow(
      /period: Expected one of/,
    );
    expect(() => readActionInputs({ INPUT_FORMAT: 'xml' })).toThrow(/format: Expected one of/);
    expect(() => readActionInputs({ INPUT_WRAPPED: 'sometimes' })).toThrow(
      /Invalid boolean input/,
    );
    expect(() =>
      readActionInputs({
        INPUT_PERIOD: 'last-month',
        INPUT_BRANCH: '--upload-pack=bad',
      }),
    ).toThrow(/must not start with/);

    expect(() =>
      readActionInputs({
        INPUT_PERIOD: 'last-month',
        INPUT_TIMEZONE: 'Invalid/TZ',
      }),
    ).toThrow(/Invalid timezone/);
  });

  it('formats GitHub Actions outputs cleanly', () => {
    const out = formatGitHubOutputs({
      totalCommits: 42,
      totalContributors: 5,
      activeDays: 18,
      reportPath: '/workspace/git-story-report.html',
    });
    expect(out).toContain('total-commits=42');
    expect(out).toContain('total-contributors=5');
    expect(out).toContain('active-days=18');
    expect(out).toContain('report-path=/workspace/git-story-report.html');
  });

  it('generates report, writes GITHUB_OUTPUT and privacy-safe GITHUB_STEP_SUMMARY', async () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    repo.commitFile({
      file: 'src/secret-feature.ts',
      content: 'export const x = 1;\n',
      message: 'feat: confidential internal message',
      authorName: 'Confidential Author',
      authorEmail: 'secret@corp.example',
      dateIso: new Date().toISOString(),
    });

    const ghOutput = path.join(repo.dir, 'gh_output.txt');
    const ghSummary = path.join(repo.dir, 'gh_summary.md');
    fs.writeFileSync(ghOutput, '');
    fs.writeFileSync(ghSummary, '');

    const result = await runAction({
      GITHUB_WORKSPACE: repo.dir,
      GITHUB_OUTPUT: ghOutput,
      GITHUB_STEP_SUMMARY: ghSummary,
      INPUT_PERIOD: '30d',
      INPUT_FORMAT: 'html',
      INPUT_OUTPUT: 'git-story-report.html',
      'INPUT_ANONYMIZE-CONTRIBUTORS': 'true',
    });

    expect(result.totalCommits).toBe(1);
    expect(result.totalContributors).toBe(1);
    expect(fs.existsSync(result.reportPath)).toBe(true);

    const outputTxt = fs.readFileSync(ghOutput, 'utf8');
    expect(outputTxt).toContain('total-commits=1');
    expect(outputTxt).toContain('total-contributors=1');

    // Step summary must NOT leak private author name, email, or commit messages
    const summaryMd = fs.readFileSync(ghSummary, 'utf8');
    expect(summaryMd).not.toContain('Confidential Author');
    expect(summaryMd).not.toContain('secret@corp.example');
    expect(summaryMd).not.toContain('confidential internal message');
  });
});
