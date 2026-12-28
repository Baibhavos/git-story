import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import type { GitStoryConfig } from './types.js';
import { assertValidDateString, assertValidTimezone } from './security.js';
import { REPORT_PERIODS } from './timeframe.js';

export const privacyConfigSchema = z
  .object({
    anonymizeContributors: z.boolean().default(false),
    excludeCommitMessages: z.boolean().default(false),
    excludePaths: z.array(z.string().min(1)).default([]),
    excludeContributors: z.array(z.string().min(1)).default([]),
    excludeBranches: z.array(z.string().min(1)).default([]),
  })
  .strict();

export const contributorsConfigSchema = z
  .object({
    aliases: z.record(z.string(), z.union([z.string().min(1), z.array(z.string().min(1))])).default({}),
  })
  .strict();

export const gitStoryConfigSchema = z
  .object({
    period: z.enum(REPORT_PERIODS as [string, ...string[]]).default('30d'),
    timezone: z
      .string()
      .default('UTC')
      .refine(
        (tz) => {
          try {
            assertValidTimezone(tz);
            return true;
          } catch {
            return false;
          }
        },
        { message: 'Invalid IANA timezone string.' },
      ),
    format: z.enum(['html', 'svg', 'json']).default('html'),
    output: z.string().min(1).default('./git-story-report.html'),
    branch: z.string().min(1).optional(),
    since: z
      .string()
      .optional()
      .refine(
        (d) => {
          if (d === undefined) return true;
          try {
            assertValidDateString(d, 'since');
            return true;
          } catch {
            return false;
          }
        },
        { message: 'Invalid since date. Expected YYYY-MM-DD.' },
      ),
    until: z
      .string()
      .optional()
      .refine(
        (d) => {
          if (d === undefined) return true;
          try {
            assertValidDateString(d, 'until');
            return true;
          } catch {
            return false;
          }
        },
        { message: 'Invalid until date. Expected YYYY-MM-DD.' },
      ),
    contributors: contributorsConfigSchema.default({ aliases: {} }),
    privacy: privacyConfigSchema.default({
      anonymizeContributors: false,
      excludeCommitMessages: false,
      excludePaths: [],
      excludeContributors: [],
      excludeBranches: [],
    }),
    cache: z.boolean().default(false),
  })
  .strict();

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
  const parsed = gitStoryConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid git-story configuration:\n${details}`);
  }
  return parsed.data as GitStoryConfig;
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
