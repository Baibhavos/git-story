import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { GitStoryReport } from '../types.js';

export function buildCacheKey(parts: Record<string, unknown>): string {
  const hash = crypto.createHash('sha256');
  hash.update(JSON.stringify(parts));
  return hash.digest('hex').slice(0, 20);
}

export function readCachedReport(repoRoot: string, key: string): GitStoryReport | null {
  try {
    const file = path.join(repoRoot, '.git-story-cache', `${key}.json`);
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as GitStoryReport;
    if (parsed?.schemaVersion !== '1.0.0') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedReport(repoRoot: string, key: string, report: GitStoryReport): void {
  try {
    const dir = path.join(repoRoot, '.git-story-cache');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${key}.json`), JSON.stringify(report), 'utf8');
  } catch {
    // Cache writes are strictly best-effort and must never break analysis.
  }
}
