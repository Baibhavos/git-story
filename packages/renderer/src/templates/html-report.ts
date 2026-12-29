import type { CommitCategory, GitStoryReport } from '@baibhav.kumar/git-story-core';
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
import { renderBrandCreditHtml, renderBrandLogoHtml } from '../branding.js';

const ICON_ALERT = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>`;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function tagClass(category: CommitCategory): string {
  if (category === 'feat') return 'tag tag-feat';
  if (category === 'fix') return 'tag tag-fix';
  if (category === 'docs') return 'tag tag-docs';
  return 'tag';
}

/**
 * Renders a completely self-contained, offline-capable HTML analytics dashboard.
 * Makes zero external network requests (no CDNs, fonts, trackers, or API calls).
 */
export function renderHtmlReport(report: GitStoryReport): string {
  const repoName = escapeHtml(report.repository.name);
  const periodLabel = escapeHtml(report.timeRange.label);
  const exportSvg = renderSvgReport(report);
  const safeBaseName =
    report.repository.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'repo';

  const trendHtml =
    report.commits.trendDeltaPercent !== null
      ? `<span class="${report.commits.trendDeltaPercent >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(report.commits.trendDeltaPercent)}</span> vs prior period`
      : `${formatNumber(report.commits.averagePerActiveDay)} avg per active day`;

  const warningsHtml = report.warnings
    .map((w) => `<div class="banner">${ICON_ALERT}<span>${escapeHtml(w)}</span></div>`)
    .join('');

  const contributorRows = report.contributors.topContributors
    .map((c) => {
      const spark = renderSparklineSvg(c.monthlyTimeline.map((m) => m.commits));
      return `<tr>
        <td>
          <div class="contrib-cell">
            <span class="avatar">${escapeHtml(initials(c.name))}</span>
            <div>
              <span class="contrib-name">${escapeHtml(c.name)}</span>
              ${c.email ? `<span class="contrib-email mono">${escapeHtml(c.email)}</span>` : ''}
            </div>
          </div>
        </td>
        <td class="num mono">${formatNumber(c.commits)}</td>
        <td class="num mono" style="color:var(--text-secondary)">${c.percentage.toFixed(1)}%</td>
        <td style="min-width:6.5rem;padding-left:0.75rem">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, c.percentage)}%"></div></div>
        </td>
        <td class="num mono">${formatNumber(c.activeDays)}</td>
        <td style="padding-left:0.75rem">${spark}</td>
        <td class="num"><span class="ledger-tag">${escapeHtml(c.latestContributionDate)}</span></td>
      </tr>`;
    })
    .join('');

  const topFileRows = report.files.topFiles
    .slice(0, 12)
    .map(
      (f) => `<tr>
        <td class="path-cell mono" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</td>
        <td class="num mono">${formatNumber(f.commits)}</td>
        <td class="num mono" style="color:var(--positive)">+${formatNumber(f.additions)}</td>
        <td class="num mono" style="color:var(--negative)">-${formatNumber(f.deletions)}</td>
      </tr>`,
    )
    .join('');

  const topDirRows = report.files.topDirectories
    .slice(0, 10)
    .map(
      (d) => `<tr>
        <td class="path-cell mono" title="${escapeHtml(d.directory)}">${escapeHtml(d.directory)}</td>
        <td class="num mono">${formatNumber(d.commits)}</td>
        <td class="num mono" style="color:var(--text-secondary)">${formatNumber(d.filesCount)}</td>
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
        <span class="mono" style="color:var(--text-secondary)">${formatNumber(e.filesCount)} · ${e.percentage.toFixed(1)}%</span>
      </div>`,
    )
    .join('');

  const categoryEntries = (
    Object.entries(report.commits.byCategory) as Array<[CommitCategory, number]>
  )
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const categoryBars = renderBarChartSvg(
    categoryEntries.map(([cat, count]) => ({
      label: cat,
      value: count,
      tooltip: `${cat}: ${count} commits`,
    })),
    { height: 220, showEvery: 1, ariaLabel: 'Commit message categories' },
  );

  const milestoneHtml =
    report.milestones.length > 0
      ? report.milestones
          .map(
            (m) => `<div class="milestone-item">
          <span class="milestone-dot ${escapeHtml(m.type)}"></span>
          <div class="milestone-head">
            <span class="milestone-title">${escapeHtml(m.title)}</span>
            <span class="ledger-tag">${escapeHtml(m.date)}</span>
            ${m.commitHash ? `<span class="ledger-tag">${escapeHtml(m.commitHash)}</span>` : ''}
          </div>
          <div class="milestone-desc">${escapeHtml(m.description)}</div>
        </div>`,
          )
          .join('')
      : `<p class="card-subtitle">No notable milestones detected in this period</p>`;

  const commitRows = report.commits.recentCommits
    .slice(0, 60)
    .map((c) => {
      const searchBlob = `${c.shortHash} ${c.authorName} ${c.subject} ${c.date}`;
      return `<tr data-commit-row data-category="${escapeHtml(c.category)}" data-search="${escapeHtml(searchBlob)}">
        <td><span class="ledger-tag">${escapeHtml(c.shortHash)}</span></td>
        <td><span class="${tagClass(c.category)}">${escapeHtml(c.category)}</span></td>
        <td style="max-width:27.5rem">${escapeHtml(c.subject)}</td>
        <td style="color:var(--text-secondary)">${escapeHtml(c.authorName)}</td>
        <td class="num"><span class="ledger-tag">${escapeHtml(c.date)}</span></td>
      </tr>`;
    })
    .join('');

  const categoryOptions = ['all', ...categoryEntries.map(([cat]) => cat)]
    .map(
      (cat) =>
        `<option value="${escapeHtml(cat)}">${cat === 'all' ? 'All types' : escapeHtml(cat)}</option>`,
    )
    .join('');

  const rangeBounds =
    report.timeRange.sinceDate && report.timeRange.untilDate
      ? `${report.timeRange.sinceDate} to ${report.timeRange.untilDate}`
      : 'Full repository history';

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${repoName} · Git Story</title>
  <style>${REPORT_CSS}</style>
