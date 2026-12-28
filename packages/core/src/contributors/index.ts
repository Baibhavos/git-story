import type {
  CommitRecord,
  ContributorAnalytics,
  ContributorsConfig,
  ContributorStats,
} from '../types.js';
import { formatMonthKey, getZonedParts, timestampToDateKey } from '../timeframe.js';

export interface ResolvedIdentity {
  canonicalKey: string;
  displayName: string;
  email: string;
}

/**
 * Builds a case-insensitive alias lookup supporting BOTH:
 * 1) `{ "Alice": ["alice@work.com", "alice@home.com"] }` (canonical -> aliases)
 * 2) `{ "alice@old.com": "alice@work.com" }` (alias -> canonical)
 */
export function buildAliasResolver(
  config?: Partial<ContributorsConfig>,
): (authorName: string, authorEmail: string) => ResolvedIdentity {
  const aliasToCanonical = new Map<string, string>();
  const canonicalDisplay = new Map<string, string>();

  const aliases = config?.aliases ?? {};
  for (const [key, value] of Object.entries(aliases)) {
    const trimmedKey = key.trim();
    if (!trimmedKey) continue;

    if (Array.isArray(value)) {
      const canonicalLower = trimmedKey.toLowerCase();
      canonicalDisplay.set(canonicalLower, trimmedKey);
      for (const alias of value) {
        const aliasLower = alias.trim().toLowerCase();
        if (aliasLower) {
          aliasToCanonical.set(aliasLower, canonicalLower);
        }
      }
    } else {
      const target = value.trim();
      if (!target) continue;
      const targetLower = target.toLowerCase();
      aliasToCanonical.set(trimmedKey.toLowerCase(), targetLower);
      if (!canonicalDisplay.has(targetLower)) {
        canonicalDisplay.set(targetLower, target);
      }
    }
  }

  return (authorName: string, authorEmail: string): ResolvedIdentity => {
    const emailNorm = authorEmail.trim().toLowerCase();
    const nameNorm = authorName.trim().toLowerCase();

    const mappedKey =
      (emailNorm && aliasToCanonical.get(emailNorm)) ||
      (nameNorm && aliasToCanonical.get(nameNorm)) ||
      emailNorm ||
      nameNorm ||
      'unknown';

    const preferredDisplay = canonicalDisplay.get(mappedKey);
    const displayName = preferredDisplay
      ? preferredDisplay
      : authorName.trim() || authorEmail.trim() || 'Unknown';

    return {
      canonicalKey: mappedKey,
      displayName,
      email: authorEmail.trim().toLowerCase(),
    };
  };
}

export function isContributorExcluded(
  identity: ResolvedIdentity,
  rawName: string,
  rawEmail: string,
  excludeList: readonly string[],
): boolean {
  if (excludeList.length === 0) return false;
  const targets = [
    identity.canonicalKey,
    identity.displayName.toLowerCase(),
    rawName.trim().toLowerCase(),
    rawEmail.trim().toLowerCase(),
  ];
  for (const pattern of excludeList) {
    const norm = pattern.trim().toLowerCase();
    if (!norm) continue;
    if (targets.some((t) => t === norm || (norm.includes('*') && globMatchSimple(t, norm)))) {
      return true;
    }
  }
  return false;
}

function globMatchSimple(value: string, pattern: string): boolean {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i').test(value);
}

interface ContributorAccumulator {
  canonicalKey: string;
  nameCounts: Map<string, number>;
  preferredName: string | null;
  emails: Set<string>;
  commits: number;
  additions: number;
  deletions: number;
  filesChanged: number;
  activeDays: Set<string>;
  firstDate: string;
  lastDate: string;
  monthly: Map<string, number>;
}

export interface ContributorAnalysisResult {
  analytics: ContributorAnalytics;
  /** Map from commit hash to resolved (and optionally anonymized) author id/displayName. */
  commitAuthorMap: Map<string, { id: string; name: string }>;
}

