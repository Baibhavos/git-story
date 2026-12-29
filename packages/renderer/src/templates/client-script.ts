export const REPORT_CLIENT_SCRIPT = `
(function () {
  const root = document.documentElement;
  const savedTheme = (() => {
    try { return localStorage.getItem('git-story-theme'); } catch { return null; }
  })();
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  // Theme toggle
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const syncLabel = () => {
      const current = root.getAttribute('data-theme') || 'dark';
      themeBtn.textContent = current === 'light' ? 'Dark mode' : 'Light mode';
    };
    syncLabel();
    themeBtn.addEventListener('click', () => {
      const next = (root.getAttribute('data-theme') || 'dark') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('git-story-theme', next); } catch {}
      syncLabel();
    });
  }

  // Interactive tooltip
  const tooltip = document.getElementById('gs-tooltip');
  if (tooltip) {
    const show = (text, x, y) => {
      tooltip.textContent = text;
      tooltip.style.left = (x / window.innerWidth) * 100 + '%';
      tooltip.style.top = (y / window.innerHeight) * 100 + '%';
      tooltip.classList.add('visible');
    };
    const hide = () => tooltip.classList.remove('visible');

    document.addEventListener('mousemove', (e) => {
      const target = e.target && e.target.closest ? e.target.closest('[data-tooltip]') : null;
      if (target) {
        show(target.getAttribute('data-tooltip') || '', e.clientX, e.clientY);
      } else {
        hide();
      }
    });
    document.addEventListener('scroll', hide, { passive: true });
  }

  // Tab switching
  document.querySelectorAll('[data-tab-group]').forEach((group) => {
    const groupId = group.getAttribute('data-tab-group');
    const buttons = group.querySelectorAll('.tab-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab-target');
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('[data-tab-panel-group="' + groupId + '"]').forEach((panel) => {
          panel.classList.toggle('active', panel.getAttribute('data-tab-panel') === target);
        });
      });
    });
  });

  document.querySelectorAll('[data-chart-select]').forEach((select) => {
    const groupId = select.getAttribute('data-chart-select');
    select.addEventListener('change', () => {
      document.querySelectorAll('[data-tab-panel-group]').forEach((panel) => {
        if (panel.getAttribute('data-tab-panel-group') === groupId) {
          panel.classList.toggle('active', panel.getAttribute('data-tab-panel') === select.value);
        }
      });
    });
  });

  // Commit timeline search & category filter
  const searchInput = document.getElementById('commit-search');
  const categorySelect = document.getElementById('commit-category-filter');
  const commitRows = Array.from(document.querySelectorAll('tr[data-commit-row]'));
  const applyCommitFilter = () => {
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const cat = categorySelect ? categorySelect.value : 'all';
    let shown = 0;
    commitRows.forEach((row) => {
      const text = (row.getAttribute('data-search') || '').toLowerCase();
      const rowCat = row.getAttribute('data-category') || 'other';
      const matchesText = !q || text.includes(q);
      const matchesCat = cat === 'all' || rowCat === cat;
      const visible = matchesText && matchesCat;
      row.style.display = visible ? '' : 'none';
      if (visible) shown++;
    });
    const counter = document.getElementById('commit-filter-count');
    if (counter) {
      counter.textContent = shown + ' of ' + commitRows.length + ' shown';
    }
  };
  if (searchInput) searchInput.addEventListener('input', applyCommitFilter);
  if (categorySelect) categorySelect.addEventListener('change', applyCommitFilter);

  // Download helper for embedded shareable SVG & PNG export
  const getExportSvgString = () => {
    const el = document.getElementById('gs-export-svg');
    return el instanceof HTMLTextAreaElement ? el.value : null;
  };

  const triggerDownload = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const shareStatus = document.getElementById('share-status');
  const setShareStatus = (message) => {
    if (shareStatus) shareStatus.textContent = message;
  };

  const shareSvgBtn = document.getElementById('share-svg');
  if (shareSvgBtn) {
    shareSvgBtn.addEventListener('click', async () => {
      const svg = getExportSvgString();
      if (!svg) {
        setShareStatus('The report SVG could not be found.');
        return;
      }

      const filename = shareSvgBtn.getAttribute('data-filename') || 'git-story-report.svg';
      if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
        try {
          const file = new File([svg], filename, { type: 'image/svg+xml' });
          const shareData = {
            files: [file],
            title: document.title,
            text: 'Made with Git Story: https://github.com/Baibhavos/git-story',
          };
          if (navigator.canShare(shareData)) {
            await navigator.share(shareData);
            setShareStatus('Your SVG was shared.');
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          const message = err instanceof Error ? err.message : String(err);
          setShareStatus('Could not share the SVG: ' + message);
          return;
        }
      }

      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setShareStatus('Your SVG was downloaded. Attach it to a social post; the links below share the Git Story project.');
    });
  }

  const svgBtn = document.getElementById('export-svg');
  if (svgBtn) {
    svgBtn.addEventListener('click', () => {
      const svg = getExportSvgString();
      if (!svg) {
        setShareStatus('The report SVG could not be found.');
        return;
      }
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, svgBtn.getAttribute('data-filename') || 'git-story-report.svg');
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setShareStatus('SVG exported.');
    });
  }

  const pngBtn = document.getElementById('export-png');
  if (pngBtn) {
    pngBtn.addEventListener('click', () => {
      setShareStatus('');
      const svg = getExportSvgString();
      if (!svg) {
        setShareStatus('The report SVG could not be found.');
        return;
      }
      const img = new Image();
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setShareStatus('PNG export could not load the report SVG.');
      };
      img.onload = () => {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = (img.naturalWidth || 920) * scale;
        canvas.height = (img.naturalHeight || 430) * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          setShareStatus('PNG export is unavailable because this browser could not create a canvas.');
          return;
        }
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            setShareStatus('PNG export could not create an image from the report SVG.');
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          triggerDownload(pngUrl, pngBtn.getAttribute('data-filename') || 'git-story-report.png');
          setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }, 'image/png');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
  }
})();
`;
