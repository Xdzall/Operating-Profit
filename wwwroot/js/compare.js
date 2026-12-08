// Comparison page: per set / per unit view, column chooser, history selection for side-by-side logs, download toasts.
(function () {
  const tablesOf = ids => ids.split(/\s+/).map(id => document.getElementById(id)).filter(Boolean);

  // A download link cannot report when the file is ready; a short toast confirms the click did something.
  document.querySelectorAll('a[data-toast]').forEach(a => a.addEventListener('click', () => window.OpUI?.toast(a.dataset.toast)));

  // CU/CS view: combined (per set) or per unit. The filter is re-applied to the visible tbody.
  document.querySelectorAll('[data-view-toggle]').forEach(group => {
    const tables = tablesOf(group.dataset.viewToggle);
    if (!tables.length) return;
    const bar = document.querySelector('[data-filter-for="' + group.dataset.viewToggle + '"]');
    const show = view => {
      group.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
      tables.forEach(t => t.querySelectorAll('tbody[data-view]').forEach(tb => tb.classList.toggle('hidden', tb.dataset.view !== view)));
      document.querySelectorAll('[data-view-label]').forEach(l => { l.textContent = view === 'pisah' ? 'units' : 'models'; });
      document.querySelectorAll('[data-view-text]').forEach(l => { l.textContent = l.dataset[view === 'pisah' ? 'pisah' : 'gabung']; });
      bar?.dispatchEvent(new Event('change'));
      try { localStorage.setItem('op.cmp.view', view); } catch (e) { }
    };
    group.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
    let saved = null;
    try { saved = localStorage.getItem('op.cmp.view'); } catch (e) { }
    if (saved === 'gabung' || saved === 'pisah') show(saved);
  });

  // Column chooser: model, qty, sales, marginal profit and OP are always shown; the other groups can be switched on.
  document.querySelectorAll('[data-columns-for]').forEach(menu => {
    const tables = tablesOf(menu.dataset.columnsFor);
    if (!tables.length) return;
    const boxes = Array.from(menu.querySelectorAll('[data-col]'));
    const all = menu.querySelector('[data-col-all]');
    const count = menu.querySelector('[data-columns-count]');
    const apply = () => {
      boxes.forEach(b => tables.forEach(t => t.classList.toggle('show-' + b.dataset.col, b.checked)));
      const n = boxes.filter(b => b.checked).length;
      all.checked = n === boxes.length;
      all.indeterminate = n > 0 && n < boxes.length;
      if (count) { count.textContent = '+' + n; count.classList.toggle('hidden', n === 0); }
      // Group headers (Before / After) span the visible metric columns: 4 main ones plus the optional ones switched on.
      const extra = boxes.filter(b => b.checked && b.dataset.col !== 'klas').length;
      tables.forEach(t => t.querySelectorAll('[data-grp]').forEach(th => { th.colSpan = 4 + extra; }));
      try { localStorage.setItem('op.cmp.cols2', JSON.stringify(boxes.filter(b => b.checked).map(b => b.dataset.col))); } catch (e) { }
    };
    try { const saved = JSON.parse(localStorage.getItem('op.cmp.cols2') || '[]'); boxes.forEach(b => { b.checked = saved.includes(b.dataset.col); }); } catch (e) { }
    boxes.forEach(b => b.addEventListener('change', apply));
    all.addEventListener('change', () => { boxes.forEach(b => { b.checked = all.checked; }); apply(); });
    apply();
  });

  // History: choose 2–6 logs to compare side by side.
  const boxes = Array.from(document.querySelectorAll('input[data-log]'));
  const btn = document.getElementById('btnCompareLogs');
  const clear = document.getElementById('clearLogSelection');
  const status = document.getElementById('logSelectionStatus');
  if (!btn) return;
  const update = () => {
    const n = boxes.filter(b => b.checked).length;
    boxes.forEach(b => { b.disabled = n >= 6 && !b.checked; });
    if (clear) { clear.disabled = n === 0; clear.classList.toggle('hidden', n === 0); }
    btn.disabled = n < 2 || n > 6;
    btn.classList.toggle('btn-primary', n >= 2); btn.classList.toggle('btn-secondary', n < 2);
    btn.querySelector('[data-compare-label]').textContent = n >= 2 ? 'Compare ' + n + ' logs' : 'Compare selected';
    btn.title = n < 2 ? 'Tick 2 to 6 logs to compare them side by side' : '';
    status.textContent = n === 0 ? '' : n === 1 ? '1 selected, pick at least one more' : n === 6 ? '6 selected (maximum)' : n + ' selected';
  };
  boxes.forEach(b => b.addEventListener('change', update));
  clear?.addEventListener('click', () => { boxes.forEach(b => { b.checked = false; }); update(); });
  window.addEventListener('pageshow', update);
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    const url = new URL(location.href);
    url.searchParams.set('bandingkan', boxes.filter(b => b.checked).map(b => b.value).join(','));
    url.searchParams.set('tab', 'log');
    location.href = url.toString();
  });
  update();
})();
