# Configuration Reference

Git Story automatically discovers a configuration file in your repository root in this order:

1. `git-story.config.json`
2. `git-story.config.mjs`
3. `git-story.config.js`
4. `git-story.config.ts` (requires Node.js with native TypeScript execution)

You can also pass an explicit path with `--config ./path/to/config.json`.

## Example `git-story.config.json`

```json
{
  "period": "last-month",
  "timezone": "UTC",
  "format": "html",
  "output": "./git-story-report.html",
  "branch": "main",
  "contributors": {
    "aliases": {
      "Alice": ["alice@work.com", "alice@personal.dev"],
      "bob@old-domain.com": "bob@company.com"
    }
  },
  "privacy": {
    "anonymizeContributors": false,
    "excludeCommitMessages": false,
    "excludePaths": ["secrets/**", ".env*"],
    "excludeContributors": ["dependabot[bot]"],
    "excludeBranches": []
  },
  "cache": false
}
```

## Example `git-story.config.ts`

```ts
import { defineConfig } from '@baibhav.kumar/git-story-core';

export default defineConfig({
  period: 'this-year',
  timezone: 'America/New_York',
  format: 'html',
  output: './reports/annual.html',
  contributors: {
    aliases: {
      Alice: ['alice@work.com', 'alice@home.dev'],
    },
  },
  privacy: {
    anonymizeContributors: false,
    excludeCommitMessages: false,
    excludePaths: ['secrets/**'],
    excludeContributors: [],
    excludeBranches: [],
  },
});
```

## Date & Timezone Boundary Semantics

All reporting periods use **inclusive** calendar date boundaries evaluated in the configured IANA `timezone`:

- `since` starts at `00:00:00.000` local time in `timezone`.
- `until` ends at `23:59:59.999` local time in `timezone`.
- Rolling periods (`7d`, `30d`, `90d`) include today and the preceding `N - 1` calendar days.
- `last-month`, `last-3-months`, and `last-6-months` use exact calendar month boundaries.
- `this-year` covers `YYYY-01-01` through today.
- `last-year` covers `(YYYY - 1)-01-01` through `(YYYY - 1)-12-31`.
- `all` includes the entire reachable Git history.

## Contributor Alias Mapping

Both mapping styles are supported and matched case-insensitively:

1. **Canonical → list of aliases:** `"Alice": ["alice@work.com", "alice@personal.dev"]`
2. **Alias → canonical:** `"alice@old.com": "alice@company.com"`
