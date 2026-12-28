import type {
  DateBucket,
  ExtensionStat,
  GitStoryReport,
  GrowthPoint,
  HourBucket,
  MonthBucket,
  WeekdayBucket,
  WeekBucket,
} from '@git-story/core';
import { escapeXml, formatCompact, formatNumber, truncateText } from '../escape.js';

const CHART_PALETTE = [
  '#8b5cf6',
  '#38bdf8',
  '#34d399',
  '#f59e0b',
  '#f472b6',
  '#a78bfa',
  '#60a5fa',
  '#4ade80',
  '#fb923c',
  '#94a3b8',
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

  // Show up to 53 weeks (standard GitHub-style yearly grid)
  const endWeekday = getWeekday(endKey);
  const gridEnd = addDays(endKey, 6 - endWeekday);
  const totalWeeks = perDay.length > 0 ? Math.min(53, Math.max(12, Math.ceil(spanDays(perDay[0]!.date, gridEnd) / 7))) : 26;
  const gridStart = addDays(gridEnd, -(totalWeeks * 7 - 1));

  const cell = 11;
  const gap = 3;
  const step = cell + gap;
  const padLeft = 28;
  const padTop = 20;
  const width = padLeft + totalWeeks * step + 6;
  const height = padTop + 7 * step + 8;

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
        `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" class="hm-cell hm-l${level}" data-tooltip="${escapeXml(label)}"/>`,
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
        `<text x="0" y="${padTop + d.row * step + 9}" class="chart-axis-text">${d.label}</text>`,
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

export function renderBarChartSvg(
  data: readonly BarDatum[],
  options?: { width?: number; height?: number; color?: string; showEvery?: number; ariaLabel?: string },
): string {
  const width = options?.width ?? 640;
  const height = options?.height ?? 200;
  const color = options?.color ?? '#8b5cf6';
  const ariaLabel = options?.ariaLabel ?? 'Activity bar chart';

  if (data.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeXml(ariaLabel)}">
      <text x="${width / 2}" y="${height / 2}" text-anchor="middle" class="chart-empty-text">No data for this period</text>
    </svg>`;
  }

  const padLeft = 36;
  const padRight = 12;
  const padTop = 14;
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
      `<text x="${padLeft - 6}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${formatCompact(val)}</text>`,
    );
  }

  const slot = plotW / data.length;
  const barW = Math.max(2, Math.min(28, slot * 0.68));
  const every = options?.showEvery ?? Math.max(1, Math.ceil(data.length / 8));

  const bars: string[] = [];
  const labels: string[] = [];
  data.forEach((d, idx) => {
    const h = (d.value / maxVal) * plotH;
    const x = padLeft + idx * slot + (slot - barW) / 2;
    const y = padTop + plotH - h;
    bars.push(
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(d.value > 0 ? 2 : 0, h).toFixed(1)}" rx="3" fill="${color}" class="chart-bar" data-tooltip="${escapeXml(d.tooltip)}"/>`,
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
  const width = 640;
  const height = 200;
  if (growth.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Cumulative growth chart">
      <text x="${width / 2}" y="${height / 2}" text-anchor="middle" class="chart-empty-text">No growth data for this period</text>
    </svg>`;
  }

  const padLeft = 42;
  const padRight = 14;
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
      `<text x="${padLeft - 6}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${formatCompact(val)}</text>`,
    );
  }

  const step = Math.max(1, Math.ceil(pts.length / 24));
  const dots = pts
    .filter((_, i) => i % step === 0 || i === pts.length - 1)
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="#38bdf8" class="chart-dot" data-tooltip="${escapeXml(`${p.point.date}: ${formatNumber(p.point.cumulativeCommits)} cumulative commits`)}"/>`,
    )
    .join('');

  const xLabels = [pts[0]!, pts[pts.length - 1]!]
    .filter((p, idx, arr) => idx === 0 || p.point.date !== arr[0]!.point.date)
    .map(
      (p, idx) =>
        `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="${idx === 0 ? 'start' : 'end'}" class="chart-axis-text">${escapeXml(p.point.date)}</text>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Cumulative commit growth chart">
    <defs>
      <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${grids.join('')}
    <path d="${areaD}" fill="url(#growthGrad)"/>
    <path d="${lineD}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    ${xLabels}
  </svg>`;
}

export function renderDonutSvg(extensions: readonly ExtensionStat[]): string {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const r = 64;
  const strokeW = 22;
  const circumference = 2 * Math.PI * r;

  if (extensions.length === 0) {
    return `<svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img" aria-label="File extension distribution">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,0.2)" stroke-width="${strokeW}"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" class="chart-empty-text">No files</text>
    </svg>`;
  }

  const top = extensions.slice(0, 7);
  const total = top.reduce((sum, e) => sum + e.filesCount, 0) || 1;
  let offset = 0;

  const segments = top.map((ext, i) => {
    const frac = ext.filesCount / total;
    const len = frac * circumference;
    const color = CHART_PALETTE[i % CHART_PALETTE.length]!;
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-dasharray="${len.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" data-tooltip="${escapeXml(`${ext.extension}: ${ext.filesCount} files (${ext.percentage}%)`)}" class="chart-bar"/>`;
    offset += len;
    return seg;
  });

  return `<svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img" aria-label="File extension distribution">
    ${segments.join('')}
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="donut-center-value">${formatNumber(total)}</text>
    <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-center-label">files</text>
  </svg>`;
}

