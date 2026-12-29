import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  ContributorsConfig,
  GitStoryConfig,
  PrivacyConfig,
  ReportFormat,
  ReportPeriod,
} from './types.js';
import { assertValidDateString, assertValidTimezone } from './security.js';
import { REPORT_PERIODS } from './timeframe.js';

const CONFIG_KEYS = [
  'period',
  'timezone',
  'format',
  'output',
  'branch',
  'since',
  'until',
  'contributors',
  'privacy',
  'cache',
] as const;
const PRIVACY_CONFIG_KEYS = [
  'anonymizeContributors',
  'excludeCommitMessages',
  'excludePaths',
  'excludeContributors',
  'excludeBranches',
] as const;
const CONTRIBUTOR_CONFIG_KEYS = ['aliases'] as const;
const REPORT_FORMATS = ['html', 'svg', 'json'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[],
  prefix: string,
  errors: string[],
): void {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      errors.push(`${prefix}${key}: Unrecognized key.`);
    }
  }
}

function readObject(
  value: unknown,
  path: string,
  allowedKeys: readonly string[],
  errors: string[],
): Record<string, unknown> {
  if (value === undefined) return {};
  if (!isRecord(value)) {
    errors.push(`${path}: Expected an object.`);
    return {};
  }
  validateKeys(value, allowedKeys, `${path}.`, errors);
  return value;
}

function readString(
  value: unknown,
  path: string,
  errors: string[],
  defaultValue: string,
  allowEmpty = false,
): string {
  const candidate = value === undefined ? defaultValue : value;
  if (typeof candidate !== 'string') {
    errors.push(`${path}: Expected a string.`);
    return defaultValue;
  }
  if (!allowEmpty && candidate.length === 0) {
    errors.push(`${path}: Must not be empty.`);
  }
  return candidate;
}

function readOptionalString(value: unknown, path: string, errors: string[]): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    errors.push(`${path}: Expected a string.`);
    return undefined;
  }
  if (value.length === 0) {
    errors.push(`${path}: Must not be empty.`);
  }
  return value;
}

function readBoolean(value: unknown, path: string, errors: string[], defaultValue: boolean): boolean {
  const candidate = value === undefined ? defaultValue : value;
  if (typeof candidate !== 'boolean') {
    errors.push(`${path}: Expected a boolean.`);
    return defaultValue;
  }
  return candidate;
}

function isOneOf<const Values extends readonly string[]>(
  value: unknown,
  allowedValues: Values,
): value is Values[number] {
  return typeof value === 'string' && allowedValues.some((allowed) => allowed === value);
}

function readEnum<const Values extends readonly string[]>(
  value: unknown,
  path: string,
  allowedValues: Values,
  errors: string[],
  defaultValue: Values[number],
): Values[number] {
  const candidate = value === undefined ? defaultValue : value;
  if (!isOneOf(candidate, allowedValues)) {
    errors.push(`${path}: Expected one of ${allowedValues.join(', ')}.`);
    return defaultValue;
  }
  return candidate;
}

function readStringArray(value: unknown, path: string, errors: string[]): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push(`${path}: Expected an array of non-empty strings.`);
    return [];
  }

  return value.map((item, index) => {
    if (typeof item !== 'string') {
      errors.push(`${path}.${index}: Expected a string.`);
      return '';
    }
    if (item.length === 0) {
      errors.push(`${path}.${index}: Must not be empty.`);
    }
    return item;
  });
}

function readOptionalDate(value: unknown, path: 'since' | 'until', errors: string[]): string | undefined {
  const date = readOptionalString(value, path, errors);
  if (date === undefined) return undefined;
  try {
    assertValidDateString(date, path);
  } catch {
    errors.push(`${path}: Invalid ${path} date. Expected YYYY-MM-DD.`);
  }
  return date;
}

function readPrivacyConfig(value: unknown, errors: string[]): PrivacyConfig {
  const config = readObject(value, 'privacy', PRIVACY_CONFIG_KEYS, errors);
  return {
    anonymizeContributors: readBoolean(config.anonymizeContributors, 'privacy.anonymizeContributors', errors, false),
    excludeCommitMessages: readBoolean(config.excludeCommitMessages, 'privacy.excludeCommitMessages', errors, false),
    excludePaths: readStringArray(config.excludePaths, 'privacy.excludePaths', errors),
    excludeContributors: readStringArray(config.excludeContributors, 'privacy.excludeContributors', errors),
    excludeBranches: readStringArray(config.excludeBranches, 'privacy.excludeBranches', errors),
  };
}

