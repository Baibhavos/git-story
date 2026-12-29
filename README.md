<div align="center">

# Git Story

<p align="center">
  <img src="git-wrapped.jpg" alt="Git Wrapped icon" width="160" />
</p>

**Turn your Git commit history into beautiful, interactive, shareable developer reports — 100% locally.**

[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D20-34d399.svg)](https://nodejs.org)
[![Privacy First](https://img.shields.io/badge/Privacy-Local--First-38bdf8.svg)](docs/privacy-security.md)

*Git Analytics · Contribution Heatmaps · Interactive Timelines · Repository Wrapped · GitHub Actions*

</div>

---

Git Story analyzes your local `.git` database and generates polished, self-contained HTML reports, shareable SVG cards, structured JSON, and Spotify-Wrapped-style summaries named for the analyzed repository — without uploading source code, commit history, or private repository details to any external server.

## Visual Preview

Generated reports are **offline, single-file HTML dashboards** inspired by Linear and Vercel:
- Dark-first design with one-click **Light / Dark theme toggle**
- Interactive hover tooltips on every heatmap cell, bar, donut slice, and data point
- Tabbed **Daily / Weekly / Monthly** trends and **By Hour / By Weekday** activity rhythm
- Searchable, category-filterable **Commit Timeline**
- Fixed-height, independently scrollable data tables with sticky headers
- Built-in **Export SVG** and **Export PNG** buttons directly inside the browser

*(See sample reports generated under [`examples/sample-reports/`](examples/sample-reports/) after building.)*

## Features

- **Commit Analytics:** total commits, daily/weekly/monthly buckets, average per active day, streaks, trend deltas, conventional commit categories, and merge commit tracking.
- **Contributor Insights:** unique contributors, email alias merging, contribution share bars, monthly sparklines, active days, and first/latest activity dates.
- **File & Directory Analytics:** most changed files, most active directories, files created/modified/deleted, line churn, and extension distribution donut chart.
- **Factual Milestone Detection:** first commit, release tags, major file additions, large refactors, dependency manifest updates, new contributors, and new top-level directories. *(Never fabricates features from commit messages.)*
- **Repository Wrapped:** annual/period highlights, peak month/day, longest streak, top directory/file, year-over-year comparison when sufficient history exists, and a shareable 1200×630 SVG/PNG card titled with the repository name.
- **GitHub Actions First-Class Support:** scheduled monthly/weekly/daily reports, manual workflow dispatch, read-only permissions by default, artifact uploads, privacy-safe logs, and opt-in dedicated reports branch publishing.
- **Privacy-First:** anonymize contributors, hide commit messages, exclude sensitive paths/contributors/branches, zero telemetry, zero external requests.

## Installation

### Run directly with npx

Run these commands from the root of the Git repository you want to analyze:

```bash
# Generate an HTML report for the previous calendar month
npx --yes "@baibhav.kumar/git-wrapped@latest" generate --period last-month

# Generate this repository's annual Wrapped report
npx --yes "@baibhav.kumar/git-wrapped@latest" wrapped --period this-year

# Export a shareable SVG report
npx --yes "@baibhav.kumar/git-wrapped@latest" generate --period this-year --format svg --output ./git-story.svg
```

### Install with npm

```bash
# Install globally, then use the git-wrapped command from any repository
npm install --global "@baibhav.kumar/git-wrapped@latest"
git-wrapped wrapped --period this-year

# Or install in a project and run it through npm exec
npm install --save-dev "@baibhav.kumar/git-wrapped@latest"
npm exec -- git-wrapped generate --period last-month
```

## CLI Usage

The commands below assume a global installation. With a project-local installation, invoke the CLI through `npm exec -- git-wrapped ...` or `npx git-wrapped ...`; local npm executables are not automatically added to your shell's `PATH`.

```bash
# Generate report for the current repository (default: last 30 days HTML)
git-wrapped

# Specify timeframe
git-wrapped generate --period 7d
git-wrapped generate --period 30d
git-wrapped generate --period 90d
git-wrapped generate --period last-month
git-wrapped generate --period this-year

# Custom inclusive date range & timezone
git-wrapped generate --since 2026-01-01 --until 2026-03-01 --timezone America/New_York

# Output formats
git-wrapped generate --format html --output ./reports/monthly.html
git-wrapped generate --format svg --output ./reports/card.svg
git-wrapped generate --format json --output ./reports/data.json

# Specific branch
git-wrapped generate --branch main

# Privacy options
git-wrapped generate --anonymize --exclude-messages --exclude-path "secrets/**"

# Repository Wrapped mode
git-wrapped wrapped --period this-year
git-wrapped wrapped --period last-year --format svg --output ./wrapped.svg

# Interactive setup wizard
git-wrapped init

# Create a pinned GitHub Actions workflow immediately
git-wrapped init --github-actions
```

## Supported Timeframes

| Value | Description |
| --- | --- |
| `7d` / `30d` / `90d` | Rolling inclusive calendar windows ending today |
| `last-month` | Full previous calendar month |
| `last-3-months` | Previous 3 complete calendar months |
| `last-6-months` | Previous 6 complete calendar months |
| `this-year` | `YYYY-01-01` through today |
| `last-year` | Full previous calendar year |
| `all` | Entire reachable Git history |
| `--since` / `--until` | Custom inclusive `YYYY-MM-DD` dates in configured timezone |

## Output Formats

| Format | Flag | Best For |
| --- | --- | --- |
| **HTML** | `--format html` | Interactive offline dashboards & repository Wrapped reports |
| **SVG** | `--format svg` | GitHub READMEs, docs, and social media share cards |
| **JSON** | `--format json` | Custom dashboards, CI checks, and downstream tooling |

## GitHub Actions Setup

Run `git-wrapped init --github-actions` or see [`docs/github-actions.md`](docs/github-actions.md) and [`examples/github-actions/`](examples/github-actions/) for:
- Monthly, weekly, daily, and custom cron workflows
- Annual repository Wrapped generation
- Private repository setup
- Opt-in publishing to a dedicated reports branch

## Configuration

Create `git-story.config.json` (or `.ts`, `.js`, `.mjs`) in your repository root:

```json
{
  "period": "last-month",
  "timezone": "UTC",
  "format": "html",
  "output": "./git-story-report.html",
  "branch": "main",
  "contributors": {
    "aliases": {
      "Alice": ["alice@work.com", "alice@personal.dev"]
    }
  },
  "privacy": {
    "anonymizeContributors": false,
    "excludeCommitMessages": false,
    "excludePaths": ["secrets/**"],
    "excludeContributors": [],
    "excludeBranches": []
  }
}
```

See [`docs/configuration.md`](docs/configuration.md) for full details.

## Privacy Guarantees

- 100% local execution against `.git` metadata.
- Zero external scripts, fonts, CDNs, or trackers in generated HTML.
- Zero GitHub API authentication required for local analysis.
- Safe `spawn` execution with strict input validation against flag injection and path traversal.

See [`docs/privacy-security.md`](docs/privacy-security.md) for the full security model.

## Performance Considerations

- Single streaming `git log --numstat --summary` subprocess per analysis (5 Git calls total regardless of repo size).
- Reads Git metadata only — never loads source files into memory.
- Optional `--cache` flag caches results locally in `.git-story-cache/` keyed by HEAD hash and options.
- Shallow clones are supported and clearly flagged with warnings about incomplete history.

## Troubleshooting

- **"Not a Git repository"**: run inside a Git repo or pass `--repo /path/to/repo`.
- **"Shallow clone detected"**: run `git fetch --unshallow` locally, or set `fetch-depth: 0` in `actions/checkout`.
- **"Invalid timezone"**: use a standard IANA name such as `UTC`, `Europe/London`, `America/New_York`, or `Asia/Kolkata`.
- **No commits in period**: try `--period all` or verify the selected `--branch` and `--timezone`.

## Project Structure

```text
git-story/
├── packages/
│   ├── core/            # @baibhav.kumar/git-story-core — Git engine, analytics, config, privacy
│   ├── renderer/        # @baibhav.kumar/git-story-renderer — Offline HTML, SVG, Wrapped, JSON
│   ├── cli/             # @baibhav.kumar/git-wrapped — git-wrapped command & init wizard
│   └── github-action/   # @git-story/github-action — Bundled action.yml runner
├── examples/            # GitHub Actions workflows & sample reports
├── docs/                # Guides (Actions, config, privacy, publishing)
└── tests/               # Automated unit & integration tests
```

## Contributing & License

Contributions are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md).

Licensed under the [MIT License](LICENSE).

> **Note:** Commit-based activity reflects recorded Git history only. It is not a measure of coding hours, code quality, or individual productivity.
