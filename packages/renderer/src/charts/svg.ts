import type {
  DateBucket,
  ExtensionStat,
  GitStoryReport,
  GrowthPoint,
  HourBucket,
  MonthBucket,
  WeekdayBucket,
  WeekBucket,
} from '@baibhav.kumar/git-story-core';
import { escapeXml, formatCompact, formatNumber, truncateText } from '../escape.js';
import { renderBrandCreditSvg, renderBrandLogoSvg } from '../branding.js';

/**
 * Restrained extension palette: copper accent leads the primary series,
 * followed by quiet neutral graphite steps so one color leads and the rest support.
 */
const EXTENSION_PALETTE = [
  '#d97742',
  '#a1a1a6',
  '#71717a',
  '#52525b',
  '#3f3f46',
  '#85858b',
  '#b4532a',
];

function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${String(dt.getUTCFullYear()).padStart(4, '0')}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function getWeekday(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function renderHeatmapSvg(perDay: readonly DateBucket[], untilDate?: string | null): string {
  const countMap = new Map<string, number>();
  let maxCommits = 0;
  for (const d of perDay) {
    countMap.set(d.date, d.commits);
    if (d.commits > maxCommits) maxCommits = d.commits;
  }

  const endKey =
    untilDate ??
    (perDay.length > 0 ? perDay[perDay.length - 1]!.date : new Date().toISOString().slice(0, 10));

  const endWeekday = getWeekday(endKey);
  const gridEnd = addDays(endKey, 6 - endWeekday);
  const totalWeeks =
    perDay.length > 0
      ? Math.min(53, Math.max(12, Math.ceil(spanDays(perDay[0]!.date, gridEnd) / 7)))
      : 26;
  const gridStart = addDays(gridEnd, -(totalWeeks * 7 - 1));

  const cell = 12;
  const gap = 4;
  const step = cell + gap;
  const padLeft = 32;
  const padTop = 24;
  const width = padLeft + totalWeeks * step + 4;
  const height = padTop + 7 * step + 4;

  const rects: string[] = [];
  const monthLabels: string[] = [];
  let lastMonth = -1;

  for (let w = 0; w < totalWeeks; w++) {
    const colFirstDate = addDays(gridStart, w * 7);
    const monthIdx = Number(colFirstDate.slice(5, 7)) - 1;
    if (monthIdx !== lastMonth) {
      lastMonth = monthIdx;
      monthLabels.push(
        `<text x="${padLeft + w * step}" y="12" class="chart-axis-text">${MONTH_SHORT[monthIdx] ?? ''}</text>`,
      );
    }

    for (let dow = 0; dow < 7; dow++) {
      const dateKey = addDays(gridStart, w * 7 + dow);
      if (dateKey > endKey) continue;
      const count = countMap.get(dateKey) ?? 0;
      const level = countToLevel(count, maxCommits);
      const x = padLeft + w * step;
      const y = padTop + dow * step;
      const label = `${dateKey}: ${count} commit${count === 1 ? '' : 's'}`;
      rects.push(
        `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" class="hm-cell hm-l${level}" data-tooltip="${escapeXml(label)}"/>`,
      );
    }
  }

  const dayLabels = [
    { row: 1, label: 'Mon' },
    { row: 3, label: 'Wed' },
    { row: 5, label: 'Fri' },
  ]
    .map(
      (d) =>
        `<text x="0" y="${padTop + d.row * step + 10}" class="chart-axis-text">${d.label}</text>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg heatmap-svg" role="img" aria-label="Contribution activity heatmap">
    ${monthLabels.join('')}
    ${dayLabels}
    ${rects.join('')}
  </svg>`;
}

function spanDays(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split('-').map(Number) as [number, number, number];
  const [ey, em, ed] = endKey.split('-').map(Number) as [number, number, number];
  return Math.max(1, Math.floor((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000) + 1);
}

function countToLevel(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export interface BarDatum {
  label: string;
  value: number;
  tooltip: string;
}

/**
 * Single-accent bar chart: the peak value receives the accent color,
 * while all other bars stay in neutral graphite steps.
 */
export function renderBarChartSvg(
  data: readonly BarDatum[],
  options?: { width?: number; height?: number; showEvery?: number; ariaLabel?: string },
): string {
  const width = options?.width ?? 680;
  const height = options?.height ?? 240;
  const ariaLabel = options?.ariaLabel ?? 'Activity bar chart';

  if (data.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeXml(ariaLabel)}">
      <text x="${width / 2}" y="${height / 2}" text-anchor="middle" class="chart-empty-text">No data for this period</text>
    </svg>`;
  }

  const padLeft = 36;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const yTicks = 4;
  const gridLines: string[] = [];
  for (let i = 0; i <= yTicks; i++) {
    const val = Math.round((maxVal * i) / yTicks);
    const y = padTop + plotH - (plotH * i) / yTicks;
    gridLines.push(
      `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" class="chart-grid-line"/>`,
      `<text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${formatCompact(val)}</text>`,
    );
  }

  const slot = plotW / data.length;
  const barW = Math.max(3, Math.min(28, slot * 0.64));
  const every = options?.showEvery ?? Math.max(1, Math.ceil(data.length / 8));

  const bars: string[] = [];
  const labels: string[] = [];
  data.forEach((d, idx) => {
    const h = (d.value / maxVal) * plotH;
    const x = padLeft + idx * slot + (slot - barW) / 2;
    const y = padTop + plotH - h;
    const fill = d.value > 0 && d.value === maxVal ? 'var(--chart-bar-accent)' : 'var(--chart-bar-muted)';
    bars.push(
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(d.value > 0 ? 2 : 0, h).toFixed(1)}" rx="2" fill="${fill}" class="chart-bar" data-tooltip="${escapeXml(d.tooltip)}"/>`,
    );
    if (idx % every === 0 || idx === data.length - 1) {
      labels.push(
        `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-axis-text">${escapeXml(truncateText(d.label, 10))}</text>`,
      );
    }
  });

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeXml(ariaLabel)}">
    ${gridLines.join('')}
    ${bars.join('')}
    ${labels.join('')}
  </svg>`;
}

export function renderGrowthAreaSvg(growth: readonly GrowthPoint[]): string {
  const width = 680;
  const height = 220;
  if (growth.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Cumulative growth chart">
      <text x="${width / 2}" y="${height / 2}" text-anchor="middle" class="chart-empty-text">No growth data for this period</text>
    </svg>`;
  }

  const padLeft = 40;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(1, growth[growth.length - 1]!.cumulativeCommits);

  const pts = growth.map((p, idx) => {
    const x = padLeft + (growth.length === 1 ? plotW / 2 : (idx / (growth.length - 1)) * plotW);
    const y = padTop + plotH - (p.cumulativeCommits / maxVal) * plotH;
    return { x, y, point: p };
  });

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1]!.x.toFixed(1)},${padTop + plotH} L${pts[0]!.x.toFixed(1)},${padTop + plotH} Z`;

  const yTicks = 3;
  const grids: string[] = [];
  for (let i = 0; i <= yTicks; i++) {
    const val = Math.round((maxVal * i) / yTicks);
    const y = padTop + plotH - (plotH * i) / yTicks;
    grids.push(
      `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" class="chart-grid-line"/>`,
      `<text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${formatCompact(val)}</text>`,
    );
  }

  const step = Math.max(1, Math.ceil(pts.length / 20));
  const dots = pts
    .filter((_, i) => i % step === 0 || i === pts.length - 1)
    .map((p, idx, arr) => {
      const isLast = idx === arr.length - 1;
      const fill = isLast ? 'var(--accent)' : 'var(--text-secondary)';
      const r = isLast ? '3.5' : '2.5';
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" class="chart-dot" data-tooltip="${escapeXml(`${p.point.date}: ${formatNumber(p.point.cumulativeCommits)} cumulative commits`)}"/>`;
    })
    .join('');

  const xLabels = [pts[0]!, pts[pts.length - 1]!]
    .filter((p, idx, arr) => idx === 0 || p.point.date !== arr[0]!.point.date)
    .map(
      (p, idx) =>
        `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="${idx === 0 ? 'start' : 'end'}" class="chart-axis-text">${escapeXml(p.point.date)}</text>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Cumulative commit growth chart">
    ${grids.join('')}
    <path d="${areaD}" fill="var(--accent)" fill-opacity="0.08"/>
    <path d="${lineD}" fill="none" stroke="var(--text)" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    ${xLabels}
  </svg>`;
}

