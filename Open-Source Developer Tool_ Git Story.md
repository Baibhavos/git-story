# **Build an Open-Source Developer Tool: Git Story**

Act as a senior software architect, experienced TypeScript developer, open-source maintainer, and product designer.

I want you to build a production-quality npm package called **git-story**.

Git Story is a Git analytics and developer storytelling tool that analyzes Git repositories and transforms their commit history into beautiful, interactive, shareable reports.

The product should work with both public and private repositories, support local CLI usage, and provide automated reporting through GitHub Actions.

Do not build just a basic Git log parser. Build a polished developer tool that people would genuinely want to install, use, recommend, and share.

---

# **1\. Product Vision**

Git Story should answer questions like:

* How has this project evolved?  
* How active has development been?  
* Who contributed the most?  
* What were the busiest development periods?  
* Which files and directories changed the most?  
* How has the project grown over time?  
* What were the major development milestones?  
* How does this month compare to previous months?  
* What does the project's development journey look like?

The final output should feel like a combination of:

* Git analytics.  
* GitHub contribution insights.  
* Repository Wrapped (similar to Spotify Wrapped).
* An interactive project timeline.  
* A beautiful project health and activity report.

The product must be privacy-first.

**Core principle: Git Story should analyze repositories locally without uploading source code, Git history, or private repository information to an external server.**

---

# **2\. Technology Stack**

Use the following technologies:

* TypeScript.  
* Node.js (modern LTS-compatible versions).  
* npm.  
* Commander.js or another lightweight CLI framework.  
* Simple Git integration using Git CLI or a reliable Git library.  
* Native TypeScript validation for configuration.
* React for report UI only if needed.  
* Vite for building the report frontend.  
* Tailwind CSS for report styling.  
* Recharts or lightweight SVG-based charts.  
* Vitest for testing.  
* ESLint and Prettier.

Keep dependencies minimal.

Use strict TypeScript settings.

Ensure compatibility with Linux, macOS, and Windows wherever possible.

---

# **3\. Product Architecture**

Design the project as a modular monorepo.

Suggested structure:

git-story/ ├── packages/ │ ├── core/ │ │ ├── src/ │ │ │ ├── git/ │ │ │ ├── analyzers/ │ │ │ ├── metrics/ │ │ │ ├── contributors/ │ │ │ ├── timeline/ │ │ │ └── index.ts │ │ └── package.json │ │ │ ├── cli/ │ │ ├── src/ │ │ │ ├── commands/ │ │ │ ├── output/ │ │ │ └── index.ts │ │ └── package.json │ │ │ ├── renderer/ │ │ ├── src/ │ │ │ ├── components/ │ │ │ ├── charts/ │ │ │ ├── templates/ │ │ │ └── index.ts │ │ └── package.json │ │ │ └── github-action/ │ ├── src/ │ ├── action.yml │ └── package.json │ ├── examples/ │ └── github-actions/ ├── docs/ ├── tests/ ├── package.json ├── pnpm-workspace.yaml ├── tsconfig.json ├── README.md ├── LICENSE └── .github/

You may improve this architecture if you find a better design.

Keep the core analysis engine independent from the CLI and GitHub Actions integrations.

Avoid unnecessary abstraction.

---

# **4\. Core Git Analysis Engine**

This is the most important part of the project.

Git Story should analyze the local Git repository.

Support:

* Public repositories.  
* Private repositories.  
* Local repositories.  
* Shallow clones, with clear limitations.  
* Multiple branches.  
* Custom time ranges.  
* Large repositories.

The tool should work directly with the local `.git` database through Git commands.

It must not require GitHub API authentication for ordinary local analysis.

Collect the following information:

## **Commit Analytics**

* Total commits.  
* Commits during selected period.  
* Commits per day.  
* Commits per week.  
* Commits per month.  
* First commit.  
* Latest commit.  
* Average commits per active day.  
* Longest period of continuous commit activity.  
* Commit activity trends.

## **Contributor Analytics**

* Unique contributors.  
* Commits per contributor.  
* Most active contributors.  
* Contributor activity over time.  
* First contribution.  
* Latest contribution.  
* Contribution distribution.

Support contributor identity mapping through email aliases and an optional configuration file.

Do not assume that Git author names always represent unique people.

## **File Analytics**