export function analyzeContributors(
  commits: readonly CommitRecord[],
  timezone: string,
  resolveIdentity: (name: string, email: string) => ResolvedIdentity,
  anonymize: boolean,
  allMonthKeys: readonly string[],
): ContributorAnalysisResult {
  const byKey = new Map<string, ContributorAccumulator>();
  const hashToKey = new Map<string, string>();

  for (const commit of commits) {
    const identity = resolveIdentity(commit.authorName, commit.authorEmail);
    const dateKey = timestampToDateKey(commit.authorTimestamp, timezone);
    const parts = getZonedParts(commit.authorTimestamp, timezone);
    const monthKey = formatMonthKey(parts.year, parts.month);

    let acc = byKey.get(identity.canonicalKey);
    if (!acc) {
      acc = {
        canonicalKey: identity.canonicalKey,
        nameCounts: new Map(),
        preferredName: identity.displayName.includes('@') ? null : identity.displayName,
        emails: new Set(),
        commits: 0,
        additions: 0,
        deletions: 0,
        filesChanged: 0,
        activeDays: new Set(),
        firstDate: dateKey,
        lastDate: dateKey,
        monthly: new Map(),
      };
      byKey.set(identity.canonicalKey, acc);
    }

    const rawName = commit.authorName.trim() || 'Unknown';
    acc.nameCounts.set(rawName, (acc.nameCounts.get(rawName) ?? 0) + 1);
    if (commit.authorEmail.trim()) {
      acc.emails.add(commit.authorEmail.trim().toLowerCase());
    }
    acc.commits += 1;
    acc.additions += commit.additions;
    acc.deletions += commit.deletions;
    acc.filesChanged += commit.files.length;
    acc.activeDays.add(dateKey);
    if (dateKey < acc.firstDate) acc.firstDate = dateKey;
    if (dateKey > acc.lastDate) acc.lastDate = dateKey;
    acc.monthly.set(monthKey, (acc.monthly.get(monthKey) ?? 0) + 1);

    hashToKey.set(commit.hash, identity.canonicalKey);
  }

  const totalCommits = commits.length || 1;

  const sortedAccumulators = Array.from(byKey.values()).sort((a, b) => {
    if (b.commits !== a.commits) return b.commits - a.commits;
    return a.canonicalKey.localeCompare(b.canonicalKey);
  });

  const keyToInfo = new Map<string, { id: string; name: string }>();

  const allContributors: ContributorStats[] = sortedAccumulators.map((acc, index) => {
    // Pick the most frequently used human-readable name unless an explicit non-email canonical name was given
    let mostCommonName = 'Unknown';
    let bestCount = -1;
    for (const [n, c] of acc.nameCounts) {
      if (c > bestCount) {
        bestCount = c;
        mostCommonName = n;
      }
    }

    const realName =
      acc.preferredName && acc.preferredName !== acc.canonicalKey
        ? acc.preferredName
        : mostCommonName;

    const id = anonymize ? `contributor-${index + 1}` : `c-${index + 1}-${hashShort(acc.canonicalKey)}`;
    const displayName = anonymize ? `Contributor ${index + 1}` : realName;
    const primaryEmail = anonymize
      ? null
      : (Array.from(acc.emails)[0] ?? null);

    keyToInfo.set(acc.canonicalKey, { id, name: displayName });

    const monthlyTimeline = allMonthKeys.map((month) => ({
      month,
      commits: acc.monthly.get(month) ?? 0,
    }));

    return {
      id,
      name: displayName,
      email: primaryEmail,
      commits: acc.commits,
      percentage: Number(((acc.commits / totalCommits) * 100).toFixed(1)),
      additions: acc.additions,
      deletions: acc.deletions,
      filesChanged: acc.filesChanged,
      activeDays: acc.activeDays.size,
      firstContributionDate: acc.firstDate,
      latestContributionDate: acc.lastDate,
      aliasesMerged: Math.max(0, acc.emails.size - 1),
      monthlyTimeline,
    };
  });

  const commitAuthorMap = new Map<string, { id: string; name: string }>();
  for (const [hash, key] of hashToKey) {
    const info = keyToInfo.get(key);
    if (info) commitAuthorMap.set(hash, info);
  }

  return {
    analytics: {
      totalUnique: allContributors.length,
      topContributors: allContributors.slice(0, 15),
      allContributors,
      anonymized: anonymize,
    },
    commitAuthorMap,
  };
}

function hashShort(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 6);
}
