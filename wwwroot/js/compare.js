(function () {
  document.querySelector('[data-run-select]')?.addEventListener('change', e => {
    if (e.target.value) {
      const url = new URL(e.target.value, location.origin);
      url.searchParams.set('tab', new URL(location.href).searchParams.get('tab') || 'ringkasan');
      location.href = url.toString();
    }
  });
  document.querySelectorAll('[data-table-detail]').forEach(box => {
    box.addEventListener('change', () => document.getElementById(box.dataset.tableDetail)?.classList.toggle('show-details', box.checked));
  });

  // Tampilan CU/CS: gabung (per set) atau pisah (per unit). Filter dihitung ulang untuk tbody yang tampil.
  document.querySelectorAll('[data-view-toggle]').forEach(group => {
    const table = document.getElementById(group.dataset.viewToggle);
    if (!table) return;
    const bar = document.querySelector('[data-filter-for="' + table.id + '"]');
    const label = document.querySelector('[data-view-label]');
    const show = view => {
      group.querySelectorAll('[data-view]').forEach(b => {
        b.classList.toggle('active', b.dataset.view === view);
        b.setAttribute('aria-pressed', String(b.dataset.view === view));
      });
      table.querySelectorAll('tbody[data-view]').forEach(tb => tb.classList.toggle('hidden', tb.dataset.view !== view));
      if (label) label.textContent = view === 'pisah' ? 'model' : 'set / model';
      bar?.dispatchEvent(new Event('change'));
      try { localStorage.setItem('op.cmp.view', view); } catch (e) { }
    };
    group.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
    let saved = null;
    try { saved = localStorage.getItem('op.cmp.view'); } catch (e) { }
    if (saved === 'gabung' || saved === 'pisah') show(saved);
  });

  // Atur kolom: kolom utama (model, qty, sales, MP, OP) selalu tampil; kelompok lain bisa dinyalakan.
  document.querySelectorAll('[data-columns-for]').forEach(menu => {
    const table = document.getElementById(menu.dataset.columnsFor);
    if (!table) return;
    const boxes = Array.from(menu.querySelectorAll('[data-col]'));
    const all = menu.querySelector('[data-col-all]');
    const count = menu.querySelector('[data-columns-count]');
    const apply = () => {
      boxes.forEach(b => table.classList.toggle('show-' + b.dataset.col, b.checked));
      const n = boxes.filter(b => b.checked).length;
      all.checked = n === boxes.length;
      all.indeterminate = n > 0 && n < boxes.length;
      if (count) count.textContent = n ? '+' + n : '';
      const span = table.classList.contains('show-selisih') ? 3 : 2;
      table.querySelectorAll('[data-grp]').forEach(th => th.colSpan = span);
      try { localStorage.setItem('op.cmp.cols', JSON.stringify(boxes.filter(b => b.checked).map(b => b.dataset.col))); } catch (e) { }
    };
    try { const saved = JSON.parse(localStorage.getItem('op.cmp.cols') || '[]'); boxes.forEach(b => b.checked = saved.includes(b.dataset.col)); } catch (e) { }
    boxes.forEach(b => b.addEventListener('change', apply));
    all.addEventListener('change', () => { boxes.forEach(b => b.checked = all.checked); apply(); });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', e => { if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });
    apply();
  });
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
    btn.querySelector('[data-compare-label]').textContent = n >= 2 ? 'Bandingkan ' + n + ' simulasi' : 'Bandingkan terpilih';
    document.getElementById('logSelectionStatus').textContent = n > 6 ? n + ' dipilih. Kurangi pilihan hingga maksimal 6 simulasi.'
      : n < 2 ? n + ' dipilih. Pilih minimal 2 dan maksimal 6 simulasi.' : n === 6 ? '6 simulasi dipilih (maksimal). Hapus salah satu pilihan untuk mengganti.' : n + ' simulasi dipilih. Siap dibandingkan.';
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