* Most frequently modified files.  
* Most frequently modified directories.  
* Files created.  
* Files deleted.  
* Files modified.  
* Change frequency.  
* Most active project directories.  
* File extension distribution.

## **Development Analytics**

* Most active days.  
* Most active weeks.  
* Most active months.  
* Development activity by hour.  
* Commit message category distribution.  
* Branch activity.  
* Merge activity.  
* Repository growth trends.

## **Milestone Detection**

Detect meaningful events such as:

* First commit.  
* First release tag.  
* Major dependency additions.  
* Significant file additions.  
* Large refactoring periods.  
* New contributor appearances.  
* Major changes to project structure.

Be careful not to invent milestones or claim that a feature was completed just from a commit message.

---

# **5\. Timeframe Support**

Support the following timeframe options:

* Last 7 days.  
* Last 30 days.  
* Last 90 days.  
* Last month.  
* Last 3 months.  
* Last 6 months.  
* This year.  
* Last year.  
* All time.  
* Custom date range.

CLI examples:

git-story \--period 7d

git-story \--period 30d

git-story \--period 90d

git-story \--period last-month

git-story \--period this-year

git-story \--since 2026-01-01 \--until 2026-12-01

Important:

* Use actual calendar boundaries for last-month and this-year.  
* Handle timezone considerations consistently.  
* Document whether the end date is inclusive or exclusive.  
* Allow a configurable timezone.  
* Ensure consistent results across local and GitHub Actions environments.

---

# **6\. CLI Experience**

The CLI should be extremely simple and visually appealing.

Commands:

## **Generate report**

git-story

Generates a report for the current repository.

## **Specify timeframe**

git-story generate \--period 30d

## **HTML report**

git-story generate \--format html

## **SVG export**

git-story generate \--format svg

## **JSON export**

git-story generate \--format json

## **Custom output**

git-story generate \--output ./reports/monthly.html

## **Branch analysis**

git-story generate \--branch main

## **Custom date range**

git-story generate \--since 2026-01-01 \--until 2026-03-01

## **Interactive initialization**

git-story init

This should guide users through:

* Project detection.  
* Default report format.  
* Default timeframe.  
* Timezone.  
* Contributor aliases.  
* GitHub Actions setup.

## **GitHub Actions initialization**

git-story init \--github-actions

Automatically create a sample GitHub Actions workflow.

## **Configuration**

Support a git-story.config.ts or git-story.config.json file.

Example:

{ "period": "last-month", "timezone": "UTC", "format": "html", "output": "./git-story-report.html", "branch": "main", "contributors": { "aliases": {} }, "privacy": { "anonymizeContributors": false, "excludeCommitMessages": false } }

Validate configuration and provide useful errors.

---

# **7\. Beautiful HTML Report**

This is a major differentiating feature.

The generated report should be a self-contained HTML file that can be opened in any modern browser.

Do not require users to deploy a web application.

Design a polished dashboard with:

## **Report Header**

* Repository name.  
* Reporting period.  
* Generation date.  
* Total contributors.  
* Total commits.

## **Overview Cards**

* Total commits.  
* Active contributors.  
* Active days.  
* Files changed.  
* New files.  
* Deleted files.

## **Activity Heatmap**

Create a GitHub-style contribution heatmap.

Show daily commit activity using different intensity levels.

## **Commit Timeline**

Interactive timeline showing activity throughout the reporting period.

## **Contributor Leaderboard**

Show:

* Contributor name.  
* Commit count.  
* Activity percentage.  
* Contribution timeline.

## **Top Changed Files**

Show the files and folders with the highest modification frequency.

## **Development Trends**

Include charts for:

* Daily commits.  
* Weekly activity.  
* Monthly activity.  
* Contributor activity.  
* File extension distribution.

## **Project Milestones**

Show detected project milestones chronologically.

## **Design Requirements**

The report should look like a modern premium developer analytics dashboard.

Visual direction:

* Dark-first design.  
* Beautiful typography.  
* Subtle gradients.  
* Clean spacing.  
* Rounded cards.  
* Minimal visual clutter.  
* Professional charts.  
* Responsive layout.  
* Light and dark theme support.

Use a design aesthetic inspired by Linear, Vercel, and modern developer dashboards.

Avoid making the report look like a generic admin template.

Include a way to export the report as an SVG or PNG image where technically practical.

Make sure HTML reports work offline.

Do not load external scripts, fonts, or analytics trackers by default.

---

