import { afterEach, describe, expect, it } from 'vitest';
import { analyzeRepository } from '@baibhav.kumar/git-story-core';
import {
  renderHtmlReport,
  renderJsonReport,
  renderSvgReport,
  renderWrappedHtml,
  renderWrappedSvg,
} from '@baibhav.kumar/git-story-renderer';
import { createTempRepo } from './helpers/git-repo.js';

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.();
});

describe('renderer outputs', () => {
  it('renders self-contained offline HTML with zero external URLs and escapes XSS payloads', async () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    repo.commitFile({
      file: 'src/index.ts',
      content: 'export const ok = true;\n',
      message: 'feat: </script><script>alert("xss")</script>',
      authorName: 'Evil & "Author"',
      authorEmail: 'evil@example.com',
      dateIso: '2026-04-01T10:00:00Z',
    });

    const report = await analyzeRepository({ repoPath: repo.dir, period: 'all' });
    // Also inject raw HTML tags into report object to verify renderer escapes even tampered metadata
    report.contributors.topContributors[0]!.name = '<b>Evil Author</b>';
    const html = renderHtmlReport(report);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Contribution Heatmap');
    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('id="theme-toggle"');
    expect(html).toContain('id="export-svg"');
    expect(html).toContain('id="export-png"');
    expect(html).toContain('id="share-svg"');
    expect(html).not.toContain('PNG exported.');
    expect(html).toContain('data-chart-select="rhythm"');
    expect(html).toContain('<option value="hour">By hour</option>');
    expect(html).toContain('<option value="weekday">By weekday</option>');
    expect(html).toContain('align-items: start;');
    expect(html).toContain('position: absolute;');
    expect(html).not.toContain('flex-basis: 100%;');
    expect(html).toContain('class="timeline milestones-scroll"');
    expect(html).toContain('height: 32rem;');
    const contributorsPosition = html.indexOf('<h2 class="card-title">Contributors</h2>');
    const activityRhythmPosition = html.indexOf('<h2 class="card-title">Activity rhythm</h2>');
    const commitPrefixesPosition = html.indexOf('<h2 class="card-title">Commit prefixes</h2>');
    const mostChangedFilesPosition = html.indexOf('<h2 class="card-title">Most changed files</h2>');
    const milestonesPosition = html.indexOf('<h2 class="card-title">Milestones</h2>');
    expect(contributorsPosition).toBeLessThan(activityRhythmPosition);
    expect(activityRhythmPosition).toBeLessThan(commitPrefixesPosition);
    expect(commitPrefixesPosition).toBeLessThan(mostChangedFilesPosition);
    expect(mostChangedFilesPosition).toBeLessThan(milestonesPosition);
    expect(html).toContain(
      '<a class="brand-logo-link" href="https://github.com/Baibhavos/git-story"',
    );
    expect(html).toContain('src="data:image/jpeg;base64,');
    expect(html).toContain('<a class="brand-credit" href="https://github.com/Baibhavos"');
    expect(html).toContain('Made by Baibhavos ❤️');
    expect(html).toContain('&lt;image href=&quot;data:image/jpeg;base64,');
    expect(html.match(/id="share-svg"/g)).toHaveLength(1);
    expect(html).not.toContain('class="share-panel card"');
    expect(html).toContain('<textarea id="gs-export-svg" hidden>');
    expect(html).not.toContain('type="text/plain" id="gs-export-svg"');
    expect(html).toContain('font-size: 100%;');
    expect(html).toContain('@media (max-width: 32.5rem)');
    expect(html).toContain('height: 20rem;');
    expect(html).toContain('position: sticky;');
    expect(html).toContain('appearance: none;');
    expect(html).not.toMatch(/\d+(?:\.\d+)?px\b/);
    // Offline guarantee: no external CDN script/font/stylesheet links
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).not.toMatch(/<link[^>]+href="https?:/i);
    // Strict XSS escaping
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;/script&gt;&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(html).not.toContain('<b>Evil Author</b>');
    expect(html).toContain('&lt;b&gt;Evil Author&lt;/b&gt;');
  });

  it('renders repository-named Wrapped HTML and share card export', async () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    repo.commitFile({
      file: 'src/app.ts',
      content: 'const x = 1;\n',
      message: 'feat: launch wrapped',
      dateIso: '2026-05-01T10:00:00Z',
    });

    const report = await analyzeRepository({ repoPath: repo.dir, period: 'all' });
    const wrappedHtml = renderWrappedHtml(report);
    expect(wrappedHtml).toContain(
      `<title>${report.repository.name} Wrapped · ${report.wrapped.periodLabel}</title>`,
    );
    expect(wrappedHtml).toContain(
      `${report.repository.name} Wrapped · ${report.wrapped.periodLabel}`,
    );
    expect(wrappedHtml).toContain('Most active month');
    expect(wrappedHtml).toContain('not a measure of coding hours');
    expect(wrappedHtml).toContain('id="gs-export-svg"');
    expect(wrappedHtml).toContain('<textarea id="gs-export-svg" hidden>');
    expect(wrappedHtml).toContain(
      '<a class="brand-logo-link" href="https://github.com/Baibhavos/git-story"',
    );
    expect(wrappedHtml).toContain('Made by Baibhavos ❤️');
  });

  it('renders valid standalone SVG reports and JSON', async () => {
    const repo = createTempRepo();
    cleanups.push(repo.cleanup);

    repo.commitFile({
      file: 'index.js',
      content: 'module.exports = 1;\n',
      message: 'feat: initial <unsafe>',
      authorName: 'Sam & Co',
      dateIso: '2026-05-10T10:00:00Z',
    });

    const report = await analyzeRepository({ repoPath: repo.dir, period: 'all' });
    const svg = renderSvgReport(report);
    expect(svg).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(svg).toContain('<svg ');
    expect(svg).toContain('href="https://github.com/Baibhavos/git-story"');
    expect(svg).toContain('href="data:image/jpeg;base64,');
    expect(svg).toContain('href="https://github.com/Baibhavos"');
    expect(svg).toContain('Made by Baibhavos ❤️');
    expect(svg).toContain('Sam &amp; Co');
    expect(svg).toContain('</svg>');

    const wrappedSvg = renderWrappedSvg(report);
    expect(wrappedSvg).toContain(`${report.repository.name} Wrapped ·`);
    expect(wrappedSvg).toContain('viewBox="0 0 1200 630"');
    expect(wrappedSvg).toContain('href="data:image/jpeg;base64,');
    expect(wrappedSvg).toContain('Made by Baibhavos ❤️');

    const json = JSON.parse(renderJsonReport(report)) as { schemaVersion: string };
    expect(json.schemaVersion).toBe('1.0.0');
  });
});