</head>
<body>
  <div class="container">
    <header class="topbar enter">
      <div>
        <div class="brand-row">${renderBrandLogoHtml()}<span>Git Story</span></div>
        <h1 class="repo-title">${repoName}</h1>
        <div class="header-meta">
          <span class="meta-item">${periodLabel}</span>
          <span class="meta-sep" aria-hidden="true">/</span>
          <span class="ledger-tag">${escapeHtml(rangeBounds)}</span>
          <span class="ledger-tag">${escapeHtml(report.repository.analyzedBranch)}</span>
          <span class="meta-item mono">${escapeHtml(report.timeRange.timezone)}</span>
          ${report.privacy.anonymizeContributors ? '<span class="meta-sep" aria-hidden="true">/</span><span class="meta-item">Anonymized</span>' : ''}
        </div>
      </div>
      <div class="actions">
        <button class="btn" id="theme-toggle" type="button">Light mode</button>
        <button class="btn" id="share-svg" data-filename="${safeBaseName}-git-story.svg" type="button">Share SVG</button>
        <button class="btn" id="export-svg" data-filename="${safeBaseName}-git-story.svg" type="button">Export SVG</button>
        <button class="btn btn-primary" id="export-png" data-filename="${safeBaseName}-git-story.png" type="button">Export PNG</button>
        <span class="header-share-status" id="share-status" role="status" aria-live="polite"></span>
      </div>
    </header>

    ${warningsHtml}

    <section class="kpi-grid enter enter-d1" aria-label="Overview metrics">
      <div class="kpi-card">
        <div class="kpi-label">Commits</div>
        <div class="kpi-value">${formatNumber(report.commits.totalInPeriod)}</div>
        <div class="kpi-sub">${trendHtml}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Contributors</div>
        <div class="kpi-value">${formatNumber(report.contributors.totalUnique)}</div>
        <div class="kpi-sub">${formatNumber(report.commits.mergeCommits)} merge commits</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active days</div>
        <div class="kpi-value">${formatNumber(report.commits.activeDays)}</div>
        <div class="kpi-sub">Longest streak: ${report.commits.streak.longestDays} days</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Files changed</div>
        <div class="kpi-value">${formatNumber(report.files.totalFilesChanged)}</div>
        <div class="kpi-sub">+${formatNumber(report.files.totalAdditions)} / -${formatNumber(report.files.totalDeletions)} lines</div>
      </div>
    </section>

    <div class="summary-strip enter enter-d1">
      <span class="summary-pair"><span>New files</span><strong>${formatNumber(report.files.filesCreated)}</strong></span>
      <span class="summary-pair"><span>Deleted files</span><strong>${formatNumber(report.files.filesDeleted)}</strong></span>
      <span class="summary-pair"><span>Modified events</span><strong>${formatNumber(report.files.filesModified)}</strong></span>
      <span class="summary-pair"><span>Tags</span><strong>${formatNumber(report.repository.tagsCount)}</strong></span>
      <span class="summary-pair"><span>Branches</span><strong>${formatNumber(report.repository.totalBranches)}</strong></span>
    </div>

    <section class="card enter enter-d2">
      <div class="card-header">
        <div>
          <h2 class="card-title">Contribution Heatmap</h2>
          <p class="card-subtitle">Daily commit density across the window (${escapeHtml(report.timeRange.boundaryNote)})</p>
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

    <div class="grid-asymmetric enter enter-d3">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Commit activity</h2>
            <p class="card-subtitle">Peak period is marked in the accent color</p>
          </div>
          <div class="tabs" data-tab-group="trends">
            <button class="tab-btn active" data-tab-target="daily" type="button">Daily</button>
            <button class="tab-btn" data-tab-target="weekly" type="button">Weekly</button>
            <button class="tab-btn" data-tab-target="monthly" type="button">Monthly</button>
          </div>
        </div>
        <div class="tab-panel active" data-tab-panel-group="trends" data-tab-panel="daily">
          ${renderBarChartSvg(toDailyBars(report.commits.perDay.slice(-60)), { height: 260, ariaLabel: 'Daily commits chart' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="trends" data-tab-panel="weekly">
          ${renderBarChartSvg(toWeeklyBars(report.commits.perWeek.slice(-40)), { height: 260, ariaLabel: 'Weekly commits chart' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="trends" data-tab-panel="monthly">
          ${renderBarChartSvg(toMonthlyBars(report.commits.perMonth.slice(-24)), { height: 260, ariaLabel: 'Monthly commits chart' })}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Active directories</h2>
            <p class="card-subtitle">Ranked by commits touching their files</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Directory</th>
                <th class="num">Commits</th>
                <th class="num">Files</th>
              </tr>
            </thead>
            <tbody>
              ${topDirRows || '<tr><td colspan="3" style="color:var(--text-muted)">No directories recorded</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <div class="grid-asymmetric">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Cumulative growth</h2>
            <p class="card-subtitle">Total commits recorded over the selected period</p>
          </div>
        </div>
        ${renderGrowthAreaSvg(report.growth)}
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">File extensions</h2>
            <p class="card-subtitle">Unique files touched by extension</p>
          </div>
        </div>
        <div class="donut-layout">
          ${renderDonutSvg(report.files.extensions)}
          <div class="ext-legend">${extLegend || '<p class="card-subtitle">No file changes recorded</p>'}</div>
        </div>
      </section>
    </div>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Contributors</h2>
          <p class="card-subtitle">Top ${report.contributors.topContributors.length} of ${report.contributors.totalUnique} unique contributors with email aliases merged</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Contributor</th>
              <th class="num">Commits</th>
              <th class="num">Share</th>
              <th style="padding-left:0.75rem">Distribution</th>
              <th class="num">Active days</th>
              <th style="padding-left:0.75rem">Trend</th>
              <th class="num">Latest</th>
            </tr>
          </thead>
          <tbody>
            ${contributorRows || '<tr><td colspan="7" style="color:var(--text-muted)">No contributor activity in this period</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>

    <div class="grid-asymmetric">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Most changed files</h2>
            <p class="card-subtitle">Ranked by commit count and line churn</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th class="num">Commits</th>
                <th class="num">Added</th>
                <th class="num">Removed</th>
              </tr>
            </thead>
            <tbody>
              ${topFileRows || '<tr><td colspan="4" style="color:var(--text-muted)">No file changes recorded</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Activity rhythm</h2>
            <p class="card-subtitle">Commit distribution in ${escapeHtml(report.timeRange.timezone)}</p>
          </div>
          <div class="tabs" data-tab-group="rhythm">
            <button class="tab-btn active" data-tab-target="hour" type="button">Hour</button>
            <button class="tab-btn" data-tab-target="weekday" type="button">Weekday</button>
          </div>
        </div>
        <div class="tab-panel active" data-tab-panel-group="rhythm" data-tab-panel="hour">
          ${renderBarChartSvg(toHourlyBars(report.commits.byHour), { height: 220, showEvery: 4, ariaLabel: 'Commits by hour' })}
        </div>
        <div class="tab-panel" data-tab-panel-group="rhythm" data-tab-panel="weekday">
          ${renderBarChartSvg(toWeekdayBars(report.commits.byWeekday), { height: 220, showEvery: 1, ariaLabel: 'Commits by weekday' })}
        </div>
      </section>
    </div>

    <div class="grid-asymmetric">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Milestones</h2>
            <p class="card-subtitle">Events detected from Git history and tags</p>
          </div>
        </div>
        <div class="timeline">${milestoneHtml}</div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Commit prefixes</h2>
            <p class="card-subtitle">Grouped by conventional commit type where present</p>
          </div>
        </div>
        ${categoryBars}
      </section>
    </div>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Commit timeline</h2>
          <p class="card-subtitle">Latest commits in window · <span id="commit-filter-count" class="mono">${Math.min(60, report.commits.recentCommits.length)} of ${Math.min(60, report.commits.recentCommits.length)} shown</span></p>
        </div>
      </div>
      <div class="filter-bar">
        <input class="input" id="commit-search" type="search" placeholder="Search" aria-label="Search commits"/>
        <select class="select" id="commit-category-filter" aria-label="Filter commits by type">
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
            ${commitRows || '<tr><td colspan="5" style="color:var(--text-muted)">No commits found in this period</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>

    <footer class="footer">
      <span>Generated locally on <span class="mono">${escapeHtml(report.generatedAt.slice(0, 19).replace('T', ' '))}</span> UTC · Offline report, no external requests</span>
      <span>${escapeHtml(report.wrapped.disclaimer)}</span>
      ${renderBrandCreditHtml()}
    </footer>
  </div>

  <div id="gs-tooltip" role="tooltip"></div>
  <textarea id="gs-export-svg" hidden>${escapeHtml(exportSvg)}</textarea>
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
