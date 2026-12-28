import type { CommitCategory, CommitRecord, FileChange } from '../types.js';
import { assertSafeGitRef, matchesPathPattern } from '../security.js';
import { streamGitLines } from './runner.js';

const RECORD_START = '\x1e';
const FIELD_SEP = '\x1f';

const LOG_FORMAT = `${RECORD_START}%H${FIELD_SEP}%h${FIELD_SEP}%P${FIELD_SEP}%an${FIELD_SEP}%ae${FIELD_SEP}%aI${FIELD_SEP}%at${FIELD_SEP}%s`;

const CONVENTIONAL_PREFIX_RE =
  /^(feat|fix|refactor|docs|test|chore|perf|style|build|ci|revert)(?:\([^)]+\))?!?:\s*/i;

export function categorizeCommitMessage(subject: string): CommitCategory {
  const match = CONVENTIONAL_PREFIX_RE.exec(subject.trim());
  if (!match?.[1]) return 'other';
  const kind = match[1].toLowerCase();
  switch (kind) {
    case 'feat':
    case 'fix':
    case 'refactor':
    case 'docs':
    case 'test':
    case 'chore':
    case 'perf':
    case 'style':
    case 'build':
    case 'ci':
    case 'revert':
      return kind;
    default:
      return 'other';
  }
}

export interface StreamCommitsOptions {
  repoRoot: string;
  ref: string;
  /** Optional rough lower bound (YYYY-MM-DD) passed to git; caller performs exact TZ filtering. */
  gitSinceHint?: string;
  excludePaths?: string[];
  onCommit: (commit: CommitRecord) => void;
  onProgress?: (count: number) => void;
}

/**
 * Unquotes a Git C-quoted file path if core.quotepath quoted non-ASCII characters.
 */
function normalizeGitPath(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    cleaned = cleaned.slice(1, -1).replace(/\\(["\\tnr])/g, (_, ch: string) => {
      switch (ch) {
        case 't':
          return '\t';
        case 'n':
          return '\n';
        case 'r':
          return '\r';
        default:
          return ch;
      }
    });
  }
  return cleaned.replaceAll('\\', '/');
}

/**
 * Expands Git rename syntax like "src/{old.ts => new.ts}" or "old.ts => new.ts" to the destination path.
 */
function resolveRenameDestination(rawPath: string): string {
  const braceMatch = rawPath.match(/^(.*)\{[^}]*=>\s*([^}]*)\}(.*)$/);
  if (braceMatch) {
    const joined = `${braceMatch[1] ?? ''}${braceMatch[2] ?? ''}${braceMatch[3] ?? ''}`;
    return joined.replace(/\/{2,}/g, '/');
  }
  if (rawPath.includes(' => ')) {
    const parts = rawPath.split(' => ');
    return (parts[parts.length - 1] ?? rawPath).trim();
  }
  return rawPath;
}

function isExcluded(filePath: string, excludePaths: readonly string[]): boolean {
  if (excludePaths.length === 0) return false;
  for (const pattern of excludePaths) {
    if (matchesPathPattern(filePath, pattern)) return true;
  }
  return false;
}

/**
 * Streams commits from `git log` in a single subprocess using `--numstat` and `--summary`.
 * This gives accurate per-file additions/deletions, binary flags, and create/delete/rename detection
 * without needing per-commit Git subprocess calls.
 */
