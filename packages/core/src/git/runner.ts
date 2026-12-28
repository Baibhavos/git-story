import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

export interface GitCommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface GitExecOptions {
  cwd: string;
  allowNonZero?: boolean;
  env?: NodeJS.ProcessEnv;
}

function buildSafeGitEnv(extra?: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...process.env,
    // Disable interactive prompts and pagers so commands never hang locally or in CI.
    GIT_TERMINAL_PROMPT: '0',
    GIT_PAGER: 'cat',
    LC_ALL: 'C',
    ...extra,
  };
}

/**
 * Executes `git` directly via `spawn` with `shell: false` and explicit argument arrays.
 * Never constructs shell strings from user input.
 */
export async function execGit(args: readonly string[], options: GitExecOptions): Promise<GitCommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn('git', [...args], {
      cwd: options.cwd,
      shell: false,
      windowsHide: true,
      env: buildSafeGitEnv(options.env),
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    child.stdout.on('data', (chunk: Buffer) => stdoutChunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderrChunks.push(chunk));

    child.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') {
        reject(new Error('Git executable not found. Please install Git and ensure it is in your PATH.'));
      } else {
        reject(new Error(`Failed to execute git: ${err.message}`));
      }
    });

    child.on('close', (code) => {
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');
      const stderr = Buffer.concat(stderrChunks).toString('utf8');
      const exitCode = code ?? 1;
      if (exitCode !== 0 && !options.allowNonZero) {
        reject(new Error(`git ${args[0] ?? ''} failed (exit ${exitCode}): ${stderr.trim() || stdout.trim()}`));
        return;
      }
      resolve({ stdout, stderr, exitCode });
    });
  });
}

/**
 * Streams `git` stdout line-by-line without buffering the entire repository log in memory.
 */
export async function streamGitLines(
  args: readonly string[],
  options: GitExecOptions,
  onLine: (line: string) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('git', [...args], {
      cwd: options.cwd,
      shell: false,
      windowsHide: true,
      env: buildSafeGitEnv(options.env),
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const stderrChunks: Buffer[] = [];
    child.stderr.on('data', (chunk: Buffer) => stderrChunks.push(chunk));

    const rl = createInterface({
      input: child.stdout,
      crlfDelay: Infinity,
    });

    let streamError: Error | null = null;

    rl.on('line', (line) => {
      if (streamError) return;
      try {
        onLine(line);
      } catch (err) {
        streamError = err instanceof Error ? err : new Error(String(err));
        child.kill();
      }
    });

    child.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') {
        reject(new Error('Git executable not found. Please install Git and ensure it is in your PATH.'));
      } else {
        reject(new Error(`Failed to execute git: ${err.message}`));
      }
    });

    child.on('close', (code) => {
      rl.close();
      if (streamError) {
        reject(streamError);
        return;
      }
      const exitCode = code ?? 1;
      if (exitCode !== 0 && !options.allowNonZero) {
        const stderr = Buffer.concat(stderrChunks).toString('utf8').trim();
        reject(new Error(`git ${args[0] ?? ''} failed (exit ${exitCode}): ${stderr}`));
        return;
      }
      resolve();
    });
  });
}
