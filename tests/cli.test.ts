import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createTempRepo } from './helpers/git-repo.js';

const cliEntry = path.resolve(process.cwd(), 'packages/cli/dist/index.js');
const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.();
});

function runCli(
  args: string[],
  cwd: string,
): { status: number | null; stdout: string; stderr: string } {
  const res = spawnSync(process.execPath, [cliEntry, ...args], {
    cwd,
    shell: false,
    windowsHide: true,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

describe('git-wrapped CLI', () => {
  it('generates HTML, SVG, JSON, and repository-named Wrapped reports end-to-end', () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    repo.commitFile({
      file: 'src/main.ts',
      content: 'export const main = () => 1;\n',
      message: 'feat: bootstrap cli test',
      authorName: 'Dev One',
      authorEmail: 'dev1@example.com',
      dateIso: new Date().toISOString(),
    });

    const htmlRes = runCli(
      ['generate', '--period', '30d', '--format', 'html', '--output', 'out.html'],
      repo.dir,
    );
    expect(htmlRes.status).toBe(0);
    expect(fs.readFileSync(path.join(repo.dir, 'out.html'), 'utf8')).toContain('<!DOCTYPE html>');

    const svgRes = runCli(
      ['generate', '--period', 'all', '--format', 'svg', '--output', 'out.svg'],
      repo.dir,
    );
    expect(svgRes.status).toBe(0);
    expect(fs.readFileSync(path.join(repo.dir, 'out.svg'), 'utf8')).toContain('<svg ');

    const jsonRes = runCli(
      ['generate', '--period', 'all', '--format', 'json', '--output', 'out.json'],
      repo.dir,
    );
    expect(jsonRes.status).toBe(0);
    const parsed = JSON.parse(fs.readFileSync(path.join(repo.dir, 'out.json'), 'utf8')) as {
      commits: { totalInPeriod: number };
    };
    expect(parsed.commits.totalInPeriod).toBe(1);

    const defaultJsonRes = runCli(
      ['generate', '--period', 'all', '--format', 'json', '--quiet'],
      repo.dir,
    );
    expect(defaultJsonRes.status).toBe(0);
    const defaultJsonPath = path.join(repo.dir, 'git-story-report.json');
    expect(JSON.parse(fs.readFileSync(defaultJsonPath, 'utf8')).commits.totalInPeriod).toBe(1);

    const wrappedRes = runCli(['wrapped', '--period', 'all', '--output', 'wrapped.html'], repo.dir);
    expect(wrappedRes.status).toBe(0);
    expect(fs.readFileSync(path.join(repo.dir, 'wrapped.html'), 'utf8')).toContain(
      `${path.basename(repo.dir)} Wrapped ·`,
    );
    expect(wrappedRes.stdout).toContain(`${path.basename(repo.dir)} Wrapped`);
  });

  it('creates a pinned GitHub Actions workflow with init --github-actions', () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    const res = runCli(['init', '--github-actions'], repo.dir);
    expect(res.status).toBe(0);
    const workflow = fs.readFileSync(
      path.join(repo.dir, '.github', 'workflows', 'git-story.yml'),
      'utf8',
    );
    expect(workflow).toContain('fetch-depth: 0');
    expect(workflow).toContain('contents: read');
    expect(workflow).toContain('actions/upload-artifact@');
    expect(workflow).toContain('npx --yes @baibhav.kumar/git-wrapped@latest generate');
  });

  it('exits non-zero with a clear message on invalid period or branch flag injection', () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    const badPeriod = runCli(['generate', '--period', 'decade'], repo.dir);
    expect(badPeriod.status).toBe(1);
    expect(badPeriod.stderr).toContain('Invalid period');

    const badBranch = runCli(['generate', '--branch', '--exec=echo'], repo.dir);
    expect(badBranch.status).toBe(1);
    expect(badBranch.stderr).toContain('must not start with');
  });
});
