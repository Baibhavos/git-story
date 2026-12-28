import type { GitStoryReport } from '@git-story/core';
import { escapeHtml, formatDelta, formatNumber } from '../escape.js';
import { renderBarChartSvg, renderWrappedSvg, toMonthlyBars } from '../charts/svg.js';
import { REPORT_CSS } from './styles.js';
import { REPORT_CLIENT_SCRIPT } from './client-script.js';

/**
 * Renders the shareable Developer Wrapped HTML report summarizing the project's journey.
 */
export function renderWrappedHtml(report: GitStoryReport): string {
  const w = report.wrapped;
  const repoName = escapeHtml(report.repository.name);
  const safeBaseName = report.repository.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'repo';
  const wrappedSvg = renderWrappedSvg(report);

  const highlightsHtml = w.highlights
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  const milestonesHtml =
    w.milestones.length > 0
      ? w.milestones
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
      : `<p class="card-subtitle">No major milestones detected during this period.</p>`;

  const yoyHtml = w.yearOverYear
    ? `<section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Year-over-Year Comparison</h2>
            <p class="card-subtitle">${escapeHtml(w.yearOverYear.currentLabel)} vs ${escapeHtml(w.yearOverYear.previousLabel)}</p>
          </div>
        </div>
        <div class="kpi-grid" style="margin-bottom:0">
          <div class="kpi-card">
            <div class="kpi-label">Commits</div>
            <div class="kpi-value">${formatNumber(w.yearOverYear.currentCommits)}</div>
            <div class="kpi-sub">Prev: ${formatNumber(w.yearOverYear.previousCommits)} · <span class="${(w.yearOverYear.commitsDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.commitsDeltaPercent)}</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Contributors</div>
            <div class="kpi-value">${formatNumber(w.yearOverYear.currentContributors)}</div>
            <div class="kpi-sub">Prev: ${formatNumber(w.yearOverYear.previousContributors)} · <span class="${(w.yearOverYear.contributorsDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.contributorsDeltaPercent)}</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Active Days</div>
            <div class="kpi-value">${formatNumber(w.yearOverYear.currentActiveDays)}</div>
            <div class="kpi-sub">Prev: ${formatNumber(w.yearOverYear.previousActiveDays)} · <span class="${(w.yearOverYear.activeDaysDeltaPercent ?? 0) >= 0 ? 'delta-up' : 'delta-down'}">${formatDelta(w.yearOverYear.activeDaysDeltaPercent)}</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Line Churn</div>
            <div class="kpi-value">+${formatNumber(w.yearOverYear.currentAdditions)}</div>
            <div class="kpi-sub">-${formatNumber(w.yearOverYear.currentDeletions)} removed (Prev: +${formatNumber(w.yearOverYear.previousAdditions)})</div>
          </div>
        </div>
      </section>`
    : `<section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Year-over-Year Comparison</h2>
            <p class="card-subtitle">Insufficient prior-year history in this repository (or shallow clone) to compute a fair year-over-year comparison.</p>
          </div>
        </div>
      </section>`;

  const warningsHtml = report.warnings
    .map((msg) => `<div class="banner">⚠ ${escapeHtml(msg)}</div>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${repoName} · Developer Wrapped</title>
  <style>${REPORT_CSS}</style>
</head>
<body>
  <div class="container">
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:14px;flex-wrap:wrap" class="actions">
      <button class="btn" id="theme-toggle" type="button">Light mode</button>
      <button class="btn" id="export-svg" data-filename="${safeBaseName}-wrapped.svg" type="button">Download Share Card (SVG)</button>
      <button class="btn btn-primary" id="export-png" data-filename="${safeBaseName}-wrapped.png" type="button">Download Share Card (PNG)</button>
    </div>

    ${warningsHtml}

    <section class="wrapped-hero">
      <div class="brand-eyebrow" style="justify-content:center"><span class="brand-dot"></span>Developer Wrapped · ${escapeHtml(w.periodLabel)}</div>
      <h1 class="wrapped-title">${repoName}</h1>
      <p style="color:var(--text-secondary);font-size:16px;max-width:640px;margin:10px auto 0">
        A privacy-first summary of recorded Git history across <strong>${formatNumber(w.totalCommits)}</strong> commits,
        <strong>${formatNumber(w.totalContributors)}</strong> contributor${w.totalContributors === 1 ? '' : 's'},
        and <strong>${formatNumber(w.activeDays)}</strong> active day${w.activeDays === 1 ? '' : 's'}.
      </p>
    </section>

    <section class="story-grid" aria-label="Wrapped highlights">
      <div class="story-card">
        <div class="story-kicker">Total Commits</div>
        <div class="story-big">${formatNumber(w.totalCommits)}</div>
        <div class="story-note">${formatNumber(report.commits.averagePerActiveDay)} avg commits per active day</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Most Active Month</div>
        <div class="story-big">${escapeHtml(w.mostActiveMonth?.month ?? '—')}</div>
        <div class="story-note">${w.mostActiveMonth ? `${formatNumber(w.mostActiveMonth.commits)} commits recorded` : 'No monthly data yet'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Most Active Day</div>
        <div class="story-big mono" style="font-size:26px">${escapeHtml(w.mostActiveDay?.date ?? '—')}</div>
        <div class="story-note">${w.mostActiveDay ? `${formatNumber(w.mostActiveDay.commits)} commits in one day` : 'No daily data yet'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Most Active Contributor</div>
        <div class="story-big">${escapeHtml(w.mostActiveContributor?.name ?? '—')}</div>
        <div class="story-note">${w.mostActiveContributor ? `${formatNumber(w.mostActiveContributor.commits)} commits (${w.mostActiveContributor.percentage}%)` : 'No contributors'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Longest Streak</div>
        <div class="story-big">${w.longestStreak.longestDays} days</div>
        <div class="story-note">${w.longestStreak.longestStart ? `${escapeHtml(w.longestStreak.longestStart)} → ${escapeHtml(w.longestStreak.longestEnd ?? '')}` : 'No streak recorded'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Most Active Directory</div>
        <div class="story-big mono" style="font-size:22px">${escapeHtml(w.mostActiveDirectory?.directory ?? '—')}</div>
        <div class="story-note">${w.mostActiveDirectory ? `${formatNumber(w.mostActiveDirectory.commits)} commits · ${formatNumber(w.mostActiveDirectory.filesCount)} files` : 'No directories'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Most Changed File</div>
        <div class="story-big mono" style="font-size:18px">${escapeHtml(w.mostChangedFile?.path ?? '—')}</div>
        <div class="story-note">${w.mostChangedFile ? `${formatNumber(w.mostChangedFile.commits)} commits (+${formatNumber(w.mostChangedFile.additions)} / -${formatNumber(w.mostChangedFile.deletions)})` : 'No file changes'}</div>
      </div>
      <div class="story-card">
        <div class="story-kicker">Top Commit Prefix</div>
        <div class="story-big">${escapeHtml(w.topCategory?.category ?? '—')}</div>
        <div class="story-note">${w.topCategory ? `${formatNumber(w.topCategory.count)} commits (${w.topCategory.percentage}%)` : 'No categorized prefixes'}</div>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Development Activity Graph</h2>
            <p class="card-subtitle">Monthly commit pace across ${escapeHtml(w.periodLabel)}</p>
          </div>
        </div>
        ${renderBarChartSvg(toMonthlyBars(report.commits.perMonth), { color: '#a78bfa', ariaLabel: 'Monthly wrapped activity graph' })}
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Key Observations</h2>
            <p class="card-subtitle">Generated strictly from recorded Git history</p>
          </div>
        </div>
        <ul class="highlights-list">${highlightsHtml || '<li>Not enough commit activity yet to summarize highlights.</li>'}</ul>
      </section>
    </div>

    ${yoyHtml}

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Journey Milestones</h2>
          <p class="card-subtitle">Recorded tags, first commit, structural changes, and new contributors</p>
        </div>
      </div>
      <div class="timeline">${milestonesHtml}</div>
    </section>

    <footer class="footer">
      <span>Generated locally with git-story · Safe for sharing when privacy options are enabled</span>
      <span><strong>Note:</strong> ${escapeHtml(w.disclaimer)}</span>
    </footer>
  </div>

  <div id="gs-tooltip" role="tooltip"></div>
  <script type="text/plain" id="gs-export-svg">${escapeHtml(wrappedSvg)}</script>
  <script>${REPORT_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
