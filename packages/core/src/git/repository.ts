import path from 'node:path';
import type { BranchInfo, RepositoryInfo, TagRecord } from '../types.js';
import { assertSafeGitRef } from '../security.js';
import { execGit } from './runner.js';

export interface DetectedRepository {
  info: RepositoryInfo;
  tags: TagRecord[];
  warnings: string[];
}

export async function detectRepository(
  repoPath: string,
  options?: {
    branch?: string;
    excludeBranches?: string[];
  },
): Promise<DetectedRepository> {
  const resolvedInput = path.resolve(repoPath);
  const warnings: string[] = [];

  const rootRes = await execGit(['rev-parse', '--show-toplevel'], {
    cwd: resolvedInput,
    allowNonZero: true,
  });
  if (rootRes.exitCode !== 0) {
    throw new Error(`Not a Git repository: ${resolvedInput}`);
  }
  const rootPath = path.resolve(rootRes.stdout.trim());
  const name = path.basename(rootPath) || 'repository';

  const shallowRes = await execGit(['rev-parse', '--is-shallow-repository'], {
    cwd: rootPath,
    allowNonZero: true,
  });
  const isShallow = shallowRes.stdout.trim() === 'true';

  const headRes = await execGit(['rev-parse', '--verify', 'HEAD'], {
    cwd: rootPath,
    allowNonZero: true,
  });
  const isEmpty = headRes.exitCode !== 0;
  const headHash = isEmpty ? null : headRes.stdout.trim();

  const currentBranchRes = await execGit(['symbolic-ref', '--short', 'HEAD'], {
    cwd: rootPath,
    allowNonZero: true,
  });
  const currentBranch = currentBranchRes.exitCode === 0 ? currentBranchRes.stdout.trim() : null;

  let analyzedBranch = currentBranch ?? 'HEAD';
  if (options?.branch) {
    const safeBranch = assertSafeGitRef(options.branch);
    const verifyRes = await execGit(['rev-parse', '--verify', '--quiet', safeBranch], {
      cwd: rootPath,
      allowNonZero: true,
    });
    if (verifyRes.exitCode !== 0) {
      throw new Error(`Branch or ref "${safeBranch}" does not exist in this repository.`);
    }
    analyzedBranch = safeBranch;
  }

  const excludedSet = new Set((options?.excludeBranches ?? []).map((b) => b.trim()));

  const branches: BranchInfo[] = [];
  if (!isEmpty) {
    const branchRes = await execGit(
      [
        'for-each-ref',
        '--format=%(refname:short)\x1f%(objectname)\x1f%(committerdate:iso-strict)\x1f%(committerdate:unix)\x1f%(HEAD)',
        'refs/heads',
      ],
      { cwd: rootPath, allowNonZero: true },
    );
    if (branchRes.exitCode === 0) {
      for (const rawLine of branchRes.stdout.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const [branchName, hash, dateIso, unixStr, headMarker] = line.split('\x1f');
        if (!branchName || excludedSet.has(branchName)) continue;
        branches.push({
          name: branchName,
          isCurrent: headMarker === '*',
          lastCommitHash: hash ?? '',
          lastCommitDateIso: dateIso ?? '',
          lastCommitTimestamp: Number(unixStr ?? 0) * 1000,
        });
      }
      branches.sort((a, b) => b.lastCommitTimestamp - a.lastCommitTimestamp);
    }
  }

  const tags: TagRecord[] = [];
  if (!isEmpty) {
    const tagRes = await execGit(
      [
        'for-each-ref',
        '--sort=creatordate',
        '--format=%(refname:short)\x1f%(creatordate:iso-strict)\x1f%(creatordate:unix)\x1f%(if)%(*objectname)%(then)%(*objectname)%(else)%(objectname)%(end)\x1f%(subject)',
        'refs/tags',
      ],
      { cwd: rootPath, allowNonZero: true },
    );
    if (tagRes.exitCode === 0) {
      for (const rawLine of tagRes.stdout.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const [tagName, dateIso, unixStr, commitHash, subject] = line.split('\x1f');
        if (!tagName) continue;
        tags.push({
          name: tagName,
          dateIso: dateIso ?? '',
          timestamp: Number(unixStr ?? 0) * 1000,
          commitHash: commitHash ?? '',
          subject: (subject ?? '').trim(),
        });
      }
    }
  }

  let shallowWarning: string | null = null;
  if (isShallow) {
    shallowWarning =
      'Shallow clone detected: older commits, first commit milestone, streaks, and year-over-year comparisons may be incomplete. Fetch full history with "git fetch --unshallow" (or fetch-depth: 0 in GitHub Actions).';
    warnings.push(shallowWarning);
  }

  if (isEmpty) {
    warnings.push('This repository has no commits yet.');
  }

  return {
    info: {
      name,
      rootPath,
      currentBranch,
      analyzedBranch,
      isShallow,
      isEmpty,
      headHash,
      totalBranches: branches.length,
      branches,
      tagsCount: tags.length,
      shallowWarning,
    },
    tags,
    warnings,
  };
}