# **8\. Repository Wrapped**

Build a special report mode titled with the repository name followed by Wrapped.

Command:

git-story wrapped \--period this-year

This should create an engaging, visually impressive report summarizing the project's development journey.

Include:

* Total commits.  
* Most active month.  
* Most active day.  
* Most active contributor.  
* Most changed file.  
* Longest commit activity streak.  
* Most active project directory.  
* Project milestones.  
* Development activity graph.  
* Year-over-year comparison when sufficient history exists.

Create a shareable visual report suitable for LinkedIn, X, Reddit, and GitHub README files.

Do not fabricate achievements or misleading statistics.

Clearly explain that commit-based activity is not equivalent to coding time or individual productivity.

---

# **9\. GitHub Actions Integration**

This is a first-class feature, not an afterthought.

Users should be able to generate reports automatically on a schedule.

Support:

* Monthly reports.  
* Weekly reports.  
* Daily reports.  
* Manual workflow dispatch.  
* Custom cron schedules.  
* Custom reporting periods.

Create a GitHub Action with a proper action.yml.

Example user workflow:

name: Git Story

on: schedule:

```
- cron: "0 0 1 * *"
```

workflow\_dispatch: inputs: period: description: "Reporting timeframe" required: false default: "last-month"

permissions: contents: read

jobs: generate: runs-on: ubuntu-latest

```
steps:
  - name: Checkout repository
    uses: actions/checkout@v4
    with:
      fetch-depth: 0

  - name: Generate Git Story
    uses: YOUR_GITHUB_USERNAME/git-story@v1
    with:
      period: last-month
      format: html
      output: git-story-report.html

  - name: Upload Git Story report
    uses: actions/upload-artifact@v4
    with:
      name: git-story-report
      path: git-story-report.html
      retention-days: 90
```

This is a reference example. Implement the actual action and input handling.

GitHub Action inputs should include:

* period.  
* since.  
* until.  
* branch.  
* format.  
* output.  
* timezone.  
* anonymize-contributors.

GitHub Action outputs should include:

* total-commits.  
* total-contributors.  
* active-days.  
* report-path.

Important implementation requirements:

1. Support private repositories through the repository checkout mechanism.  
2. Do not require GitHub API authentication for ordinary Git analysis.  
3. Fetch complete Git history when necessary.  
4. Do not expose private repository information in logs.  
5. Respect GitHub Actions permissions.  
6. Use GitHub Actions artifacts as the default report destination.  
7. Document custom cron scheduling.  
8. Support manual workflow dispatch.  
9. Provide useful error messages.  
10. Pin third-party GitHub Actions to secure versions or commit SHAs in production examples.

The generated report should not automatically be committed back to the source repository.

Provide optional support for publishing to a dedicated reports branch, but make it explicitly opt-in.

---

# **10\. Privacy and Security**

Privacy is a major selling point.

Implement these principles:

* Local-first architecture.  
* No mandatory cloud account.  
* No external data uploads.  
* No source code uploads.  
* No telemetry by default.  
* No secret or credential collection.  
* No automatic GitHub API access.  
* No hidden network requests.

For private repositories, all ordinary analysis should happen on the local machine or GitHub Actions runner.

Allow users to:

* Anonymize contributor names.  
* Exclude commit messages.  
* Exclude sensitive paths.  
* Exclude specific contributors.  
* Exclude specific branches.

Ensure reports do not accidentally expose sensitive information.

Add security tests for path handling and command execution.

Never build shell commands using unsanitized user-provided strings.

---

# **11\. Performance**

Git Story should handle both small and large repositories.

Requirements:

* Efficient Git log parsing.  
* Avoid unnecessary Git subprocess calls.  
* Stream large histories where practical.  
* Cache intermediate results when appropriate.  
* Avoid loading entire source files.  
* Analyze Git metadata rather than reading all source code.  
* Provide progress indicators for large repositories.

Benchmark against repositories with:

* 1,000 commits.  
* 10,000 commits.  
* 100,000 commits.

Do not sacrifice correctness for performance.

---

# **12\. Testing**

Create meaningful automated tests.

Test:

* Commit parsing.  
* Contributor detection.  
* Email alias mapping.  
* Date filtering.  
* Timezone boundaries.  
* Branch filtering.  
* Merge commit handling.  
* Shallow repository behavior.  
* Empty repositories.  
* Private repository scenarios.  
* Large histories.  
* HTML report generation.  
* SVG generation.  
* GitHub Actions input validation.  
* GitHub Actions output generation.  
* Privacy settings.