function readContributorsConfig(value: unknown, errors: string[]): ContributorsConfig {
  const config = readObject(value, 'contributors', CONTRIBUTOR_CONFIG_KEYS, errors);
  const aliasesValue = config.aliases;
  if (aliasesValue === undefined) return { aliases: {} };
  if (!isRecord(aliasesValue)) {
    errors.push('contributors.aliases: Expected an object of aliases.');
    return { aliases: {} };
  }

  const aliasEntries: Array<[string, string | string[]]> = [];
  for (const [name, alias] of Object.entries(aliasesValue)) {
    if (typeof alias === 'string') {
      if (alias.length === 0) {
        errors.push(`contributors.aliases.${name}: Must not be empty.`);
      } else {
        aliasEntries.push([name, alias]);
      }
      continue;
    }
    if (Array.isArray(alias)) {
      const values = readStringArray(alias, `contributors.aliases.${name}`, errors);
      aliasEntries.push([name, values]);
      continue;
    }
    errors.push(`contributors.aliases.${name}: Expected a non-empty string or array of strings.`);
  }

  return { aliases: Object.fromEntries(aliasEntries) };
}

export const DEFAULT_CONFIG: GitStoryConfig = {
  period: '30d',
  timezone: 'UTC',
  format: 'html',
  output: './git-story-report.html',
  contributors: { aliases: {} },
  privacy: {
    anonymizeContributors: false,
    excludeCommitMessages: false,
    excludePaths: [],
    excludeContributors: [],
    excludeBranches: [],
  },
  cache: false,
};

export function validateConfig(raw: unknown): GitStoryConfig {
  const errors: string[] = [];
  let config: Record<string, unknown> = {};

  if (!isRecord(raw)) {
    errors.push('(root): Expected an object.');
  } else {
    config = raw;
    validateKeys(config, CONFIG_KEYS, '', errors);
  }

  const period: ReportPeriod = readEnum(config.period, 'period', REPORT_PERIODS, errors, '30d');
  const timezone = readString(config.timezone, 'timezone', errors, 'UTC');
  try {
    assertValidTimezone(timezone);
  } catch {
    errors.push('timezone: Invalid IANA timezone string.');
  }
  const format: ReportFormat = readEnum(config.format, 'format', REPORT_FORMATS, errors, 'html');
  const output = readString(config.output, 'output', errors, './git-story-report.html');
  const branch = readOptionalString(config.branch, 'branch', errors);
  const since = readOptionalDate(config.since, 'since', errors);
  const until = readOptionalDate(config.until, 'until', errors);
  const contributors = readContributorsConfig(config.contributors, errors);
  const privacy = readPrivacyConfig(config.privacy, errors);
  const cache = readBoolean(config.cache, 'cache', errors, false);

  if (errors.length > 0) {
    throw new Error(`Invalid git-story configuration:\n${errors.map((error) => `  - ${error}`).join('\n')}`);
  }

  return {
    period,
    timezone,
    format,
    output,
    ...(branch === undefined ? {} : { branch }),
    ...(since === undefined ? {} : { since }),
    ...(until === undefined ? {} : { until }),
    contributors,
    privacy,
    cache,
  };
}

export const CONFIG_FILENAMES = [
  'git-story.config.json',
  'git-story.config.mjs',
  'git-story.config.js',
  'git-story.config.ts',
] as const;

export interface LoadedConfig {
  config: GitStoryConfig;
  configPath: string | null;
}

/**
 * Loads git-story configuration from an explicit path or auto-discovers it in `repoPath`.
 * Supports JSON, JS, MJS, and TS (when running under a TS-capable Node runtime such as Node 22.6+/24+).
 */
export async function loadConfig(
  repoPath: string,
  explicitConfigPath?: string,
): Promise<LoadedConfig> {
  const resolvedPath = explicitConfigPath
    ? path.resolve(repoPath, explicitConfigPath)
    : findConfigFile(repoPath);

  if (!resolvedPath) {
    return { config: { ...DEFAULT_CONFIG }, configPath: null };
  }

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Configuration file not found: ${resolvedPath}`);
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  let raw: unknown;

  if (ext === '.json') {
    const text = fs.readFileSync(resolvedPath, 'utf8');
    try {
      raw = JSON.parse(text);
    } catch (err) {
      throw new Error(
        `Failed to parse JSON config ${resolvedPath}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  } else if (ext === '.js' || ext === '.mjs' || ext === '.ts') {
    try {
      const mod = (await import(pathToFileURL(resolvedPath).href)) as { default?: unknown };
      raw = mod.default ?? mod;
    } catch (err) {
      throw new Error(
        `Failed to load config module ${resolvedPath}: ${err instanceof Error ? err.message : String(err)}. ` +
          `For TypeScript configs, use Node.js with native type-stripping or switch to git-story.config.json.`,
      );
    }
  } else {
    throw new Error(`Unsupported config file extension "${ext}". Use .json, .mjs, .js, or .ts.`);
  }

  return {
    config: validateConfig(raw),
    configPath: resolvedPath,
  };
}

function findConfigFile(repoPath: string): string | null {
  for (const name of CONFIG_FILENAMES) {
    const candidate = path.join(repoPath, name);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Helper for type-safe git-story.config.ts files.
 */
export function defineConfig(config: Partial<GitStoryConfig>): Partial<GitStoryConfig> {
  return config;
}
