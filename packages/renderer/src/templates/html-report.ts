import type { CommitCategory, GitStoryReport } from '@git-story/core';
import { escapeHtml, formatDelta, formatNumber, safeJsonForScript } from '../escape.js';
import {
  getExtensionColor,
  renderBarChartSvg,
  renderDonutSvg,
  renderGrowthAreaSvg,
  renderHeatmapSvg,
  renderSparklineSvg,
  renderSvgReport,
  toDailyBars,
  toHourlyBars,
  toMonthlyBars,
  toWeekdayBars,
  toWeeklyBars,
} from '../charts/svg.js';
import { REPORT_CSS } from './styles.js';
import { REPORT_CLIENT_SCRIPT } from './client-script.js';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function badgeClass(category: CommitCategory): string {
  if (category === 'feat') return 'badge badge-feat';
  if (category === 'fix') return 'badge badge-fix';
  if (category === 'docs') return 'badge badge-docs';
  if (category === 'refactor') return 'badge badge-refactor';
  return 'badge';
}

/**
 * Renders a completely self-contained, offline-capable HTML analytics dashboard.
 * Makes zero external network requests (no CDNs, fonts, trackers, or API calls).
 */
export function renderHtmlReport(report: GitStoryReport): string {
  const repoName = escapeHtml(report.repository.name);
  const periodLabel = escapeHtml(report.timeRange.label);
  const exportSvg = renderSvgReport(report);
  const safeBaseName = report.repository.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'repo';

  const trendHtml =
    report.commits.trendDeltaPercent !== null
      ? `<span class="${report.commits.trendDeltaPercent >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(report.commits.trendDeltaPercent)}</span> vs previous window`
      : `${formatNumber(report.commits.averagePerActiveDay)} avg / active day`;

  const warningsHtml = report.warnings
    .map((w) => `<div class="banner">⚠ ${escapeHtml(w)}</div>`)
    .join('');

  const contributorRows = report.contributors.topContributors
    .map((c) => {
      const spark = renderSparklineSvg(c.monthlyTimeline.map((m) => m.commits));
      return `<tr>
        <td>
          <div class="contrib-cell">
            <span class="avatar">${escapeHtml(initials(c.name))}</span>
            <div>
              <strong>${escapeHtml(c.name)}</strong>
              ${c.email ? `<span class="contrib-email mono">${escapeHtml(c.email)}</span>` : ''}
            </div>
          </div>
        </td>
        <td class="num"><strong>${formatNumber(c.commits)}</strong></td>
        <td class="num">${c.percentage.toFixed(1)}%</td>
        <td style="min-width:110px">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, c.percentage)}%"></div></div>
        </td>
        <td class="num">${formatNumber(c.activeDays)}</td>
        <td>${spark}</td>
        <td class="mono" style="font-size:11.5px;color:var(--text-secondary)">${escapeHtml(c.latestContributionDate)}</td>
      </tr>`;
    })
    .join('');

  const topFileRows = report.files.topFiles
    .slice(0, 12)
    .map(
      (f) => `<tr>
        <td class="path-cell mono" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</td>
        <td class="num"><strong>${formatNumber(f.commits)}</strong></td>
        <td class="num" style="color:var(--positive)">+${formatNumber(f.additions)}</td>
        <td class="num" style="color:var(--negative)">-${formatNumber(f.deletions)}</td>
      </tr>`,
    )
    .join('');

  const topDirRows = report.files.topDirectories
    .slice(0, 12)
    .map(
      (d) => `<tr>
        <td class="path-cell mono" title="${escapeHtml(d.directory)}">${escapeHtml(d.directory)}</td>
        <td class="num"><strong>${formatNumber(d.commits)}</strong></td>
        <td class="num">${formatNumber(d.filesCount)}</td>
        <td class="num" style="color:var(--text-secondary)">+${formatNumber(d.additions)} / -${formatNumber(d.deletions)}</td>
      </tr>`,
    )
    .join('');

  const extLegend = report.files.extensions
    .slice(0, 7)
    .map(
      (e, idx) => `<div class="ext-row">
        <span class="ext-name">
          <span class="ext-swatch" style="background:${getExtensionColor(idx)}"></span>
          <span class="mono">${escapeHtml(e.extension)}</span>
        </span>
        <span style="color:var(--text-secondary)">${formatNumber(e.filesCount)} (${e.percentage.toFixed(1)}%)</span>
      </div>`,
    )
    .join('');

  const categoryEntries = (Object.entries(report.commits.byCategory) as Array<[CommitCategory, number]>)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const categoryBars = renderBarChartSvg(
    categoryEntries.map(([cat, count]) => ({
      label: cat,
      value: count,
      tooltip: `${cat}: ${count} commits`,
    })),
    { color: '#34d399', height: 190, showEvery: 1, ariaLabel: 'Commit message categories' },
  );

  const milestoneHtml =
    report.milestones.length > 0
      ? report.milestones
          .map(
            (m) => `<div class="milestone-item">
          <span class="milestone-dot ${escapeHtml(m.type)}"></span>
          <div class="milestone-head">
            <span class="milestone-title">${escapeHtml(m.title)}</span>
            <span class="milestone-date mono">${escapeHtml(m.date)}</span>
          </div>
          <div class="milestone-desc">${escapeHtml(m.description)}</div>
        </div>`,
          )
          .join('')
      : `<p class="card-subtitle">No notable milestones detected in this timeframe.</p>`;

  const commitRows = report.commits.recentCommits
    .slice(0, 60)
    .map((c) => {
      const searchBlob = `${c.shortHash} ${c.authorName} ${c.subject} ${c.date}`;
      return `<tr data-commit-row data-category="${escapeHtml(c.category)}" data-search="${escapeHtml(searchBlob)}">
        <td class="mono" style="color:var(--accent-2);font-size:12px">${escapeHtml(c.shortHash)}</td>
        <td><span class="${badgeClass(c.category)}">${escapeHtml(c.category)}</span></td>
        <td style="max-width:420px">${escapeHtml(c.subject)}</td>
        <td style="color:var(--text-secondary)">${escapeHtml(c.authorName)}</td>
        <td class="num mono" style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(c.date)}</td>
      </tr>`;
    })
    .join('');

  const categoryOptions = ['all', ...categoryEntries.map(([cat]) => cat)]
    .map((cat) => `<option value="${escapeHtml(cat)}">${cat === 'all' ? 'All categories' : escapeHtml(cat)}</option>`)
    .join('');

  const rangeBounds =
    report.timeRange.sinceDate && report.timeRange.untilDate
      ? `${report.timeRange.sinceDate} → ${report.timeRange.untilDate}`
      : 'Full repository history';

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${repoName} · Git Story Report</title>
  <style>${REPORT_CSS}</style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <div>
        <div class="brand-eyebrow"><span class="brand-dot"></span>Git Story · Local Analytics</div>
        <h1 class="repo-title">${repoName}</h1>
        <div class="header-meta">
          <span class="pill">${periodLabel}</span>
          <span class="pill mono">${escapeHtml(rangeBounds)}</span>
          <span class="pill mono">branch: ${escapeHtml(report.repository.analyzedBranch)}</span>
          <span class="pill mono">tz: ${escapeHtml(report.timeRange.timezone)}</span>
          ${report.privacy.anonymizeContributors ? '<span class="pill">Anonymized</span>' : ''}
        </div>
      </div>
      <div class="actions">
        <button class="btn" id="theme-toggle" type="button">Light mode</button>
        <button class="btn" id="export-svg" data-filename="${safeBaseName}-git-story.svg" type="button">Export SVG</button>
        <button class="btn btn-primary" id="export-png" data-filename="${safeBaseName}-git-story.png" type="button">Export PNG</button>
      </div>
    </header>

    ${warningsHtml}

    <section class="kpi-grid" aria-label="Overview metrics">
      <div class="kpi-card">
        <div class="kpi-label">Total Commits</div>
        <div class="kpi-value">${formatNumber(report.commits.totalInPeriod)}</div>
        <div class="kpi-sub">${trendHtml}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Contributors</div>
        <div class="kpi-value">${formatNumber(report.contributors.totalUnique)}</div>
        <div class="kpi-sub">${formatNumber(report.commits.mergeCommits)} merge commits</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Days</div>
        <div class="kpi-value">${formatNumber(report.commits.activeDays)}</div>
        <div class="kpi-sub">Longest streak: ${report.commits.streak.longestDays}d</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Files Changed</div>
        <div class="kpi-value">${formatNumber(report.files.totalFilesChanged)}</div>
        <div class="kpi-sub">+${formatNumber(report.files.totalAdditions)} / -${formatNumber(report.files.totalDeletions)} lines</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">New Files</div>
        <div class="kpi-value" style="color:var(--positive)">${formatNumber(report.files.filesCreated)}</div>
        <div class="kpi-sub">${formatNumber(report.files.filesModified)} modified events</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Deleted Files</div>
        <div class="kpi-value" style="color:var(--negative)">${formatNumber(report.files.filesDeleted)}</div>
        <div class="kpi-sub">${report.repository.tagsCount} tags in repo</div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Contribution Heatmap</h2>
          <p class="card-subtitle">Daily commit intensity across the reporting window (${escapeHtml(report.timeRange.boundaryNote)})</p>
        </div>
        <div class="heatmap-legend">
          <span>Less</span>
          <span class="legend-box hm-l0"></span>
          <span class="legend-box hm-l1"></span>
          <span class="legend-box hm-l2"></span>
          <span class="legend-box hm-l3"></span>
          <span class="legend-box hm-l4"></span>
          <span>More</span>
        </div>
      </div>
      <div class="chart-scroll">
        ${renderHeatmapSvg(report.commits.perDay, report.timeRange.untilDate)}
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Development Trends</h2>
            <p class="card-subtitle">Switch between daily, weekly, and monthly commit volume</p>
          </div>
          <div class="tabs" data-tab-group="trends">
            <button class="tab-btn active" data-tab-target="daily" type="button">Daily</button>
            <button class="tab-btn" data-tab-target="weekly" type="button">Weekly</button>
            <button class="tab-btn" data-tab-target="monthly" type="button">Monthly</button>
          </div>
        </div>
        <div class="tab-panel active" data-tab-panel-group="trends" data-tab-panel="daily">
          ${renderBarChartSvg(toDailyBars(report.commits.perDay.slice(-60)), { color: '#8b5cf6', ariaLabel: 'Daily commits chart' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="trends" data-tab-panel="weekly">
          ${renderBarChartSvg(toWeeklyBars(report.commits.perWeek.slice(-40)), { color: '#38bdf8', ariaLabel: 'Weekly commits chart' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="trends" data-tab-panel="monthly">
          ${renderBarChartSvg(toMonthlyBars(report.commits.perMonth.slice(-24)), { color: '#a78bfa', ariaLabel: 'Monthly commits chart' })}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Cumulative Growth</h2>
            <p class="card-subtitle">Accumulated commits recorded over the selected period</p>
          </div>
        </div>
        ${renderGrowthAreaSvg(report.growth)}
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Activity Rhythm</h2>
            <p class="card-subtitle">Commit distribution by hour (${escapeHtml(report.timeRange.timezone)}) and weekday</p>
          </div>
          <div class="tabs" data-tab-group="rhythm">
            <button class="tab-btn active" data-tab-target="hour" type="button">By Hour</button>
            <button class="tab-btn" data-tab-target="weekday" type="button">By Weekday</button>
          </div>
        </div>
        <div class="tab-panel active" data-tab-panel-group="rhythm" data-tab-panel="hour">
          ${renderBarChartSvg(toHourlyBars(report.commits.byHour), { color: '#38bdf8', height: 190, showEvery: 3, ariaLabel: 'Commits by hour' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="rhythm" data-tab-panel="weekday">
          ${renderBarChartSvg(toWeekdayBars(report.commits.byWeekday), { color: '#8b5cf6', height: 190, showEvery: 1, ariaLabel: 'Commits by weekday' })}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">File Extension Distribution</h2>
            <p class="card-subtitle">Unique files touched grouped by extension</p>
          </div>
        </div>
        <div class="donut-layout">
          ${renderDonutSvg(report.files.extensions)}
          <div class="ext-legend">${extLegend || '<p class="card-subtitle">No file changes recorded.</p>'}</div>
        </div>
      </section>
    </div>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Contributor Leaderboard</h2>
          <p class="card-subtitle">Showing top ${report.contributors.topContributors.length} of ${report.contributors.totalUnique} unique contributors (email aliases merged)</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Contributor</th>
              <th class="num">Commits</th>
              <th class="num">Share</th>
              <th>Distribution</th>
              <th class="num">Active Days</th>
              <th>Activity Trend</th>
              <th>Latest</th>
            </tr>
          </thead>
          <tbody>
            ${contributorRows || '<tr><td colspan="7" style="color:var(--text-muted)">No contributor activity in this period.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Most Changed Files</h2>
            <p class="card-subtitle">Highest commit frequency and line churn</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th class="num">Commits</th>
                <th class="num">+Added</th>
                <th class="num">-Removed</th>
              </tr>
            </thead>
            <tbody>
              ${topFileRows || '<tr><td colspan="4" style="color:var(--text-muted)">No file changes recorded.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Most Active Directories</h2>
            <p class="card-subtitle">Directories with the most commits touching their files</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Directory</th>
                <th class="num">Commits</th>
                <th class="num">Files</th>
                <th class="num">Churn</th>
              </tr>
            </thead>
            <tbody>
              ${topDirRows || '<tr><td colspan="4" style="color:var(--text-muted)">No directories recorded.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Project Milestones</h2>
            <p class="card-subtitle">Factual events detected from Git history and tags</p>
          </div>
        </div>
        <div class="timeline">${milestoneHtml}</div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Commit Message Categories</h2>
            <p class="card-subtitle">Grouped by conventional commit prefixes where present</p>
          </div>
        </div>
        ${categoryBars}
      </section>
    </div>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Commit Timeline</h2>
          <p class="card-subtitle">Latest commits in the reporting window · <span id="commit-filter-count">${Math.min(60, report.commits.recentCommits.length)} of ${Math.min(60, report.commits.recentCommits.length)} shown</span></p>
        </div>
      </div>
      <div class="filter-bar">
        <input class="input" id="commit-search" type="search" placeholder="Search by hash, author, message, or date…"/>
        <select class="select" id="commit-category-filter" aria-label="Filter commits by category">
          ${categoryOptions}
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Hash</th>
              <th>Type</th>
              <th>Subject</th>
              <th>Author</th>
              <th class="num">Date</th>
            </tr>
          </thead>
          <tbody>
            ${commitRows || '<tr><td colspan="5" style="color:var(--text-muted)">No commits found in this period.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>

    <footer class="footer">
      <span>Generated locally on ${escapeHtml(report.generatedAt.slice(0, 19).replace('T', ' '))} UTC · Zero network requests · Works offline</span>
      <span>${escapeHtml(report.wrapped.disclaimer)}</span>
    </footer>
  </div>

  <div id="gs-tooltip" role="tooltip"></div>
  <script type="text/plain" id="gs-export-svg">${escapeHtml(exportSvg)}</script>
  <script type="application/json" id="gs-report-data">${safeJsonForScript({
    schemaVersion: report.schemaVersion,
    repository: report.repository.name,
    period: report.timeRange.label,
    totalCommits: report.commits.totalInPeriod,
    totalContributors: report.contributors.totalUnique,
  })}</script>
  <script>${REPORT_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
