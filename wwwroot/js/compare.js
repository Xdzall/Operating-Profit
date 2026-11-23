(function () {
  const tablesOf = ids => ids.split(/\s+/).map(id => document.getElementById(id)).filter(Boolean);

  document.querySelector('[data-run-select]')?.addEventListener('change', e => {
    if (e.target.value) {
      const url = new URL(e.target.value, location.origin);
      url.searchParams.set('tab', new URL(location.href).searchParams.get('tab') || 'ringkasan');
      location.href = url.toString();
    }
  });

  // CU/CS view: combined (per set) or per unit. The filter is re-applied to the visible tbody of every table.
  document.querySelectorAll('[data-view-toggle]').forEach(group => {
    const tables = tablesOf(group.dataset.viewToggle);
    if (!tables.length) return;
    const bar = document.querySelector('[data-filter-for="' + group.dataset.viewToggle + '"]');
    const label = document.querySelector('[data-view-label]');
    const show = view => {
      group.querySelectorAll('[data-view]').forEach(b => {
        b.classList.toggle('active', b.dataset.view === view);
        b.setAttribute('aria-pressed', String(b.dataset.view === view));
      });
      tables.forEach(t => t.querySelectorAll('tbody[data-view]').forEach(tb => tb.classList.toggle('hidden', tb.dataset.view !== view)));
      if (label) label.textContent = view === 'pisah' ? 'models' : 'sets / models';
      bar?.dispatchEvent(new Event('change'));
      try { localStorage.setItem('op.cmp.view', view); } catch (e) { }
    };
    group.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
    let saved = null;
    try { saved = localStorage.getItem('op.cmp.view'); } catch (e) { }
    if (saved === 'gabung' || saved === 'pisah') show(saved);
  });

  // Column settings: main columns (model, qty, sales, MP, OP) are always shown; other groups can be switched on.
  document.querySelectorAll('[data-columns-for]').forEach(menu => {
    const tables = tablesOf(menu.dataset.columnsFor);
    const container = document.getElementById(menu.dataset.columnsContainer || '') || null;
    if (!tables.length) return;
    const boxes = Array.from(menu.querySelectorAll('[data-col]'));
    const all = menu.querySelector('[data-col-all]');
    const count = menu.querySelector('[data-columns-count]');
    const apply = () => {
      boxes.forEach(b => (container ? [container] : tables).forEach(t => t.classList.toggle('show-' + b.dataset.col, b.checked)));
      const n = boxes.filter(b => b.checked).length;
      all.checked = n === boxes.length;
      all.indeterminate = n > 0 && n < boxes.length;
      if (count) count.textContent = n ? '+' + n : '';
      // Group headers (Before / After) span the visible metric columns: 4 main + the optional ones switched on.
      const extra = boxes.filter(b => b.checked && b.dataset.col !== 'klas').length;
      tables.forEach(t => t.querySelectorAll('[data-grp]').forEach(th => { th.colSpan = 4 + extra; }));
      try { localStorage.setItem('op.cmp.cols2', JSON.stringify(boxes.filter(b => b.checked).map(b => b.dataset.col))); } catch (e) { }
    };
    try { const saved = JSON.parse(localStorage.getItem('op.cmp.cols2') || '[]'); boxes.forEach(b => b.checked = saved.includes(b.dataset.col)); } catch (e) { }
    boxes.forEach(b => b.addEventListener('change', apply));
    all.addEventListener('change', () => { boxes.forEach(b => b.checked = all.checked); apply(); });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', e => { if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });
    apply();
  });

  // Side-by-side tables: keep vertical scrolling in sync so rows stay aligned.
  document.querySelectorAll('[data-sync-scroll]').forEach(group => {
    const wraps = Array.from(group.querySelectorAll('.table-wrap'));
    let lock = null;
    wraps.forEach(w => w.addEventListener('scroll', () => {
      if (lock && lock !== w) return;
      lock = w;
      wraps.forEach(o => { if (o !== w && Math.abs(o.scrollTop - w.scrollTop) > 1) o.scrollTop = w.scrollTop; });
      requestAnimationFrame(() => { lock = null; });
    }, { passive: true }));
  });

  // History: choose 2–6 logs to compare side by side.
  const boxes = Array.from(document.querySelectorAll('input[data-log]'));
  const btn = document.getElementById('btnCompareLogs');
  const clear = document.getElementById('clearLogSelection');
  if (!btn) return;
  const update = () => {
    const n = boxes.filter(b => b.checked).length;
    boxes.forEach(b => {
      b.disabled = n >= 6 && !b.checked;
      b.closest('tr')?.classList.toggle('is-selected', b.checked);
    });
    if (clear) clear.disabled = n === 0;
    btn.disabled = n < 2 || n > 6;
    btn.querySelector('[data-compare-label]').textContent = n >= 2 ? 'Compare ' + n + ' simulations' : 'Compare selected';
    document.getElementById('logSelectionStatus').textContent = n > 6 ? n + ' selected. Reduce the selection to at most 6 simulations.'
      : n < 2 ? n + ' selected. Choose at least 2 and at most 6 simulations.' : n === 6 ? '6 simulations selected (maximum). Clear one to choose another.' : n + ' simulations selected. Ready to compare.';
  };
  boxes.forEach(b => b.addEventListener('change', update));
  clear?.addEventListener('click', () => { boxes.forEach(b => b.checked = false); update(); boxes.find(b => !b.closest('tr').classList.contains('hidden'))?.focus(); });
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
