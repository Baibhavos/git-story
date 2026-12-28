export const REPORT_CSS = `
:root {
  /* Graphite neutral ramp (unslop dark) */
  --bg-deep: #0f0f10;
  --bg: #141415;
  --bg-card: #19191b;
  --bg-raised: #232325;
  --border: rgba(237, 237, 237, 0.08);
  --border-strong: rgba(237, 237, 237, 0.16);
  --text: #ededed;
  --text-secondary: #a1a1a6;
  --text-muted: #85858b;

  /* Single world accent: warm copper drafting ink */
  --accent: #d97742;
  --accent-ink: #e89262;
  --accent-soft: rgba(217, 119, 66, 0.14);

  /* Toned semantic colors */
  --positive: #4cc38a;
  --negative: #e5484d;

  /* Button primary: quiet off-white on dark */
  --btn-primary-bg: #ededed;
  --btn-primary-fg: #141415;

  /* Contribution heatmap: neutral graphite stepping into warm copper */
  --hm-0: #232325;
  --hm-1: #4d2f22;
  --hm-2: #7f472b;
  --hm-3: #b35e34;
  --hm-4: #d97742;

  /* Charts */
  --chart-bar-muted: #38383c;
  --chart-bar-accent: #d97742;
  --chart-grid: rgba(237, 237, 237, 0.07);

  /* Motion */
  --ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* Depth: surface steps + hairlines on dark, no heavy shadows */
  --shadow-float: 0 8px 24px rgba(0, 0, 0, 0.4);
  --shadow-card: none;
  --inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06);

  /* Typography (100% offline system stacks) */
  --font-sans: "Geist", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "Geist Mono", "JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

[data-theme="light"] {
  --bg-deep: #f4f4f5;
  --bg: #fafafa;
  --bg-card: #ffffff;
  --bg-raised: #f4f4f5;
  --border: rgba(23, 23, 23, 0.08);
  --border-strong: rgba(23, 23, 23, 0.16);
  --text: #171717;
  --text-secondary: #525252;
  --text-muted: #6e6e74;

  --accent: #b4532a;
  --accent-ink: #9f4620;
  --accent-soft: rgba(180, 83, 42, 0.1);

  --positive: #16a34a;
  --negative: #dc2626;

  --btn-primary-bg: #171717;
  --btn-primary-fg: #fafafa;

  --hm-0: #ececef;
  --hm-1: #f5d8c8;
  --hm-2: #e7b090;
  --hm-3: #d27d52;
  --hm-4: #b4532a;

  --chart-bar-muted: #d4d4d8;
  --chart-bar-accent: #b4532a;
  --chart-grid: rgba(23, 23, 23, 0.07);

  --shadow-float: 0 8px 24px rgba(0, 0, 0, 0.08);
  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.04);
  --inset-highlight: none;
}

* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background-color: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.container {
  max-width: 1360px;
  margin: 0 auto;
  padding: 32px 24px 64px;
}

@media (min-width: 960px) {
  .container {
    padding: 32px 32px 64px;
  }
}

/* Single subtle entrance on load */
@keyframes enterFade {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.enter {
  animation: enterFade 360ms var(--ease) both;
}

.enter-d1 { animation-delay: 40ms; }
.enter-d2 { animation-delay: 80ms; }
.enter-d3 { animation-delay: 120ms; }

@media (prefers-reduced-motion: reduce) {
  .enter {
    animation: none;
  }
}

/* Signature detail: monospaced ledger tags for commit hashes & dates */
.ledger-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--bg-raised);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 16px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Header */
.topbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.brand-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.brand-mark {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background-color: var(--accent);
  flex-shrink: 0;
}

.repo-title {
  font-size: 32px;
  font-weight: 500;
  letter-spacing: -0.02em;
  margin: 0;
  line-height: 1.15;
  color: var(--text);
}

.header-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.meta-sep {
  color: var(--text-muted);
  user-select: none;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-raised);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  box-shadow: var(--inset-highlight);
  transition: background-color 140ms var(--ease), border-color 140ms var(--ease), transform 120ms var(--ease);
}

.btn:hover {
  background: var(--bg-card);
  border-color: var(--text-muted);
}

.btn:active {
  transform: scale(0.98);
}

.btn:focus-visible,
.tab-btn:focus-visible,
.input:focus-visible,
.select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.btn-primary {
  background: var(--btn-primary-bg);
  color: var(--btn-primary-fg);
  border-color: transparent;
}

.btn-primary:hover {
  background: var(--btn-primary-bg);
  opacity: 0.9;
  border-color: transparent;
}

/* Warning Banner */
.banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  color: var(--text-secondary);
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 13px;
  margin-bottom: 16px;
}

.banner svg {
  width: 16px;
  height: 16px;
  color: var(--accent-ink);
  flex-shrink: 0;
  margin-top: 2px;
}

/* KPI Row: 4 compact number-only stat cards */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

@media (max-width: 900px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}

.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  box-shadow: var(--shadow-card);
}

.kpi-label {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-secondary);
  line-height: 20px;
}

.kpi-value {
  font-size: 32px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.08;
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
  color: var(--text);
}

.kpi-sub {
  font-size: 12px;
  line-height: 16px;
  color: var(--text-muted);
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
}

.delta-up { color: var(--positive); }
.delta-down { color: var(--negative); }

/* Quiet secondary summary strip (instead of 6 identical cards) */
.summary-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-deep);
  margin-bottom: 24px;
  font-size: 13px;
  color: var(--text-secondary);
}

.summary-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
}

.summary-pair strong {
  font-weight: 500;
  color: var(--text);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* Sections & Cards */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-card);
  margin-bottom: 24px;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  color: var(--text);
}

.card-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--text-muted);
}

/* Asymmetric layout rhythm: dominant chart + narrower companion list */
.grid-asymmetric {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 24px;
  margin-bottom: 24px;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  margin-bottom: 24px;
}

.grid-asymmetric .card,
.grid-2 .card {
  margin-bottom: 0;
}

@media (max-width: 960px) {
  .grid-asymmetric,
  .grid-2 {
    grid-template-columns: 1fr;
  }
}

/* Tabs (nested radius: 8px container with 4px pad => 4px buttons) */
.tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-deep);
}

.tab-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 500;
  height: 28px;
  padding: 0 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 140ms var(--ease), color 140ms var(--ease);
}

.tab-btn:hover {
  color: var(--text);
}

.tab-btn.active {
  background: var(--bg-raised);
  color: var(--text);
  box-shadow: var(--inset-highlight);
}

.tab-panel { display: none; }
.tab-panel.active { display: block; }

/* Charts */
.chart-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}

.chart-svg {
  width: 100%;
  height: auto;
  display: block;
}

.heatmap-svg {
  min-width: 600px;
}

.hm-cell {
  cursor: default;
  transition: opacity 120ms var(--ease);
}

.hm-cell:hover {
  stroke: var(--text);
  stroke-width: 1;
}

.hm-l0 { fill: var(--hm-0); }
.hm-l1 { fill: var(--hm-1); }
.hm-l2 { fill: var(--hm-2); }
.hm-l3 { fill: var(--hm-3); }
.hm-l4 { fill: var(--hm-4); }

.heatmap-legend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-muted);
}

.legend-box {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  display: inline-block;
}

.chart-grid-line {
  stroke: var(--chart-grid);
  stroke-width: 1;
}

.chart-axis-text {
  fill: var(--text-muted);
  font-size: 11px;
  font-family: var(--font-mono);
}

.chart-empty-text {
  fill: var(--text-muted);
  font-size: 13px;
  font-family: var(--font-sans);
}

.chart-bar, .chart-dot {
  transition: opacity 140ms var(--ease);
}

.chart-bar:hover, .chart-dot:hover {
  opacity: 0.8;
}

/* Donut + Legend */
.donut-layout {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.donut-svg {
  width: 164px;
  height: 164px;
  flex-shrink: 0;
}

.donut-center-value {
  fill: var(--text);
  font-size: 20px;
  font-weight: 500;
  font-family: var(--font-mono);
}

.donut-center-label {
  fill: var(--text-muted);
  font-size: 12px;
  font-family: var(--font-sans);
}

.ext-legend {
  flex: 1;
  min-width: 160px;
  display: grid;
  gap: 8px;
}

.ext-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 24px;
  font-size: 13px;
}

.ext-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text);
}

.ext-swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}

/* Tables */
.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

th {
  text-align: left;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  padding: 0 12px 12px 0;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

td {
  height: 44px;
  padding: 8px 12px 8px 0;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
  color: var(--text);
}

tbody tr {
  transition: background-color 120ms var(--ease);
}

tbody tr:hover {
  background: rgba(237, 237, 237, 0.025);
}

[data-theme="light"] tbody tr:hover {
  background: rgba(23, 23, 23, 0.025);
}

tr:last-child td {
  border-bottom: none;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  padding-right: 0;
  padding-left: 12px;
}

.progress-track {
  width: 100%;
  min-width: 72px;
  height: 4px;
  background: var(--hm-0);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--bg-raised);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  font-family: var(--font-mono);
  margin-right: 12px;
  flex-shrink: 0;
}

.contrib-cell {
  display: flex;
  align-items: center;
}

.contrib-name {
  font-weight: 500;
  color: var(--text);
}

.contrib-email {
  display: block;
  font-size: 12px;
  color: var(--text-muted);
}

.path-cell {
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
}

/* Milestones */
.timeline {
  display: grid;
  gap: 0;
  position: relative;
  padding-left: 20px;
}

.timeline::before {
  content: "";
  position: absolute;
  left: 5px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: var(--border-strong);
}

.milestone-item {
  position: relative;
  padding: 0 0 20px 16px;
}

.milestone-item:last-child {
  padding-bottom: 0;
}

.milestone-dot {
  position: absolute;
  left: -19px;
  top: 6px;
  width: 9px;
  height: 9px;
  border-radius: 2px;
  background: var(--bg-raised);
  border: 1.5px solid var(--text-muted);
}

.milestone-dot.release-tag {
  background: var(--accent);
  border-color: var(--accent);
}

.milestone-dot.first-commit {
  background: var(--text);
  border-color: var(--text);
}

.milestone-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.milestone-title {
  font-weight: 500;
  font-size: 14px;
  color: var(--text);
}

.milestone-desc {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

/* Commit filter */
.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.input, .select {
  height: 36px;
  background: var(--bg-deep);
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: 8px;
  padding: 0 12px;
  font-family: var(--font-sans);
  font-size: 13px;
  transition: border-color 140ms var(--ease);
}

.input::placeholder {
  color: var(--text-muted);
}

.input:focus, .select:focus {
  border-color: var(--accent);
}

.input {
  flex: 1;
  min-width: 220px;
}

/* Quiet category tags (nested 4px radius, neutral + restrained semantic ink) */
.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--bg-raised);
  font-size: 12px;
  font-family: var(--font-mono);
  line-height: 16px;
  color: var(--text-secondary);
}

.tag-feat { color: var(--positive); }
.tag-fix { color: var(--negative); }
.tag-docs { color: var(--accent-ink); }

/* Tooltip */
#gs-tooltip {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  background: var(--bg-raised);
  color: var(--text);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  padding: 6px 10px;
  font-family: var(--font-mono);
  font-size: 12px;
  box-shadow: var(--shadow-float);
  opacity: 0;
  transform: translate(-50%, calc(-100% - 10px));
  transition: opacity 120ms var(--ease);
  white-space: nowrap;
}

#gs-tooltip.visible {
  opacity: 1;
}

/* Footer */
.footer {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  line-height: 18px;
  color: var(--text-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 24px;
}

/* Developer Wrapped layout */
.wrapped-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  padding: 40px 0 32px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 24px;
}

.wrapped-title {
  font-size: clamp(36px, 5vw, 56px);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.04;
  margin: 12px 0 0;
  color: var(--text);
}

.wrapped-lead {
  color: var(--text-secondary);
  font-size: 16px;
  line-height: 24px;
  max-width: 560px;
  margin: 12px 0 0;
}

.wrapped-lead strong {
  font-weight: 500;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.story-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

@media (max-width: 960px) {
  .story-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .story-grid {
    grid-template-columns: 1fr;
  }
}

.story-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  box-shadow: var(--shadow-card);
}

.story-label {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 20px;
}

.story-value {
  font-size: 28px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.15;
  margin-top: 8px;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}

.story-note {
  font-size: 12px;
  line-height: 16px;
  color: var(--text-muted);
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
}

.story-accent {
  color: var(--accent-ink);
}

.highlights-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0;
}

.highlights-list li {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
  line-height: 22px;
  color: var(--text-secondary);
}

.highlights-list li:first-child {
  padding-top: 0;
}

.highlights-list li:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

/* Line icon helper */
.icon {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 1.5;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

@media print {
  .actions, .tabs, .filter-bar { display: none !important; }
  body { background: #ffffff; color: #171717; }
  .card, .kpi-card, .story-card { break-inside: avoid; box-shadow: none; }
}
`;
