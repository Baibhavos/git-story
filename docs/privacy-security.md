# Privacy & Security

Git Story is built around a strict **local-first** guarantee:

- No mandatory cloud account.
- No telemetry or analytics beacons.
- No external network requests during analysis or report viewing.
- No GitHub API calls required for ordinary local analysis.
- No source code or Git history uploaded anywhere.
- Self-contained HTML reports embed zero external scripts, fonts, stylesheets, or trackers.

## Privacy Controls

Enable any combination via CLI flags, config file, or GitHub Action inputs:

| Control | Flag | Config key | Effect |
| --- | --- | --- | --- |
| Anonymize contributors | `--anonymize` | `privacy.anonymizeContributors` | Replaces names with `Contributor 1`, `Contributor 2`, ... and strips email addresses |
| Hide commit messages | `--exclude-messages` | `privacy.excludeCommitMessages` | Replaces commit subjects with a redaction placeholder |
| Exclude file paths | `--exclude-path <glob>` | `privacy.excludePaths` | Excludes matching files/directories from file analytics and milestones |
| Exclude contributors | — | `privacy.excludeContributors` | Excludes matching names/emails (e.g. bots) from stats |
| Exclude branches | — | `privacy.excludeBranches` | Hides matching branches from repository branch metadata |

## Command Execution & Output Safety

- All Git commands use `child_process.spawn` with explicit argument arrays and `shell: false`. User-provided values are never interpolated into shell strings.
- Branch/ref names are rejected if they start with `-` or contain unsafe control/revision characters (flag-injection defense).
- Output paths are validated against null bytes, and in GitHub Actions they are restricted to stay inside `GITHUB_WORKSPACE`.
- Every string embedded in HTML, SVG, or inline JSON is strictly escaped to prevent XSS and `</script>` breakouts.
- GitHub Actions logs and `GITHUB_STEP_SUMMARY` intentionally omit author names, emails, commit messages, and file paths so private repository metadata is not leaked.
- Common token patterns (`ghp_*`, `github_pat_*`, URL credentials) are automatically redacted from error logs.