Create temporary Git repositories for integration tests.

Do not depend on real GitHub repositories for ordinary unit tests.

---

# **13\. Documentation**

Write an excellent README.md.

It should include:

1. Product introduction.  
2. Attractive introductory banner.  
3. Example report screenshots or visual previews.  
4. Features.  
5. Installation.  
6. CLI usage.  
7. Supported timeframes.  
8. GitHub Actions setup.  
9. Private repository support.  
10. Configuration.  
11. Privacy guarantees.  
12. Output formats.  
13. Performance considerations.  
14. Troubleshooting.  
15. Contribution guide.  
16. License.

Include practical examples that developers can copy and use immediately.

Create separate documentation for GitHub Actions.

Add a few realistic sample reports.

---

# **14\. Future-Proof Architecture**

Keep the codebase extensible for future functionality:

* GitLab CI integration.  
* Bitbucket Pipelines integration.  
* Multi-repository analytics.  
* GitHub repository comparison.  
* Git Story web dashboard.  
* Team analytics.  
* Release timeline.  
* GitHub README badges.  
* Scheduled report publishing.  
* AI-generated project summaries as an optional feature.

Do not implement all future features in the MVP.

Build clean extension points without overengineering.

---

# **15\. MVP Priorities**

Build in this order:

**Phase 1: Core Engine**

* Git repository detection.  
* Commit parsing.  
* Contributor analytics.  
* File analytics.  
* Timeframe filtering.

**Phase 2: CLI**

* Basic CLI.  
* Interactive initialization.  
* Configuration support.  
* Beautiful terminal output.

**Phase 3: Reports**

* Self-contained HTML reports.  
* Activity heatmaps.  
* Contributor charts.  
* Commit timeline.  
* SVG export.

**Phase 4: GitHub Actions**

* GitHub Action.  
* Monthly scheduling.  
* Weekly scheduling.  
* Manual triggers.  
* Artifact uploads.

**Phase 5: Repository Wrapped**

* Annual summaries.  
* Shareable reports.  
* Visual storytelling.

Do not skip foundational functionality to build flashy features.

---

# **16\. Code Quality Requirements**

Follow these rules:

* Production-quality TypeScript.  
* Strict type safety.  
* No unnecessary any types.  
* Modular architecture.  
* Reusable functions.  
* Meaningful naming.  
* Proper error handling.  
* No fake implementations.  
* No placeholder functions presented as complete.  
* No hardcoded demo data in actual reports.  
* No unnecessary dependencies.  
* Proper package exports.  
* Correct npm package metadata.  
* Cross-platform compatibility.  
* Automated tests.  
* Build verification.

Use conventional commits.

Include an appropriate open-source license.

---

# **17\. Expected Final Deliverables**

At the end, I expect:

1. A working npm package.  
2. A working CLI.  
3. A functional Git analysis engine.  
4. Beautiful HTML report generation.  
5. SVG export.  
6. Repository Wrapped mode.
7. Working GitHub Action.  
8. Monthly, weekly, and custom scheduling examples.  
9. Private repository support.  
10. Complete README.  
11. Documentation.  
12. Automated tests.  
13. Sample reports.  
14. npm publishing instructions.  
15. GitHub repository setup instructions.

---

# **18\. How You Should Work**

Before writing code:

1. Inspect the existing workspace.  
2. Determine whether a project already exists.  
3. Create an implementation plan.  
4. Establish the package architecture.  
5. Identify technical risks.

Then implement the project in phases.

After each phase:

* Run the tests.  
* Run TypeScript checks.  
* Fix issues.  
* Verify the build.  
* Update documentation.

Do not stop after generating a plan or scaffolding folders.

Actually implement the working application.

If something is technically impossible or has limitations, explain them rather than pretending the feature works.

Make reasonable technical decisions without constantly asking me for approval.

At the end, provide:

* What was implemented.  
* Project architecture.  
* Commands to run locally.  
* How to test the GitHub Action.  
* How to publish to npm.  
* Any remaining limitations.

**Final product vision:**

Git Story should become the go-to open-source tool for turning Git history into beautiful development stories.

It should be easy enough for a beginner to install, powerful enough for experienced developers, and visually impressive enough that people naturally share their reports online.

