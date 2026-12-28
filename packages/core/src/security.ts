import path from 'node:path';

/**
 * Validates that a Git ref/branch name cannot be interpreted as a CLI flag
 * or contain control characters / invalid shell metacharacters.
 */
export function assertSafeGitRef(ref: string): string {
  const trimmed = ref.trim();
  if (!trimmed) {
    throw new Error('Branch or ref name must not be empty.');
  }
  if (trimmed.startsWith('-')) {
    throw new Error(`Invalid Git ref "${trimmed}": refs must not start with "-".`);
  }
  if (/[\0-\x1f\x7f~^:?*[\\]/.test(trimmed) || trimmed.includes('..') || /\s/.test(trimmed)) {
    throw new Error(`Invalid Git ref "${trimmed}": contains disallowed characters.`);
  }
  return trimmed;
}

/**
 * Validates an ISO calendar date string (YYYY-MM-DD) and confirms it is a real date.
 */
export function assertValidDateString(dateStr: string, label: string): string {
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(`Invalid ${label} date "${dateStr}": expected YYYY-MM-DD.`);
  }
  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Invalid ${label} date "${dateStr}": not a valid calendar date.`);
  }
  return trimmed;
}

/**
 * Validates an IANA timezone string using Intl.DateTimeFormat.
 */
export function assertValidTimezone(timezone: string): string {
  const trimmed = timezone.trim();
  if (!trimmed) {
    throw new Error('Timezone must not be empty.');
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed }).format(new Date(0));
  } catch {
    throw new Error(
      `Invalid timezone "${timezone}". Use an IANA timezone such as "UTC", "America/New_York", or "Asia/Kolkata".`,
    );
  }
  return trimmed;
}

/**
 * Resolves an output path and verifies it does not contain null bytes.
 * When baseDir is provided, ensures the resolved path stays inside baseDir unless allowOutsideBase is true.
 */
export function resolveSafeOutputPath(
  outputPath: string,
  baseDir: string = process.cwd(),
  allowOutsideBase = true,
): string {
  if (!outputPath || outputPath.includes('\0')) {
    throw new Error('Invalid output path.');
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, outputPath);
  if (!allowOutsideBase) {
    const rel = path.relative(resolvedBase, resolvedTarget);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Output path "${outputPath}" escapes the allowed directory.`);
    }
  }
  return resolvedTarget;
}

/**
 * Normalizes a POSIX-style repo file path and checks whether it matches an excluded pattern.
 * Supports exact paths, directory prefixes (e.g. "secrets/" or "secrets"), and simple globs (*, **).
 */
export function matchesPathPattern(filePath: string, pattern: string): boolean {
  const normalizedFile = filePath.replaceAll('\\', '/').replace(/^\.\//, '');
  const rawPattern = pattern.replaceAll('\\', '/').trim().replace(/^\.\//, '');
  if (!rawPattern) return false;

  // Directory prefix shorthand
  if (rawPattern.endsWith('/')) {
    return normalizedFile.startsWith(rawPattern);
  }

  // Exact path or directory name without glob wildcards
  if (!rawPattern.includes('*') && !rawPattern.includes('?')) {
    return normalizedFile === rawPattern || normalizedFile.startsWith(`${rawPattern}/`);
  }

  // Convert simple glob to RegExp safely
  let regexStr = '^';
  let i = 0;
  while (i < rawPattern.length) {
    const ch = rawPattern[i]!;
    if (ch === '*') {
      if (rawPattern[i + 1] === '*') {
        if (rawPattern[i + 2] === '/') {
          regexStr += '(?:.*/)?';
          i += 3;
        } else {
          regexStr += '.*';
          i += 2;
        }
      } else {
        regexStr += '[^/]*';
        i += 1;
      }
    } else if (ch === '?') {
      regexStr += '[^/]';
      i += 1;
    } else {
      regexStr += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  regexStr += '$';
  return new RegExp(regexStr, 'i').test(normalizedFile);
}

/**
 * Redacts potential secrets/tokens from log messages (used in CLI/GitHub Action logs).
 */
export function sanitizeLogMessage(message: string): string {
  return message
    .replace(/(gh[pousr]_[A-Za-z0-9_]{20,})/g, '[REDACTED_TOKEN]')
    .replace(/(github_pat_[A-Za-z0-9_]{20,})/g, '[REDACTED_TOKEN]')
    .replace(/([?&](?:token|access_token|password)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(https?:\/\/)[^/@\s]+:[^/@\s]+@/gi, '$1[REDACTED]@');
}
