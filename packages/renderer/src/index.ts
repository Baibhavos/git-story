import type { GitStoryReport } from '@baibhav.kumar/git-story-core';

export { renderHtmlReport } from './templates/html-report.js';
export { renderWrappedHtml } from './templates/wrapped-report.js';
export {
  renderSvgReport,
  renderWrappedSvg,
  renderHeatmapSvg,
  renderBarChartSvg,
  renderGrowthAreaSvg,
  renderDonutSvg,
  renderSparklineSvg,
} from './charts/svg.js';
export { escapeHtml, escapeXml } from './escape.js';

export function renderJsonReport(report: GitStoryReport, pretty = true): string {
  return JSON.stringify(report, null, pretty ? 2 : undefined);
}
