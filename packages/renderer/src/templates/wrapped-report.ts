import type { GitStoryReport } from '@baibhav.kumar/git-story-core';
import { escapeHtml, formatDelta, formatNumber } from '../escape.js';
import { renderBarChartSvg, renderWrappedSvg, toMonthlyBars } from '../charts/svg.js';
import { REPORT_CSS } from './styles.js';
import { REPORT_CLIENT_SCRIPT } from './client-script.js';
import { renderBrandCreditHtml, renderBrandLogoHtml } from '../branding.js';

const ICON_ALERT = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>`;

/**
 * Renders the shareable repository Wrapped report summarizing the project's journey.
 */
export function renderWrappedHtml(report: GitStoryReport): string {
  const w = report.wrapped;
  const repoName = escapeHtml(report.repository.name);
  const safeBaseName =
    report.repository.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'repo';
  const wrappedSvg = renderWrappedSvg(report);

  const highlightsHtml = w.highlights.map((line) => `<li>${escapeHtml(line)}</li>`).join('');

  const milestonesHtml =
    w.milestones.length > 0
      ? w.milestones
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
      : `<p class="card-subtitle">No major milestones detected during this period</p>`;

  const yoyHtml = w.yearOverYear
    ? `<section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Year-over-year comparison</h2>
            <p class="card-subtitle">${escapeHtml(w.yearOverYear.currentLabel)} vs ${escapeHtml(w.yearOverYear.previousLabel)}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th class="num">Current</th>
                <th class="num">Previous</th>
                <th class="num">Change</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Commits</td>
                <td class="num mono">${formatNumber(w.yearOverYear.currentCommits)}</td>
                <td class="num mono" style="color:var(--text-secondary)">${formatNumber(w.yearOverYear.previousCommits)}</td>
                <td class="num mono"><span class="${(w.yearOverYear.commitsDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.commitsDeltaPercent)}</span></td>
              </tr>
              <tr>
                <td>Contributors</td>
                <td class="num mono">${formatNumber(w.yearOverYear.currentContributors)}</td>
                <td class="num mono" style="color:var(--text-secondary)">${formatNumber(w.yearOverYear.previousContributors)}</td>
                <td class="num mono"><span class="${(w.yearOverYear.contributorsDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.contributorsDeltaPercent)}</span></td>
              </tr>
              <tr>
                <td>Active days</td>
                <td class="num mono">${formatNumber(w.yearOverYear.currentActiveDays)}</td>
                <td class="num mono" style="color:var(--text-secondary)">${formatNumber(w.yearOverYear.previousActiveDays)}</td>
                <td class="num mono"><span class="${(w.yearOverYear.activeDaysDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.activeDaysDeltaPercent)}</span></td>
              </tr>
              <tr>
                <td>Lines added / removed</td>
                <td class="num mono">+${formatNumber(w.yearOverYear.currentAdditions)} / -${formatNumber(w.yearOverYear.currentDeletions)}</td>
                <td class="num mono" style="color:var(--text-secondary)">+${formatNumber(w.yearOverYear.previousAdditions)} / -${formatNumber(w.yearOverYear.previousDeletions)}</td>
                <td class="num mono" style="color:var(--text-muted)">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>`
    : `<section class="card">
        <div class="card-header" style="margin-bottom:0">
          <div>
            <h2 class="card-title">Year-over-year comparison</h2>
            <p class="card-subtitle">Not enough prior-year history in this repository to compare</p>
          </div>
        </div>
      </section>`;

  const warningsHtml = report.warnings
    .map((msg) => `<div class="banner">${ICON_ALERT}<span>${escapeHtml(msg)}</span></div>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${repoName} Wrapped · ${escapeHtml(w.periodLabel)}</title>
  <style>${REPORT_CSS}</style>
