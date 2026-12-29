export const REPORT_CSS = `
:root {
  color-scheme: dark;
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
  --shadow-float: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.4);
  --shadow-card: none;
  --inset-highlight: inset 0 0.0625rem 0 rgba(255, 255, 255, 0.06);

  /* Typography (100% offline system stacks) */
  --font-sans: "Geist", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "Geist Mono", "JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

[data-theme="light"] {
  color-scheme: light;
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

  --shadow-float: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.08);
  --shadow-card: 0 0.0625rem 0.125rem rgba(0, 0, 0, 0.04);
  --inset-highlight: none;
}

* {
  box-sizing: border-box;
}

html {
  font-size: 100%;
}

html, body {
  margin: 0;
  padding: 0;
  background-color: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  font-size: 0.875rem;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.container {
  max-width: 85rem;
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
}

@media (min-width: 60rem) {
  .container {
    padding: 2rem 2rem 4rem;
  }
}

/* Single subtle entrance on load */
@keyframes enterFade {
  from {
    opacity: 0;
    transform: translateY(0.5rem);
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
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  border: 0.0625rem solid var(--border);
  background: var(--bg-raised);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Header */
.topbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 0.0625rem solid var(--border);
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.brand-row {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.brand-logo-link {
  display: inline-flex;
  border-radius: 0.25rem;
  overflow: hidden;
  flex-shrink: 0;
}

.brand-logo {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}

.repo-title {
  font-size: 2rem;
  font-weight: 500;
  letter-spacing: -0.02em;
  margin: 0;
  line-height: 1.15;
  color: var(--text);
  overflow-wrap: anywhere;
}

.header-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  color: var(--text-secondary);
}

.meta-sep {
  color: var(--text-muted);
  user-select: none;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--text-secondary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 2.25rem;
  padding: 0 1rem;
  border-radius: 0.5rem;
  border: 0.0625rem solid var(--border-strong);
  background: var(--bg-raised);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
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
  outline: 0.125rem solid var(--accent);
  outline-offset: 0.125rem;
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
  gap: 0.625rem;
  border: 0.0625rem solid var(--border-strong);
  background: var(--bg-card);
  color: var(--text-secondary);
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  margin-bottom: 1rem;
}

.banner svg {
  width: 1rem;
  height: 1rem;
  color: var(--accent-ink);
  flex-shrink: 0;
  margin-top: 0.125rem;
}

/* KPI Row: 4 compact number-only stat cards */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

@media (max-width: 56.25rem) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 32.5rem) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}

.kpi-card {
  background: var(--bg-card);
  border: 0.0625rem solid var(--border);
  border-radius: 0.75rem;
  padding: 1.25rem;
  box-shadow: var(--shadow-card);
}

.kpi-label {
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--text-secondary);
  line-height: 1.25rem;
}

.kpi-value {
  font-size: 2rem;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.08;
  margin-top: 0.5rem;
  font-variant-numeric: tabular-nums;
  color: var(--text);
}

.kpi-sub {
  font-size: 0.75rem;
  line-height: 1rem;
  color: var(--text-muted);
  margin-top: 0.5rem;
  font-variant-numeric: tabular-nums;
}

.delta-up { color: var(--positive); }
.delta-down { color: var(--negative); }

/* Quiet secondary summary strip (instead of 6 identical cards) */
.summary-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 0.0625rem solid var(--border);
  background: var(--bg-deep);
  margin-bottom: 1.5rem;
  font-size: 0.8125rem;
  color: var(--text-secondary);
}

.summary-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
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
  border: 0.0625rem solid var(--border);
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: var(--shadow-card);
  margin-bottom: 1.5rem;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
}

.card-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.375rem;
  color: var(--text);
}

.card-subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.25rem;
  color: var(--text-muted);
}

/* Asymmetric layout rhythm: dominant chart + narrower companion list */
.grid-asymmetric {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  align-items: start;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.grid-asymmetric .card,
.grid-2 .card {
  margin-bottom: 0;
  min-width: 0;
}

.report-details-grid {
  align-items: stretch;
}

.report-details-grid > .card {
  display: flex;
  flex-direction: column;
  height: 32rem;
  min-height: 0;
}

.report-details-grid .table-wrap,
.milestones-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
}

.milestones-scroll {
  overscroll-behavior: contain;
}

@media (max-width: 60rem) {
  .grid-asymmetric,
  .grid-2 {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Tabs (nested radius: 0.5rem container with 0.25rem pad => 0.25rem buttons) */
.tabs {
  display: flex;
  flex-wrap: wrap;
  max-width: 100%;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 0.5rem;
  border: 0.0625rem solid var(--border);
  background: var(--bg-deep);
}

.tab-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 500;
  height: 1.75rem;
  padding: 0 0.75rem;
  border-radius: 0.25rem;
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
  padding-bottom: 0.25rem;
}

.chart-svg {
  width: 100%;
  height: auto;
  display: block;
}

.heatmap-svg {
  min-width: 37.5rem;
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
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.legend-box {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 0.125rem;
  display: inline-block;
}

.chart-grid-line {
  stroke: var(--chart-grid);
  stroke-width: 1;
}

.chart-axis-text {
  fill: var(--text-muted);
  font-size: 0.6875rem;
  font-family: var(--font-mono);
}

.chart-empty-text {
  fill: var(--text-muted);
  font-size: 0.8125rem;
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
  gap: 1.5rem;
  flex-wrap: wrap;
}

.donut-svg {
  width: 10.25rem;
  height: 10.25rem;
  flex-shrink: 0;
}

.donut-center-value {
  fill: var(--text);
  font-size: 1.25rem;
  font-weight: 500;
  font-family: var(--font-mono);
}

.donut-center-label {
  fill: var(--text-muted);
  font-size: 0.75rem;
  font-family: var(--font-sans);
}

.ext-legend {
  flex: 1;
  min-width: 10rem;
  display: grid;
  gap: 0.5rem;
}

.ext-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  height: 1.5rem;
  font-size: 0.8125rem;
}

.ext-name {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text);
}

.ext-swatch {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 0.125rem;
  flex-shrink: 0;
}

/* Tables */
.table-wrap {
  height: 20rem;
  overflow: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

th {
  position: sticky;
  top: 0;
  z-index: 1;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--bg-card);
  padding: 0 0.75rem 0.75rem 0;
  border-bottom: 0.0625rem solid var(--border);
  white-space: nowrap;
}

td {
  height: 2.75rem;
  padding: 0.5rem 0.75rem 0.5rem 0;
  border-bottom: 0.0625rem solid var(--border);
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
  padding-left: 0.75rem;
}

.progress-track {
  width: 100%;
  min-width: 4.5rem;
  height: 0.25rem;
  background: var(--hm-0);
  border-radius: 0.125rem;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 0.125rem;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.375rem;
  background: var(--bg-raised);
  border: 0.0625rem solid var(--border);
  color: var(--text-secondary);
  font-size: 0.6875rem;
  font-weight: 500;
  font-family: var(--font-mono);
  margin-right: 0.75rem;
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
  font-size: 0.75rem;
  color: var(--text-muted);
}

.path-cell {
  max-width: 20rem;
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
  padding-left: 1.25rem;
}

.timeline::before {
  content: "";
  position: absolute;
  left: 0.3125rem;
  top: 0.5rem;
  bottom: 0.5rem;
  width: 0.0625rem;
  background: var(--border-strong);
}

.milestone-item {
  position: relative;
  padding: 0 0 1.25rem 1rem;
}

.milestone-item:last-child {
  padding-bottom: 0;
}

.milestone-dot {
  position: absolute;
  left: -1.1875rem;
  top: 0.375rem;
  width: 0.5625rem;
  height: 0.5625rem;
  border-radius: 0.125rem;
  background: var(--bg-raised);
  border: 0.09375rem solid var(--text-muted);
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
  gap: 0.5rem;
  flex-wrap: wrap;
}

.milestone-title {
  font-weight: 500;
  font-size: 0.875rem;
  color: var(--text);
}

.milestone-desc {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

/* Commit filter */
.filter-bar {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.input, .select {
  height: 2.25rem;
  background: var(--bg-deep);
  border: 0.0625rem solid var(--border-strong);
  color: var(--text);
  border-radius: 0.5rem;
  padding: 0 0.75rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  transition: border-color 140ms var(--ease);
}

.select {
  appearance: none;
  cursor: pointer;
  padding-right: 2rem;
  background-image:
    linear-gradient(45deg, transparent 50%, var(--text-muted) 50%),
    linear-gradient(135deg, var(--text-muted) 50%, transparent 50%);
  background-position:
    calc(100% - 0.875rem) 50%,
    calc(100% - 0.625rem) 50%;
  background-size: 0.25rem 0.25rem;
  background-repeat: no-repeat;
}

.select option {
  color: var(--text);
  background: var(--bg-card);
}

.input::placeholder {
  color: var(--text-muted);
}

.input:focus, .select:focus {
  border-color: var(--accent);
}

.input {
  flex: 1;
  min-width: 13.75rem;
}

/* Quiet category tags (nested 0.25rem radius, neutral + restrained semantic ink) */
.tag {
  display: inline-flex;
  align-items: center;
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  border: 0.0625rem solid var(--border);
  background: var(--bg-raised);
  font-size: 0.75rem;
  font-family: var(--font-mono);
  line-height: 1rem;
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
  border: 0.0625rem solid var(--border-strong);
  border-radius: 0.375rem;
  padding: 0.375rem 0.625rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  box-shadow: var(--shadow-float);
  opacity: 0;
  transform: translate(-50%, calc(-100% - 0.625rem));
  transition: opacity 120ms var(--ease);
  white-space: nowrap;
}

#gs-tooltip.visible {
  opacity: 1;
}

/* Footer */
.footer {
  margin-top: 2.5rem;
  padding-top: 1.25rem;
  border-top: 0.0625rem solid var(--border);
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: var(--text-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

.brand-credit {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  border: 0.0625rem solid var(--border);
  border-radius: 0.375rem;
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  text-decoration: none;
  transition: background-color 120ms var(--ease), border-color 120ms var(--ease), color 120ms var(--ease);
}

.brand-credit:hover {
  background-color: var(--accent-soft);
  border-color: var(--border-strong);
  color: var(--text);
  text-decoration: none;
}

.brand-credit:focus-visible {
  outline: 0.125rem solid var(--accent);
  outline-offset: 0.125rem;
}

.header-share-status {
  position: absolute;
  top: calc(100% + 0.125rem);
  right: 0;
  max-width: min(28rem, calc(100vw - 3rem));
  color: var(--text-muted);
  font-size: 0.75rem;
  text-align: right;
  overflow-wrap: anywhere;
  pointer-events: none;
}

.header-share-status:empty {
  display: none;
}

/* Repository Wrapped layout */
.wrapped-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
  padding: 2.5rem 0 2rem;
  border-bottom: 0.0625rem solid var(--border);
  margin-bottom: 1.5rem;
}

.wrapped-title {
  font-size: clamp(2.25rem, 5vw, 3.5rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.04;
  margin: 0.75rem 0 0;
  color: var(--text);
}

.wrapped-lead {
  color: var(--text-secondary);
  font-size: 1rem;
  line-height: 1.5rem;
  max-width: 35rem;
  margin: 0.75rem 0 0;
}

.wrapped-lead strong {
  font-weight: 500;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.story-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

@media (max-width: 60rem) {
  .story-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 32.5rem) {
  .story-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 32.5rem) {
  .container {
    padding: 1.5rem 1rem 2rem;
  }

  .card {
    padding: 1rem;
  }

  .actions {
    width: 100%;
  }

  .btn {
    flex: 1 1 auto;
  }

  .filter-bar > * {
    flex: 1 1 100%;
    min-width: 0;
  }
}

.story-card {
  background: var(--bg-card);
  border: 0.0625rem solid var(--border);
  border-radius: 0.75rem;
  padding: 1.25rem;
  box-shadow: var(--shadow-card);
}

.story-label {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  line-height: 1.25rem;
}

.story-value {
  font-size: 1.75rem;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.15;
  margin-top: 0.5rem;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}

.story-note {
  font-size: 0.75rem;
  line-height: 1rem;
  color: var(--text-muted);
  margin-top: 0.5rem;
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
  padding: 0.75rem 0;
  border-bottom: 0.0625rem solid var(--border);
  font-size: 0.875rem;
  line-height: 1.375rem;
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
  width: 1rem;
  height: 1rem;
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
