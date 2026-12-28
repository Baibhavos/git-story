import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface TempRepo {
  dir: string;
  git: (args: string[], env?: NodeJS.ProcessEnv) => string;
  commitFile: (options: {
    file: string;
    content: string;
    message: string;
    authorName?: string;
    authorEmail?: string;
    dateIso?: string;
  }) => string;
  commitFiles: (options: {
    files: Record<string, string>;
    message: string;
    authorName?: string;
    authorEmail?: string;
    dateIso?: string;
  }) => string;
  removeFileAndCommit: (options: {
    file: string;
    message: string;
    authorName?: string;
    authorEmail?: string;
    dateIso?: string;
  }) => string;
  tag: (name: string, message?: string, dateIso?: string) => void;
  cleanup: () => void;
}

export function createTempRepo(options?: { initialBranch?: string; skipInitCommit?: boolean }): TempRepo {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-story-test-'));
  const branch = options?.initialBranch ?? 'main';

  const git = (args: string[], extraEnv?: NodeJS.ProcessEnv): string => {
    const res = spawnSync('git', args, {
      cwd: dir,
      shell: false,
      windowsHide: true,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test Author',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test Author',
        GIT_COMMITTER_EMAIL: 'test@example.com',
        GIT_TERMINAL_PROMPT: '0',
        ...extraEnv,
      },
    });
    if (res.status !== 0) {
      throw new Error(`git ${args.join(' ')} failed: ${res.stderr || res.stdout}`);
    }
    return res.stdout.trim();
  };

  git(['init', '-b', branch]);
  git(['config', 'user.name', 'Test Author']);
  git(['config', 'user.email', 'test@example.com']);

  const commitFiles: TempRepo['commitFiles'] = (opts) => {
    for (const [rel, content] of Object.entries(opts.files)) {
      const full = path.join(dir, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
      git(['add', rel]);
    }
    const env: NodeJS.ProcessEnv = {};
    if (opts.authorName) {
      env.GIT_AUTHOR_NAME = opts.authorName;
      env.GIT_COMMITTER_NAME = opts.authorName;
    }
    if (opts.authorEmail) {
      env.GIT_AUTHOR_EMAIL = opts.authorEmail;
      env.GIT_COMMITTER_EMAIL = opts.authorEmail;
    }
    if (opts.dateIso) {
      env.GIT_AUTHOR_DATE = opts.dateIso;
      env.GIT_COMMITTER_DATE = opts.dateIso;
    }
    git(['commit', '--no-gpg-sign', '-m', opts.message], env);
    return git(['rev-parse', 'HEAD']);
  };

  const commitFile: TempRepo['commitFile'] = (opts) =>
    commitFiles({
      files: { [opts.file]: opts.content },
      message: opts.message,
      authorName: opts.authorName,
      authorEmail: opts.authorEmail,
      dateIso: opts.dateIso,
    });

  const removeFileAndCommit: TempRepo['removeFileAndCommit'] = (opts) => {
    git(['rm', opts.file]);
    const env: NodeJS.ProcessEnv = {};
    if (opts.authorName) {
      env.GIT_AUTHOR_NAME = opts.authorName;
      env.GIT_COMMITTER_NAME = opts.authorName;
    }
    if (opts.authorEmail) {
      env.GIT_AUTHOR_EMAIL = opts.authorEmail;
      env.GIT_COMMITTER_EMAIL = opts.authorEmail;
    }
    if (opts.dateIso) {
      env.GIT_AUTHOR_DATE = opts.dateIso;
      env.GIT_COMMITTER_DATE = opts.dateIso;
    }
    git(['commit', '--no-gpg-sign', '-m', opts.message], env);
    return git(['rev-parse', 'HEAD']);
  };

  const tag: TempRepo['tag'] = (name, message, dateIso) => {
    const env: NodeJS.ProcessEnv = {};
    if (dateIso) {
      env.GIT_COMMITTER_DATE = dateIso;
      env.GIT_AUTHOR_DATE = dateIso;
    }
    if (message) {
      git(['tag', '-a', name, '-m', message], env);
    } else {
      git(['tag', name], env);
    }
  };

  const cleanup = (): void => {
    fs.rmSync(dir, { recursive: true, force: true });
  };

  return { dir, git, commitFile, commitFiles, removeFileAndCommit, tag, cleanup };
}

export function createShallowClone(sourceDir: string, depth = 1): { dir: string; cleanup: () => void } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-story-shallow-'));
  const fileUrl = `file://${sourceDir.replaceAll('\\', '/')}`;
  const res = spawnSync('git', ['clone', '--depth', String(depth), fileUrl, dir], {
    shell: false,
    windowsHide: true,
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    throw new Error(`git clone --depth failed: ${res.stderr}`);
  }
  return {
    dir,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}
