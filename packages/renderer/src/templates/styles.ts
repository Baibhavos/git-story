export const REPORT_CSS = `
:root {
  --bg: #08090d;
  --bg-elevated: #0f1219;
  --bg-card: #121620;
  --bg-card-hover: #171c29;
  --border: rgba(148, 163, 184, 0.14);
  --border-strong: rgba(148, 163, 184, 0.25);
  --text: #f1f5f9;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --accent: #8b5cf6;
  --accent-2: #38bdf8;
  --accent-soft: rgba(139, 92, 246, 0.14);
  --positive: #34d399;
  --negative: #f87171;
  --warning: #fbbf24;
  --hm-0: #1a2030;
  --hm-1: #3b2a73;
  --hm-2: #5b3ec2;
  --hm-3: #7c5cff;
  --hm-4: #38bdf8;
  --shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
}

[data-theme="light"] {
  --bg: #f8fafc;
  --bg-elevated: #ffffff;
  --bg-card: #ffffff;
  --bg-card-hover: #f1f5f9;
  --border: rgba(15, 23, 42, 0.1);
  --border-strong: rgba(15, 23, 42, 0.18);
  --text: #0f172a;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --accent: #6d28d9;
  --accent-2: #0284c7;
  --accent-soft: rgba(109, 40, 217, 0.08);
  --positive: #059669;
  --negative: #dc2626;
  --warning: #d97706;
  --hm-0: #e2e8f0;
  --hm-1: #ddd6fe;
  --hm-2: #a78bfa;
  --hm-3: #7c3aed;
  --hm-4: #0284c7;
  --shadow: 0 6px 24px rgba(15, 23, 42, 0.06);
}

* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

body {
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -15%, rgba(139, 92, 246, 0.16), transparent),
    radial-gradient(ellipse 50% 40% at 90% 10%, rgba(56, 189, 248, 0.08), transparent);
  background-attachment: fixed;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
}

.container {
  max-width: 1220px;
  margin: 0 auto;
  padding: 28px 24px 64px;
}

/* Header */
.topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 28px;
  flex-wrap: wrap;
}

.brand-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 8px;
}

.brand-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  box-shadow: 0 0 12px var(--accent);
}

.repo-title {
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 800;
  letter-spacing: -0.03em;
  margin: 0;
  line-height: 1.1;
}

.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  margin-top: 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  font-size: 12px;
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
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 600;
  padding: 8px 13px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
}

.btn:hover {
  background: var(--bg-card-hover);
  border-color: var(--border-strong);
  transform: translateY(-1px);
}

.btn-primary {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  border-color: transparent;
  color: #ffffff;
}

.btn-primary:hover {
  opacity: 0.92;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
}

/* Warning Banner */
.banner {
  border: 1px solid rgba(251, 191, 36, 0.35);
  background: rgba(251, 191, 36, 0.08);
  color: var(--text);
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 13px;
  margin-bottom: 20px;
}

/* Overview Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 14px;
  margin-bottom: 24px;
}

.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 18px 20px;
  box-shadow: var(--shadow);
  transition: border-color 0.18s ease, transform 0.18s ease;
}

.kpi-card:hover {
  border-color: var(--border-strong);
  transform: translateY(-1px);
}

.kpi-label {
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-muted);
}

.kpi-value {
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin-top: 6px;
  line-height: 1.1;
}

.kpi-sub {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 6px;
}

.delta-up { color: var(--positive); font-weight: 600; }
.delta-down { color: var(--negative); font-weight: 600; }

/* Sections & Cards */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow);
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.card-subtitle {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--text-muted);
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.grid-2 .card {
  margin-bottom: 0;
}

@media (max-width: 900px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}

/* Tabs */
.tabs {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
}

.tab-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 7px;
  cursor: pointer;
}

.tab-btn.active {
  background: var(--accent-soft);
  color: var(--accent);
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
  min-width: 560px;
}

.hm-cell {
  transition: opacity 0.12s ease, stroke 0.12s ease;
  cursor: default;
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
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
}

.legend-box {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
  display: inline-block;
}

.chart-grid-line {
  stroke: var(--border);
  stroke-width: 1;
}

.chart-axis-text {
  fill: var(--text-muted);
  font-size: 10.5px;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.chart-empty-text {
  fill: var(--text-muted);
  font-size: 13px;
}

.chart-bar, .chart-dot {
  transition: opacity 0.14s ease;
}

.chart-bar:hover, .chart-dot:hover {
  opacity: 0.78;
}

/* Donut + Legend */
.donut-layout {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.donut-svg {
  width: 172px;
  height: 172px;
  flex-shrink: 0;
}

.donut-center-value {
  fill: var(--text);
  font-size: 22px;
  font-weight: 800;
}

.donut-center-label {
  fill: var(--text-muted);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.ext-legend {
  flex: 1;
  min-width: 180px;
  display: grid;
  gap: 8px;
}

.ext-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.ext-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ext-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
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
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-muted);
  padding: 10px 10px 10px 0;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

td {
  padding: 11px 10px 11px 0;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

tr:last-child td {
  border-bottom: none;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  width: 100%;
  min-width: 72px;
  height: 6px;
  background: var(--hm-0);
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent), var(--accent-2));
  border-radius: 999px;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 11px;
  font-weight: 800;
  margin-right: 10px;
  flex-shrink: 0;
}

.contrib-cell {
  display: flex;
  align-items: center;
}

.contrib-email {
  display: block;
  font-size: 11px;
  color: var(--text-muted);
}

.path-cell {
  max-width: 340px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Milestones */
.timeline {
  display: grid;
  gap: 0;
  position: relative;
  padding-left: 22px;
}

.timeline::before {
  content: "";
  position: absolute;
  left: 6px;
  top: 8px;
  bottom: 8px;
  width: 2px;
  background: var(--border);
}

.milestone-item {
  position: relative;
  padding: 0 0 18px 14px;
}

.milestone-item:last-child {
  padding-bottom: 0;
}

.milestone-dot {
  position: absolute;
  left: -21px;
  top: 5px;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--accent);
  border: 2px solid var(--bg-card);
  box-shadow: 0 0 0 2px var(--accent-soft);
}

.milestone-dot.release-tag { background: var(--positive); }
.milestone-dot.major-refactor { background: var(--warning); }
.milestone-dot.major-addition { background: var(--accent-2); }
.milestone-dot.new-contributor { background: #f472b6; }

.milestone-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.milestone-title {
  font-weight: 600;
  font-size: 14px;
}

.milestone-date {
  font-size: 12px;
  color: var(--text-muted);
}

.milestone-desc {
  font-size: 12.5px;
  color: var(--text-secondary);
  margin-top: 2px;
}

/* Commit filter */
.filter-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.input, .select {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 9px;
  padding: 7px 12px;
  font-size: 13px;
  outline: none;
}

.input:focus, .select:focus {
  border-color: var(--accent);
}

.input {
  flex: 1;
  min-width: 200px;
}

.badge {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  letter-spacing: 0.04em;
}

.badge-fix { background: rgba(248, 113, 113, 0.14); color: var(--negative); }
.badge-feat { background: rgba(52, 211, 153, 0.14); color: var(--positive); }
.badge-docs { background: rgba(56, 189, 248, 0.14); color: var(--accent-2); }
.badge-refactor { background: rgba(251, 191, 36, 0.14); color: var(--warning); }

/* Tooltip */
#gs-tooltip {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  background: #0f172a;
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.3);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  opacity: 0;
  transform: translate(-50%, calc(-100% - 10px));
  transition: opacity 0.1s ease;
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
  color: var(--text-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

/* Wrapped Hero */
.wrapped-hero {
  text-align: center;
  padding: 46px 24px 36px;
  border-radius: 22px;
  border: 1px solid var(--border);
  background:
    radial-gradient(circle at 20% 20%, rgba(139, 92, 246, 0.22), transparent 55%),
    radial-gradient(circle at 80% 80%, rgba(56, 189, 248, 0.18), transparent 55%),
    var(--bg-card);
  margin-bottom: 24px;
}

.wrapped-title {
  font-size: clamp(34px, 5vw, 56px);
  font-weight: 900;
  letter-spacing: -0.04em;
  margin: 8px 0;
  background: linear-gradient(120deg, var(--text), #c4b5fd, #7dd3fc);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.story-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.story-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 24px;
  box-shadow: var(--shadow);
}

.story-kicker {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent);
}

.story-big {
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin: 8px 0 4px;
  word-break: break-word;
}

.story-note {
  font-size: 13px;
  color: var(--text-secondary);
}

.highlights-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}

.highlights-list li {
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  font-size: 14px;
}

@media print {
  .actions, .tabs, .filter-bar { display: none !important; }
  body { background: #ffffff; color: #000000; }
  .card, .kpi-card { break-inside: avoid; box-shadow: none; }
}
`;
