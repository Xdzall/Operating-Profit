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
  const boxes = Array.from(document.querySelectorAll('input[data-log]'));
  const btn = document.getElementById('btnCompareLogs');
  if (!btn) return;
  const update = () => {
    const n = boxes.filter(b => b.checked).length;
    btn.disabled = n < 2 || n > 6;
    btn.querySelector('[data-compare-label]').textContent = n >= 2 ? 'Bandingkan ' + n + ' simulasi' : 'Bandingkan terpilih';
    document.getElementById('logSelectionStatus').textContent = n > 6 ? n + ' dipilih. Kurangi pilihan hingga maksimal 6 simulasi.'
      : n < 2 ? n + ' dipilih. Pilih minimal 2 dan maksimal 6 simulasi.' : n + ' simulasi dipilih. Siap dibandingkan.';
  };
  boxes.forEach(b => b.addEventListener('change', update));
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    const url = new URL(location.href);
    url.searchParams.set('bandingkan', boxes.filter(b => b.checked).map(b => b.value).join(','));
    url.searchParams.set('tab', 'log');
    location.href = url.toString();
  });
  update();
})();