export async function streamCommits(options: StreamCommitsOptions): Promise<number> {
  const safeRef = assertSafeGitRef(options.ref);
  const excludePaths = options.excludePaths ?? [];

  const args: string[] = [
    '-c',
    'core.quotepath=false',
    'log',
    safeRef,
    '--no-color',
    '--date=iso-strict',
    `--pretty=format:${LOG_FORMAT}`,
    '--numstat',
    '--summary',
  ];

  if (options.gitSinceHint) {
    args.push(`--since=${options.gitSinceHint}`);
  }

  let current: CommitRecord | null = null;
  let fileMap = new Map<string, FileChange>();
  let totalParsed = 0;

  const flush = (): void => {
    if (!current) return;
    current.files = Array.from(fileMap.values());
    let additions = 0;
    let deletions = 0;
    for (const f of current.files) {
      additions += f.additions;
      deletions += f.deletions;
    }
    current.additions = additions;
    current.deletions = deletions;
    totalParsed += 1;
    options.onCommit(current);
    if (options.onProgress && totalParsed % 500 === 0) {
      options.onProgress(totalParsed);
    }
    current = null;
    fileMap = new Map();
  };

  await streamGitLines(args, { cwd: options.repoRoot }, (line) => {
    if (line.startsWith(RECORD_START)) {
      flush();
      const payload = line.slice(RECORD_START.length);
      const parts = payload.split(FIELD_SEP);
      const hash = parts[0] ?? '';
      const shortHash = parts[1] ?? hash.slice(0, 7);
      const parentsRaw = (parts[2] ?? '').trim();
      const parents = parentsRaw ? parentsRaw.split(' ') : [];
      const authorName = parts[3] ?? 'Unknown';
      const authorEmail = parts[4] ?? '';
      const authorDateIso = parts[5] ?? '';
      const authorTimestamp = Number(parts[6] ?? 0) * 1000;
      const subject = parts.slice(7).join(FIELD_SEP).trim();

      current = {
        hash,
        shortHash,
        parents,
        isMerge: parents.length > 1,
        authorName,
        authorEmail,
        authorDateIso,
        authorTimestamp,
        subject,
        category: categorizeCommitMessage(subject),
        files: [],
        additions: 0,
        deletions: 0,
      };
      return;
    }

    if (!current || !line) return;

    // Numstat line: "<added>\t<deleted>\t<path>"
    const tab1 = line.indexOf('\t');
    if (tab1 !== -1) {
      const tab2 = line.indexOf('\t', tab1 + 1);
      if (tab2 !== -1) {
        const addStr = line.slice(0, tab1);
        const delStr = line.slice(tab1 + 1, tab2);
        const rawPath = line.slice(tab2 + 1);
        const isBinary = addStr === '-' || delStr === '-';
        const filePath = resolveRenameDestination(normalizeGitPath(rawPath));
        if (filePath && !isExcluded(filePath, excludePaths)) {
          const isRename = rawPath.includes(' => ');
          fileMap.set(filePath, {
            path: filePath,
            additions: isBinary ? 0 : Number(addStr) || 0,
            deletions: isBinary ? 0 : Number(delStr) || 0,
            status: isRename ? 'R' : 'M',
            isBinary,
          });
        }
        return;
      }
    }

    // Summary line: " create mode 100644 path/to/file" or " delete mode 100644 path/to/file"
    const trimmed = line.trim();
    if (trimmed.startsWith('create mode ')) {
      const match = /^create mode \d+ (.+)$/.exec(trimmed);
      if (match?.[1]) {
        const filePath = normalizeGitPath(match[1]);
        if (!isExcluded(filePath, excludePaths)) {
          const existing = fileMap.get(filePath);
          if (existing) {
            existing.status = 'A';
          } else {
            fileMap.set(filePath, {
              path: filePath,
              additions: 0,
              deletions: 0,
              status: 'A',
              isBinary: false,
            });
          }
        }
      }
    } else if (trimmed.startsWith('delete mode ')) {
      const match = /^delete mode \d+ (.+)$/.exec(trimmed);
      if (match?.[1]) {
        const filePath = normalizeGitPath(match[1]);
        if (!isExcluded(filePath, excludePaths)) {
          const existing = fileMap.get(filePath);
          if (existing) {
            existing.status = 'D';
          } else {
            fileMap.set(filePath, {
              path: filePath,
              additions: 0,
              deletions: 0,
              status: 'D',
              isBinary: false,
            });
          }
        }
      }
    }
  });

  flush();
  return totalParsed;
}