</head>
<body>
  <div class="container">
    ${warningsHtml}

    <header class="wrapped-hero enter">
      <div>
        <div class="brand-row">${renderBrandLogoHtml()}<span>${repoName} Wrapped · ${escapeHtml(w.periodLabel)}</span></div>
        <h1 class="wrapped-title">${repoName}</h1>
        <p class="wrapped-lead">
          Recorded Git history across <strong>${formatNumber(w.totalCommits)}</strong> commits,
          <strong>${formatNumber(w.totalContributors)}</strong> contributor${w.totalContributors === 1 ? '' : 's'},
          and <strong>${formatNumber(w.activeDays)}</strong> active day${w.activeDays === 1 ? '' : 's'}
        </p>
      </div>
      <div class="actions">
        <button class="btn" id="theme-toggle" type="button">Light mode</button>
        <button class="btn" id="share-svg" data-filename="${safeBaseName}-wrapped.svg" type="button">Share SVG</button>
        <button class="btn" id="export-svg" data-filename="${safeBaseName}-wrapped.svg" type="button">Export SVG</button>
        <button class="btn btn-primary" id="export-png" data-filename="${safeBaseName}-wrapped.png" type="button">Export PNG</button>
        <span class="header-share-status" id="share-status" role="status" aria-live="polite"></span>
      </div>
    </header>

    <section class="story-grid enter enter-d1" aria-label="Wrapped highlights">
      <div class="story-card">
        <div class="story-label">Total commits</div>
        <div class="story-value story-accent mono">${formatNumber(w.totalCommits)}</div>
        <div class="story-note">${formatNumber(report.commits.averagePerActiveDay)} avg per active day</div>
      </div>
      <div class="story-card">
        <div class="story-label">Most active month</div>
        <div class="story-value mono">${escapeHtml(w.mostActiveMonth?.month ?? '—')}</div>
        <div class="story-note">${w.mostActiveMonth ? `${formatNumber(w.mostActiveMonth.commits)} commits recorded` : 'No monthly data'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Most active day</div>
        <div class="story-value mono" style="font-size:1.5rem">${escapeHtml(w.mostActiveDay?.date ?? '—')}</div>
        <div class="story-note">${w.mostActiveDay ? `${formatNumber(w.mostActiveDay.commits)} commits in one day` : 'No daily data'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Longest streak</div>
        <div class="story-value mono">${w.longestStreak.longestDays} days</div>
        <div class="story-note">${w.longestStreak.longestStart ? `${escapeHtml(w.longestStreak.longestStart)} to ${escapeHtml(w.longestStreak.longestEnd ?? '')}` : 'No streak recorded'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Most active contributor</div>
        <div class="story-value" style="font-size:1.375rem">${escapeHtml(w.mostActiveContributor?.name ?? '—')}</div>
        <div class="story-note">${w.mostActiveContributor ? `${formatNumber(w.mostActiveContributor.commits)} commits (${w.mostActiveContributor.percentage}%)` : 'No contributors'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Most active directory</div>
        <div class="story-value mono" style="font-size:1.125rem">${escapeHtml(w.mostActiveDirectory?.directory ?? '—')}</div>
        <div class="story-note">${w.mostActiveDirectory ? `${formatNumber(w.mostActiveDirectory.commits)} commits · ${formatNumber(w.mostActiveDirectory.filesCount)} files` : 'No directories'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Most changed file</div>
        <div class="story-value mono" style="font-size:0.9375rem">${escapeHtml(w.mostChangedFile?.path ?? '—')}</div>
        <div class="story-note">${w.mostChangedFile ? `${formatNumber(w.mostChangedFile.commits)} commits (+${formatNumber(w.mostChangedFile.additions)} / -${formatNumber(w.mostChangedFile.deletions)})` : 'No file changes'}</div>
      </div>
      <div class="story-card">
        <div class="story-label">Top commit prefix</div>
        <div class="story-value mono">${escapeHtml(w.topCategory?.category ?? '—')}</div>
        <div class="story-note">${w.topCategory ? `${formatNumber(w.topCategory.count)} commits (${w.topCategory.percentage}%)` : 'No categorized prefixes'}</div>
      </div>
    </section>

    <div class="grid-asymmetric enter enter-d2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Monthly commit pace</h2>
            <p class="card-subtitle">Peak month is marked in the accent color</p>
          </div>
        </div>
        ${renderBarChartSvg(toMonthlyBars(report.commits.perMonth), { height: 260, ariaLabel: 'Monthly wrapped activity graph' })}
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Observations</h2>
            <p class="card-subtitle">Derived strictly from recorded Git history</p>
          </div>
        </div>
        <ul class="highlights-list">${highlightsHtml || '<li>Not enough commit activity yet to summarize highlights.</li>'}</ul>
      </section>
    </div>

    ${yoyHtml}

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Milestones</h2>
          <p class="card-subtitle">Recorded tags, first commit, structural changes, and new contributors</p>
        </div>
      </div>
      <div class="timeline">${milestonesHtml}</div>
    </section>

    <footer class="footer">
      <span>Generated locally with git-story · Offline report, no external requests</span>
      <span>${escapeHtml(w.disclaimer)}</span>
      ${renderBrandCreditHtml()}
    </footer>
  </div>

  <div id="gs-tooltip" role="tooltip"></div>
  <textarea id="gs-export-svg" hidden>${escapeHtml(wrappedSvg)}</textarea>
  <script>${REPORT_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