export function renderDonutSvg(extensions: readonly ExtensionStat[]): string {
  const size = 164;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const strokeW = 16;
  const circumference = 2 * Math.PI * r;

  if (extensions.length === 0) {
    return `<svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img" aria-label="File extension distribution">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--hm-0)" stroke-width="${strokeW}"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" class="chart-empty-text">No files</text>
    </svg>`;
  }

  const top = extensions.slice(0, 7);
  const total = top.reduce((sum, e) => sum + e.filesCount, 0) || 1;
  let offset = 0;

  const segments = top.map((ext, i) => {
    const frac = ext.filesCount / total;
    const len = frac * circumference;
    const color = EXTENSION_PALETTE[i % EXTENSION_PALETTE.length]!;
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-dasharray="${len.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" data-tooltip="${escapeXml(`${ext.extension}: ${ext.filesCount} files (${ext.percentage}%)`)}" class="chart-bar"/>`;
    offset += len;
    return seg;
  });

  return `<svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img" aria-label="File extension distribution">
    ${segments.join('')}
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="donut-center-value">${formatNumber(total)}</text>
    <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-center-label">files</text>
  </svg>`;
}

export function renderSparklineSvg(values: readonly number[], color = '#85858b'): string {
  const width = 88;
  const height = 20;
  if (values.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"></svg>`;
  }
  if (values.length === 1) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
      <line x1="2" y1="${height / 2}" x2="${width - 2}" y2="${height / 2}" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
  }
  const max = Math.max(1, ...values);
  const pad = 2;
  const w = width - pad * 2;
  const h = height - pad * 2;
  const pts = values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * w;
      const y = pad + h - (v / max) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" class="sparkline-svg" aria-hidden="true">
    <polyline fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
  </svg>`;
}

export function toDailyBars(perDay: readonly DateBucket[]): BarDatum[] {
  return perDay.map((d) => ({
    label: d.date.slice(5),
    value: d.commits,
    tooltip: `${d.date}: ${d.commits} commits (+${d.additions} / -${d.deletions})`,
  }));
}

export function toWeeklyBars(perWeek: readonly WeekBucket[]): BarDatum[] {
  return perWeek.map((w) => ({
    label: w.week.replace(/^\d{4}-/, ''),
    value: w.commits,
    tooltip: `${w.week} (${w.startDate}): ${w.commits} commits`,
  }));
}

export function toMonthlyBars(perMonth: readonly MonthBucket[]): BarDatum[] {
  return perMonth.map((m) => ({
    label: m.month,
    value: m.commits,
    tooltip: `${m.month}: ${m.commits} commits · ${m.contributors} contributors`,
  }));
}

export function toHourlyBars(byHour: readonly HourBucket[]): BarDatum[] {
  return byHour.map((h) => ({
    label: `${String(h.hour).padStart(2, '0')}`,
    value: h.commits,
    tooltip: `${String(h.hour).padStart(2, '0')}:00–${String(h.hour).padStart(2, '0')}:59: ${h.commits} commits`,
  }));
}

export function toWeekdayBars(byWeekday: readonly WeekdayBucket[]): BarDatum[] {
  return byWeekday.map((d) => ({
    label: d.label,
    value: d.commits,
    tooltip: `${d.label}: ${d.commits} commits`,
  }));
}

export function getExtensionColor(index: number): string {
  return EXTENSION_PALETTE[index % EXTENSION_PALETTE.length]!;
}

/**
 * Generates a quiet, flat, graphite-and-copper standalone SVG summary card
 * with zero hue gradients or glows.
 */
export function renderSvgReport(report: GitStoryReport): string {
  const width = 920;
  const height = 432;
  const repoName = escapeXml(truncateText(report.repository.name, 42));
  const periodLabel = escapeXml(truncateText(report.timeRange.label, 48));
  const branchLabel = escapeXml(truncateText(report.repository.analyzedBranch, 24));
  const fontSans = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const stats = [
    { label: 'Commits', value: formatNumber(report.commits.totalInPeriod) },
    { label: 'Contributors', value: formatNumber(report.contributors.totalUnique) },
    { label: 'Active days', value: formatNumber(report.commits.activeDays) },
    { label: 'Files changed', value: formatNumber(report.files.totalFilesChanged) },
  ];

  const statCards = stats
    .map((s, i) => {
      const x = 40 + i * 212;
      return `
      <rect x="${x}" y="116" width="200" height="84" rx="10" fill="#19191b" stroke="#2a2a2e" stroke-width="1"/>
      <text x="${x + 20}" y="146" fill="#a1a1a6" font-family="${fontSans}" font-size="13" font-weight="400">${s.label}</text>
      <text x="${x + 20}" y="182" fill="#ededed" font-family="${fontMono}" font-size="26" font-weight="500">${escapeXml(s.value)}</text>`;
    })
    .join('');

  const series =
    report.commits.perMonth.length >= 2
      ? report.commits.perMonth.slice(-12).map((m) => ({ label: m.month.slice(5), value: m.commits }))
      : report.commits.perDay.slice(-24).map((d) => ({ label: d.date.slice(8), value: d.commits }));

  const chartX = 48;
  const chartY = 248;
  const chartW = 524;
  const chartH = 120;
  const maxVal = Math.max(1, ...series.map((s) => s.value));
  const barSlot = series.length > 0 ? chartW / series.length : chartW;
  const barW = Math.max(4, Math.min(28, barSlot * 0.64));

  const chartBars = series
    .map((s, i) => {
      const bh = (s.value / maxVal) * (chartH - 24);
      const bx = chartX + i * barSlot + (barSlot - barW) / 2;
      const by = chartY + chartH - 20 - bh;
      const fill = s.value > 0 && s.value === maxVal ? '#d97742' : '#38383c';
      return `
      <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(s.value > 0 ? 2 : 0, bh).toFixed(1)}" rx="2" fill="${fill}"/>
      <text x="${(bx + barW / 2).toFixed(1)}" y="${chartY + chartH - 2}" text-anchor="middle" fill="#85858b" font-family="${fontMono}" font-size="10">${escapeXml(s.label)}</text>`;
    })
    .join('');

  const topContribs = report.contributors.topContributors.slice(0, 4);
  const contribRows = topContribs
    .map((c, i) => {
      const y = 276 + i * 28;
      return `
      <text x="616" y="${y}" fill="#ededed" font-family="${fontSans}" font-size="13" font-weight="400">${escapeXml(truncateText(c.name, 20))}</text>
      <text x="860" y="${y}" text-anchor="end" fill="#a1a1a6" font-family="${fontMono}" font-size="12">${formatNumber(c.commits)} (${c.percentage}%)</text>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="12" fill="#141415" stroke="#2a2a2e" stroke-width="1"/>
  ${renderBrandLogoSvg(40, 24, 20)}
  <text x="68" y="44" fill="#a1a1a6" font-family="${fontSans}" font-size="13" font-weight="500">Git Story report</text>
  <text x="40" y="84" fill="#ededed" font-family="${fontSans}" font-size="30" font-weight="500" letter-spacing="-0.02em">${repoName}</text>
  <text x="880" y="44" text-anchor="end" fill="#a1a1a6" font-family="${fontSans}" font-size="13">${periodLabel}</text>
  <text x="880" y="76" text-anchor="end" fill="#85858b" font-family="${fontMono}" font-size="12">branch: ${branchLabel}</text>

  ${statCards}

  <rect x="40" y="216" width="540" height="164" rx="10" fill="#19191b" stroke="#2a2a2e" stroke-width="1"/>
  <text x="56" y="242" fill="#a1a1a6" font-family="${fontSans}" font-size="13" font-weight="500">Commit activity</text>
  ${series.length > 0 ? chartBars : `<text x="310" y="308" text-anchor="middle" fill="#85858b" font-family="${fontSans}" font-size="13">No commits in selected period</text>`}

  <rect x="596" y="216" width="284" height="164" rx="10" fill="#19191b" stroke="#2a2a2e" stroke-width="1"/>
  <text x="616" y="242" fill="#a1a1a6" font-family="${fontSans}" font-size="13" font-weight="500">Top contributors</text>
  ${contribRows || `<text x="738" y="308" text-anchor="middle" fill="#85858b" font-family="${fontSans}" font-size="12">No contributors</text>`}

  <text x="40" y="408" fill="#85858b" font-family="${fontSans}" font-size="12">Generated locally with git-story · Commit activity is not a measure of productivity</text>
  <text x="880" y="408" text-anchor="end" fill="#85858b" font-family="${fontMono}" font-size="12">${escapeXml(report.generatedAt.slice(0, 10))}</text>
  ${renderBrandCreditSvg(880, 426, fontSans, 11)}
