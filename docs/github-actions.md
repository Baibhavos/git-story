# GitHub Actions Guide

Git Story treats GitHub Actions as a first-class workflow. All analysis runs locally on the Actions runner against the checked-out `.git` database—**no GitHub API token or external service is required**.

## Quick Start

Run the CLI setup command to create a workflow that downloads the published npm package:

```bash
npx --yes @baibhav.kumar/git-wrapped@latest init --github-actions
```

This creates `.github/workflows/git-story.yml` with pinned checkout/upload action SHAs and read-only permissions (`contents: read`). The workflows in [`examples/github-actions/`](../examples/github-actions/) use this repository's reusable Action and require its `v1` release to be published first; see [`docs/publishing.md`](publishing.md).

## Action Inputs

| Input | Default | Description |
| --- | --- | --- |
| `period` | `last-month` | `7d`, `30d`, `90d`, `last-month`, `last-3-months`, `last-6-months`, `this-year`, `last-year`, `all` |
| `since` | `""` | Optional inclusive start date (`YYYY-MM-DD`). Overrides `period`. |
| `until` | `""` | Optional inclusive end date (`YYYY-MM-DD`). |
| `branch` | `""` | Branch or ref to analyze. Defaults to checked-out `HEAD`. |
| `format` | `html` | `html`, `svg`, or `json`. |
| `output` | `git-story-report.<format>` | Output file path relative to `GITHUB_WORKSPACE`. |
| `timezone` | `UTC` | IANA timezone used for date boundaries and bucketing. |
| `anonymize-contributors` | `false` | Replace names with `Contributor 1`, `Contributor 2`, etc. and omit emails. |
| `exclude-commit-messages` | `false` | Omit commit subjects from the generated report. |
| `exclude-paths` | `""` | Comma-separated paths or globs to exclude (e.g. `secrets/**,.env*`). |
| `wrapped` | `false` | Generate a Wrapped report titled with the repository name instead of the standard dashboard. |
| `config` | `""` | Optional path to a `git-story.config.*` file. |
| `publish-branch` | `""` | **Opt-in only.** Dedicated branch to publish reports to (requires `contents: write`). |

## Action Outputs

| Output | Description |
| --- | --- |
| `total-commits` | Total commits recorded in the reporting period |
| `total-contributors` | Unique contributors recorded in the reporting period |
| `active-days` | Calendar days with at least one commit |
| `report-path` | Absolute path to the generated report file |

## Private Repositories

Private repositories work automatically because `actions/checkout` clones the repository onto the runner using the workflow's ephemeral `GITHUB_TOKEN`.

- Keep `fetch-depth: 0` so streaks, milestones, first commits, and year-over-year comparisons are accurate.
- Git Story intentionally keeps author names, emails, commit messages, and file paths **out** of workflow logs and `GITHUB_STEP_SUMMARY`.
- Generated reports are uploaded as private workflow **artifacts** by default—they are never committed back to your source branch unless you explicitly opt into `publish-branch`.

## Common Cron Schedules

| Frequency | Cron expression |
| --- | --- |
| Daily (23:30 UTC) | `30 23 * * *` |
| Weekly (Mondays 06:00 UTC) | `0 6 * * 1` |
| Monthly (1st at 00:00 UTC) | `0 0 1 * *` |
| Quarterly | `0 0 1 */3 *` |
| Annual Wrapped (Dec 31 23:00 UTC) | `0 23 31 12 *` |

## Testing the Action Locally

You can run the bundled GitHub Action entrypoint directly against any local repository:

```bash
npm run build
GITHUB_WORKSPACE=/path/to/repo \
INPUT_PERIOD=last-month \
INPUT_FORMAT=html \
INPUT_OUTPUT=git-story-report.html \
node packages/github-action/dist/index.js
```

## Security Notes

- Always pin third-party actions to full commit SHAs (as shown in our examples).
- Use `permissions: contents: read` unless explicitly opting into `publish-branch`.
- Avoid putting secrets in `exclude-paths` examples or workflow logs.