export function renderSparklineSvg(values: readonly number[], color = '#8b5cf6'): string {
  const width = 96;
  const height = 24;
  if (values.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"></svg>`;
  }
  if (values.length === 1) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
      <line x1="2" y1="${height / 2}" x2="${width - 2}" y2="${height / 2}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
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
    <polyline fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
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
    tooltip: `${String(h.hour).padStart(2, '0')}:00 – ${String(h.hour).padStart(2, '0')}:59: ${h.commits} commits`,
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
  return CHART_PALETTE[index % CHART_PALETTE.length]!;
}

/**
 * Generates a standalone shareable SVG summary card suitable for GitHub READMEs, social posts, and docs.
 */
export function renderSvgReport(report: GitStoryReport): string {
  const width = 920;
  const height = 430;
  const repoName = escapeXml(truncateText(report.repository.name, 42));
  const periodLabel = escapeXml(truncateText(report.timeRange.label, 48));
  const branchLabel = escapeXml(truncateText(report.repository.analyzedBranch, 24));

  const stats = [
    { label: 'COMMITS', value: formatNumber(report.commits.totalInPeriod) },
    { label: 'CONTRIBUTORS', value: formatNumber(report.contributors.totalUnique) },
    { label: 'ACTIVE DAYS', value: formatNumber(report.commits.activeDays) },
    { label: 'FILES CHANGED', value: formatNumber(report.files.totalFilesChanged) },
  ];

  const statCards = stats
    .map((s, i) => {
      const x = 40 + i * 214;
      return `
      <rect x="${x}" y="114" width="198" height="82" rx="12" fill="#131722" stroke="#232a3b" stroke-width="1"/>
      <text x="${x + 18}" y="142" fill="#8b95a7" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" letter-spacing="0.08em">${s.label}</text>
      <text x="${x + 18}" y="176" fill="#f8fafc" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="28" font-weight="700">${escapeXml(s.value)}</text>`;
    })
    .join('');

  // Mini bar chart for monthly or daily activity
  const series =
    report.commits.perMonth.length >= 2
      ? report.commits.perMonth.slice(-12).map((m) => ({ label: m.month.slice(5), value: m.commits }))
      : report.commits.perDay.slice(-24).map((d) => ({ label: d.date.slice(8), value: d.commits }));

  const chartX = 40;
  const chartY = 236;
  const chartW = 540;
  const chartH = 128;
  const maxVal = Math.max(1, ...series.map((s) => s.value));
  const barSlot = series.length > 0 ? chartW / series.length : chartW;
  const barW = Math.max(4, Math.min(28, barSlot * 0.65));

  const chartBars = series
    .map((s, i) => {
      const bh = (s.value / maxVal) * (chartH - 22);
      const bx = chartX + i * barSlot + (barSlot - barW) / 2;
      const by = chartY + chartH - 18 - bh;
      return `
      <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(s.value > 0 ? 3 : 0, bh).toFixed(1)}" rx="3" fill="url(#barGrad)"/>
      <text x="${(bx + barW / 2).toFixed(1)}" y="${chartY + chartH - 2}" text-anchor="middle" fill="#64748b" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10">${escapeXml(s.label)}</text>`;
    })
    .join('');

  const topContribs = report.contributors.topContributors.slice(0, 4);
  const contribRows = topContribs
    .map((c, i) => {
      const y = 266 + i * 28;
      return `
      <text x="616" y="${y}" fill="#e2e8f0" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12.5" font-weight="500">${escapeXml(truncateText(c.name, 20))}</text>
      <text x="876" y="${y}" text-anchor="end" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${formatNumber(c.commits)} (${c.percentage}%)</text>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a0d14"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#8b5cf6"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="20" fill="url(#bgGrad)" stroke="#1e293b" stroke-width="1.5"/>
  <rect x="0" y="0" width="${width}" height="4" rx="2" fill="url(#accentGrad)"/>

  <text x="40" y="48" fill="#a78bfa" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="0.12em">GIT STORY REPORT</text>
  <text x="40" y="84" fill="#f8fafc" font-family="ui-sans-serif, system-ui, sans-serif" font-size="30" font-weight="700">${repoName}</text>
  <text x="880" y="48" text-anchor="end" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${periodLabel}</text>
  <text x="880" y="74" text-anchor="end" fill="#64748b" font-family="ui-monospace, SFMono-Regular, monospace" font-size="12">branch: ${branchLabel}</text>

  ${statCards}

  <rect x="40" y="216" width="556" height="164" rx="12" fill="#131722" stroke="#232a3b" stroke-width="1"/>
  <text x="58" y="240" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" letter-spacing="0.08em">COMMIT ACTIVITY</text>
  ${series.length > 0 ? chartBars : `<text x="318" y="308" text-anchor="middle" fill="#64748b" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">No commits in selected period</text>`}

  <rect x="606" y="216" width="274" height="164" rx="12" fill="#131722" stroke="#232a3b" stroke-width="1"/>
  <text x="616" y="240" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" letter-spacing="0.08em">TOP CONTRIBUTORS</text>
  ${contribRows || `<text x="743" y="308" text-anchor="middle" fill="#64748b" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">No contributors</text>`}

  <text x="40" y="405" fill="#64748b" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11">Generated locally with git-story · Privacy-first · Commit activity ≠ productivity</text>
  <text x="880" y="405" text-anchor="end" fill="#64748b" font-family="ui-monospace, SFMono-Regular, monospace" font-size="11">${escapeXml(report.generatedAt.slice(0, 10))}</text>
</svg>`;
}

/**
 * Generates a shareable 1200x630 OpenGraph-sized SVG card for Developer Wrapped.
 */
export function renderWrappedSvg(report: GitStoryReport): string {
  const width = 1200;
  const height = 630;
  const w = report.wrapped;
  const repoName = escapeXml(truncateText(report.repository.name, 38));
  const periodLabel = escapeXml(truncateText(w.periodLabel, 40));

  const cards = [
    { label: 'TOTAL COMMITS', value: formatNumber(w.totalCommits), sub: `${formatNumber(w.activeDays)} active days` },
    { label: 'PEAK MONTH', value: w.mostActiveMonth?.month ?? '—', sub: w.mostActiveMonth ? `${formatNumber(w.mostActiveMonth.commits)} commits` : 'No data' },
    { label: 'LONGEST STREAK', value: `${w.longestStreak.longestDays}d`, sub: w.longestStreak.longestStart ? `${w.longestStreak.longestStart}` : 'No streak' },
    { label: 'TOP DIRECTORY', value: truncateText(w.mostActiveDirectory?.directory ?? '—', 14), sub: w.mostActiveDirectory ? `${formatNumber(w.mostActiveDirectory.commits)} commits` : 'No data' },
  ];

  const cardEls = cards
    .map((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 68 + col * 540;
      const y = 210 + row * 150;
      return `
      <rect x="${x}" y="${y}" width="520" height="128" rx="18" fill="rgba(17,24,39,0.85)" stroke="rgba(148,163,184,0.18)" stroke-width="1.5"/>
      <text x="${x + 28}" y="${y + 42}" fill="#a5b4fc" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="0.1em">${c.label}</text>
      <text x="${x + 28}" y="${y + 92}" fill="#f8fafc" font-family="ui-sans-serif, system-ui, sans-serif" font-size="42" font-weight="800">${escapeXml(c.value)}</text>
      <text x="${x + 492}" y="${y + 92}" text-anchor="end" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16">${escapeXml(c.sub)}</text>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="glow1" cx="15%" cy="15%" r="55%">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#090b12" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="85%" cy="85%" r="55%">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#090b12" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="#090b12"/>
  <rect width="${width}" height="${height}" fill="url(#glow1)"/>
  <rect width="${width}" height="${height}" fill="url(#glow2)"/>

  <text x="68" y="84" fill="#c4b5fd" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="0.14em">DEVELOPER WRAPPED · ${periodLabel.toUpperCase()}</text>
  <text x="68" y="154" fill="#ffffff" font-family="ui-sans-serif, system-ui, sans-serif" font-size="60" font-weight="800">${repoName}</text>

  ${cardEls}

  <text x="68" y="566" fill="#cbd5e1" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16">Most active contributor: ${escapeXml(truncateText(w.mostActiveContributor?.name ?? '—', 32))} · Most changed file: ${escapeXml(truncateText(w.mostChangedFile?.path ?? '—', 42))}</text>
  <text x="68" y="598" fill="#64748b" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">Generated locally by git-story · Commit activity is not a measure of coding hours or individual productivity</text>
</svg>`;
}