</svg>`;
}

/**
 * Generates a calm, flat, 1200x630 repository Wrapped SVG share card.
 */
export function renderWrappedSvg(report: GitStoryReport): string {
  const width = 1200;
  const height = 630;
  const w = report.wrapped;
  const repoName = escapeXml(truncateText(report.repository.name, 38));
  const periodLabel = escapeXml(truncateText(w.periodLabel, 40));
  const fontSans = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const cards = [
    { label: 'Total commits', value: formatNumber(w.totalCommits), sub: `${formatNumber(w.activeDays)} active days`, accent: true },
    { label: 'Most active month', value: w.mostActiveMonth?.month ?? '—', sub: w.mostActiveMonth ? `${formatNumber(w.mostActiveMonth.commits)} commits` : 'No data', accent: false },
    { label: 'Longest streak', value: `${w.longestStreak.longestDays} days`, sub: w.longestStreak.longestStart ?? 'No streak', accent: false },
    { label: 'Most active directory', value: truncateText(w.mostActiveDirectory?.directory ?? '—', 16), sub: w.mostActiveDirectory ? `${formatNumber(w.mostActiveDirectory.commits)} commits` : 'No data', accent: false },
  ];

  const cardEls = cards
    .map((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 64 + col * 544;
      const y = 216 + row * 148;
      const valueColor = c.accent ? '#e89262' : '#ededed';
      return `
      <rect x="${x}" y="${y}" width="528" height="128" rx="12" fill="#19191b" stroke="#2a2a2e" stroke-width="1"/>
      <text x="${x + 28}" y="${y + 42}" fill="#a1a1a6" font-family="${fontSans}" font-size="15" font-weight="400">${c.label}</text>
      <text x="${x + 28}" y="${y + 94}" fill="${valueColor}" font-family="${fontMono}" font-size="38" font-weight="500">${escapeXml(c.value)}</text>
      <text x="${x + 500}" y="${y + 94}" text-anchor="end" fill="#85858b" font-family="${fontMono}" font-size="15">${escapeXml(c.sub)}</text>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#141415"/>
  <line x1="64" y1="64" x2="1136" y2="64" stroke="#2a2a2e" stroke-width="1"/>
  ${renderBrandLogoSvg(64, 78, 20)}
  <text x="92" y="98" fill="#a1a1a6" font-family="${fontSans}" font-size="16" font-weight="500">${repoName} Wrapped · ${periodLabel}</text>
  <text x="64" y="164" fill="#ededed" font-family="${fontSans}" font-size="56" font-weight="500" letter-spacing="-0.03em">${repoName}</text>

  ${cardEls}

  <line x1="64" y1="532" x2="1136" y2="532" stroke="#2a2a2e" stroke-width="1"/>
  <text x="64" y="566" fill="#a1a1a6" font-family="${fontSans}" font-size="15">Most active contributor: ${escapeXml(truncateText(w.mostActiveContributor?.name ?? '—', 32))} · Most changed file: ${escapeXml(truncateText(w.mostChangedFile?.path ?? '—', 42))}</text>
  <text x="64" y="596" fill="#85858b" font-family="${fontSans}" font-size="13">Generated locally with git-story · Commit activity is not a measure of coding hours or individual productivity</text>
  ${renderBrandCreditSvg(1136, 620, fontSans, 13)}
</svg>`;
}
