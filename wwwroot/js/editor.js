// Editor simulasi: menyimpan state input, merender tabel produk, dan meminta hitung ulang ke server (debounce).
(function () {
  const data = JSON.parse(document.getElementById('editorData').textContent);
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const $ = id => document.getElementById(id);
  const previewStatus = message => {
    if ($('previewStatus')) $('previewStatus').textContent = message;
    $('summary')?.classList.toggle('preview-error', message.startsWith('Gagal'));
  };
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mn = v => (Math.abs(v) < 0.05 ? '0,0' : nf1.format(v));
  const dmn = v => (Math.abs(v) < 0.05 ? '0,0' : (v > 0 ? '+' : '') + nf1.format(v));
  const tone = (el, v) => { el.classList.remove('tone-up', 'tone-down', 'tone-flat'); el.classList.add(Math.abs(v) < 0.05 ? 'tone-flat' : v > 0 ? 'tone-up' : 'tone-down'); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const draftKey = 'op.draft.' + data.datasetId;

  // ---------- State ----------
  const blank = () => ({ monthStart: 1, monthEnd: 12, fxGlobal: null, fxMonth: Array(12).fill(null), products: {} });
  let state = blank();
  if (data.initial) {
    state = {
      monthStart: data.initial.monthStart, monthEnd: data.initial.monthEnd, fxGlobal: data.initial.fxGlobal,
      fxMonth: (data.initial.fxMonth || []).concat(Array(12)).slice(0, 12).map(v => v || null),
      products: {}
    };
    Object.entries(data.initial.products || {}).forEach(([k, v]) => state.products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0 });
  } else {
    try { const saved = JSON.parse(localStorage.getItem(draftKey) || 'null'); if (saved && saved.fxMonth) state = saved; } catch (e) { }
  }
  const keys = new Set(data.products.map(p => p.k));
  Object.keys(state.products).forEach(k => { if (!keys.has(k)) delete state.products[k]; });

  const saveDraft = () => { if (data.initial) return; try { localStorage.setItem(draftKey, JSON.stringify(state)); } catch (e) { } };
  const changedCount = () => Object.values(state.products).filter(v => v.dQty || v.dPrice).length;
  const inPeriod = i => i + 1 >= state.monthStart && i + 1 <= state.monthEnd;
  const sumPeriod = arr => arr.reduce((a, v, i) => a + (inPeriod(i) ? v : 0), 0);

  // ---------- Periode & kurs ----------
  const monthsEl = $('months');
  monthsEl.innerHTML = data.months.map((m, i) => `
    <div class="month" data-i="${i}">
      <div class="month-name">${m.name}</div>
      <div class="month-fx" id="fx-base-${i}">Dasar ${nf0.format(m.fx)}</div>
      <input class="input" type="number" min="0" step="1" inputmode="numeric" data-fx="${i}" aria-label="Kurs ${m.name}, IDR per USD" aria-describedby="fx-base-${i}" />
    </div>`).join('');

  function renderPeriod() {
    $('monthStart').value = state.monthStart;
    $('monthEnd').value = state.monthEnd;
    $('fxGlobal').value = state.fxGlobal ?? '';
    monthsEl.querySelectorAll('.month').forEach(el => {
      const i = +el.dataset.i, on = inPeriod(i);
      el.classList.toggle('on', on);
      const input = el.querySelector('input');
      input.disabled = !on;
      input.value = state.fxMonth[i] ?? '';
      input.classList.toggle('changed', !!state.fxMonth[i]);
      input.placeholder = on ? nf0.format(state.fxGlobal || data.months[i].fx) : nf0.format(data.months[i].fx);
    });
    const period = state.monthStart === state.monthEnd ? data.months[state.monthStart - 1].name
      : data.months[state.monthStart - 1].name + '–' + data.months[state.monthEnd - 1].name;
    const count = state.monthEnd - state.monthStart + 1;
    $('sumPeriod').textContent = 'Periode ' + period;
    $('periodCount').textContent = count + ' bulan · ' + period;
    $('sourcePeriod').textContent = period + ' · ' + count + ' bulan';
    renderCustomFxCount();
  }

  function renderCustomFxCount() {
    const n = state.fxMonth.filter((v, i) => v > 0 && inPeriod(i)).length;
    if ($('customFxCount')) $('customFxCount').textContent = n + ' dari ' + (state.monthEnd - state.monthStart + 1) + ' bulan diisi';
  }

  $('monthStart').addEventListener('change', e => { state.monthStart = +e.target.value; if (state.monthEnd < state.monthStart) state.monthEnd = state.monthStart; changed(true); });
  $('monthEnd').addEventListener('change', e => { state.monthEnd = +e.target.value; if (state.monthStart > state.monthEnd) state.monthStart = state.monthEnd; changed(true); });
  $('fxGlobal').addEventListener('input', e => { const v = parseFloat(e.target.value); state.fxGlobal = v > 0 ? v : null; renderPeriodLight(); changed(false); });
  monthsEl.addEventListener('input', e => {
    const i = e.target.dataset.fx; if (i === undefined) return;
    const v = parseFloat(e.target.value); state.fxMonth[+i] = v > 0 ? v : null;
    e.target.classList.toggle('changed', !!state.fxMonth[+i]);
    renderCustomFxCount();
    changed(false);
  });
  function renderPeriodLight() {
    monthsEl.querySelectorAll('.month').forEach(el => {
      const i = +el.dataset.i;
      el.querySelector('input').placeholder = nf0.format(inPeriod(i) ? (state.fxGlobal || data.months[i].fx) : data.months[i].fx);
    });
  }

  // ---------- Tabel produk ----------
  const body = $('productBody');
  body.innerHTML = data.products.map((p, idx) => `
    <tr data-idx="${idx}">
      <td class="nowrap"><div class="cell-main">${esc(p.k)} <span class="tag ${p.t === 'Set' ? 'tag-set' : ''}">${p.t === 'Set' ? 'SET' : 'MODEL'}</span><span class="sr-only row-status"></span></div>
          <div class="cell-sub">${esc(p.m)}</div><div class="mobile-base" data-c="mobilebase"></div></td>
      <td class="product-detail"><div>${esc(p.s)}</div><div class="cell-sub">${esc(p.c)} · ${esc(p.r)}</div></td>
      <td class="num product-base" data-c="qty"></td>
      <td class="num product-detail" data-c="sales"></td>
      <td class="num product-base" data-c="price"></td>
      <td class="num bl nowrap editable-col"><input class="input sm num" type="number" step="1" data-in="q" aria-label="Perubahan qty per bulan ${esc(p.k)}" placeholder="0" /></td>
      <td class="num editable-col"><span class="suffix" data-suffix="%"><input class="input sm num" type="number" min="-99.9" step="0.1" data-in="p" aria-label="Perubahan harga ${esc(p.k)}, persen" placeholder="0" /></span></td>
      <td class="num product-base" data-c="psim"></td>
      <td><button class="btn btn-ghost btn-sm" type="button" data-reset title="Reset model" aria-label="Reset ${esc(p.k)}">Reset</button></td>
    </tr>`).join('') + '<tr class="empty-row hidden"><td colspan="9">Tidak ada produk yang cocok dengan filter.</td></tr>';
  const rows = Array.from(body.querySelectorAll('tr[data-idx]'));
  $('showProductDetails')?.addEventListener('change', e => {
    $('productTable').classList.toggle('show-details', e.target.checked);
  });

  function avgPrice(p) { const u = sumPeriod(p.u); return u ? sumPeriod(p.sa) * 1e6 / u : 0; }

  function renderRow(tr) {
    const p = data.products[+tr.dataset.idx];
    const ch = state.products[p.k] || { dQty: 0, dPrice: 0 };
    const qty = sumPeriod(p.q), price = avgPrice(p);
    tr.querySelector('[data-c=qty]').textContent = nf0.format(qty);
    tr.querySelector('[data-c=sales]').textContent = mn(sumPeriod(p.sa));
    tr.querySelector('[data-c=price]').textContent = price ? nf0.format(price) : '–';
    tr.querySelector('[data-c=mobilebase]').textContent = 'Dasar: ' + nf0.format(qty) + ' unit · ' + (price ? 'Rp ' + nf0.format(price) : 'harga –');
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    if (document.activeElement !== qi) qi.value = ch.dQty ? ch.dQty : '';
    if (document.activeElement !== pi) {
      pi.value = ch.dPrice ? +(ch.dPrice * 100).toFixed(4) : '';
      pi.setCustomValidity(''); pi.removeAttribute('aria-invalid');
    }
    qi.classList.toggle('changed', !!ch.dQty);
    pi.classList.toggle('changed', !!ch.dPrice);
    const ps = tr.querySelector('[data-c=psim]');
    ps.textContent = price ? nf0.format(price * (1 + (ch.dPrice || 0))) : '–';
    ps.classList.toggle('v-blue', !!ch.dPrice);
    const isChanged = !!(ch.dQty || ch.dPrice);
    tr.classList.toggle('is-changed', isChanged);
    tr.dataset.changed = isChanged ? '1' : '0';
    tr.querySelector('.row-status').textContent = isChanged ? ', diubah' : '';
    tr.querySelector('[data-reset]').disabled = !isChanged;
  }

  function setChange(key, field, value) {
    const cur = state.products[key] || { dQty: 0, dPrice: 0 };
    cur[field] = value;
    if (!cur.dQty && !cur.dPrice) delete state.products[key]; else state.products[key] = cur;
  }

  body.addEventListener('input', e => {
    const tr = e.target.closest('tr[data-idx]'); if (!tr) return;
    const p = data.products[+tr.dataset.idx];
    const v = parseFloat(e.target.value);
    if (e.target.dataset.in === 'p') {
      const invalid = isFinite(v) && v <= -100;
      e.target.setCustomValidity(invalid ? 'Perubahan harga harus lebih besar dari -100%.' : '');
      e.target.setAttribute('aria-invalid', String(invalid));
      if (invalid) {
        e.target.reportValidity(); updateActions(); previewStatus('Periksa input harga');
        return;
      }
    }
    if (e.target.dataset.in === 'q') setChange(p.k, 'dQty', isFinite(v) ? Math.round(v) : 0);
    if (e.target.dataset.in === 'p') setChange(p.k, 'dPrice', isFinite(v) && v > -100 ? v / 100 : 0);
    renderRow(tr);
    changed(false);
  });
  body.addEventListener('click', e => {
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr'); delete state.products[data.products[+tr.dataset.idx].k];
    renderRow(tr); changed(false);
  });

  // ---------- Filter ----------
  const filters = { q: $('fq'), series: $('fseries'), customer: $('fcustomer'), region: $('fregion'), changed: $('fchanged') };
  function visibleRows() { return rows.filter(r => !r.classList.contains('hidden')); }
  function applyFilter() {
    const q = filters.q.value.trim().toLowerCase();
    let n = 0;
    rows.forEach(tr => {
      const p = data.products[+tr.dataset.idx];
      const ok = (!q || (p.k + ' ' + p.m).toLowerCase().includes(q)) && (!filters.series.value || p.s === filters.series.value)
        && (!filters.customer.value || p.c === filters.customer.value) && (!filters.region.value || p.r === filters.region.value)
        && (!filters.changed.checked || tr.dataset.changed === '1');
      tr.classList.toggle('hidden', !ok);
      if (ok) n++;
    });
    body.querySelector('.empty-row').classList.toggle('hidden', n > 0);
    $('filteredCount').textContent = nf0.format(n);
    const active = [filters.series.value, filters.customer.value, filters.region.value].filter(Boolean).length;
    if ($('activeFilters')) $('activeFilters').textContent = active ? active + ' aktif' : '';
    $('clearFilters')?.classList.toggle('hidden', !q && !active && !filters.changed.checked);
    $('bulkApply').disabled = n === 0;
  }
  $('filters').addEventListener('input', applyFilter);
  $('filters').addEventListener('change', applyFilter);
  $('clearFilters')?.addEventListener('click', () => {
    filters.q.value = ''; filters.series.value = ''; filters.customer.value = ''; filters.region.value = ''; filters.changed.checked = false;
    applyFilter(); filters.q.focus();
  });

  $('bulkApply').addEventListener('click', () => {
    const q = parseFloat($('bulkQty').value), pr = parseFloat($('bulkPrice').value);
    if (!$('bulkPrice').checkValidity()) { $('bulkPrice').reportValidity(); return; }
    if (!isFinite(q) && !isFinite(pr)) { $('bulkQty').focus(); return; }
    const targets = visibleRows();
    targets.forEach(tr => {
      const k = data.products[+tr.dataset.idx].k;
      if (isFinite(q)) setChange(k, 'dQty', Math.round(q));
      if (isFinite(pr) && pr > -100) setChange(k, 'dPrice', pr / 100);
      renderRow(tr);
    });
    $('bulkQty').value = ''; $('bulkPrice').value = '';
    $('bulkFeedback').textContent = 'Perubahan diterapkan ke ' + nf0.format(targets.length) + ' produk.';
    changed(false);
  });
  $('resetProducts').addEventListener('click', () => { state.products = {}; rows.forEach(renderRow); applyFilter(); changed(false); });
  $('btnResetAll').addEventListener('click', () => { state = blank(); renderAll(); changed(true); });

  // ---------- Ringkasan (server) ----------
  let timer = null, seq = 0;
  function payload() {
    const products = {};
    Object.entries(state.products).forEach(([k, v]) => { if (v.dQty || v.dPrice) products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0 }; });
    return { monthStart: state.monthStart, monthEnd: state.monthEnd, fxGlobal: state.fxGlobal, fxMonth: state.fxMonth, products };
  }
  async function preview() {
    const my = ++seq;
    $('summary').classList.add('loading');
    $('summary').setAttribute('aria-busy', 'true');
    previewStatus('Menghitung…');
    try {
      const res = await fetch(data.urls.preview, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(payload())
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const r = await res.json();
      if (my !== seq) return;
      const d = r.sim.op - r.base.op;
      $('sumOpSim').textContent = mn(r.sim.op);
      $('sumOpDelta').textContent = (d > 0.05 ? '↑ ' : d < -0.05 ? '↓ ' : '') + dmn(d);
      $('sumBaseHint').textContent = 'vs dasar ' + mn(r.base.op);
      tone($('sumOpDelta'), d);
      $('sumBig').classList.toggle('neg', r.sim.op < 0);
      $('sumOpBase').textContent = mn(r.base.op);
      $('sumSalesB').textContent = mn(r.base.sales);
      $('sumSales').textContent = mn(r.sim.sales);
      $('sumMp').textContent = mn(r.sim.marginalProfit);
      $('sumOpPct').textContent = nf2.format(r.sim.opPct * 100) + '%';
      $('sumOpPct').title = 'Margin dasar: ' + nf2.format(r.base.opPct * 100) + '%';
      [['brVol', r.bridge.volume], ['brPrice', r.bridge.price], ['brImp', r.bridge.importCharge], ['brFx', r.bridge.fx], ['brTotal', r.bridge.total]]
        .forEach(([id, v]) => { $(id).textContent = dmn(v); tone($(id), v); });
      previewStatus('Dihitung otomatis');
    } catch (e) {
      if (my !== seq) return;
      previewStatus('Gagal menghitung. Coba ubah input lagi.');
      $('sumOpDelta').textContent = 'Hasil belum diperbarui';
    } finally {
      if (my === seq) {
        $('summary').classList.remove('loading');
        $('summary').setAttribute('aria-busy', 'false');
      }
    }
  }

  function updateActions() {
    const n = changedCount();
    const invalid = !!body.querySelector('[aria-invalid="true"]');
    $('btnGenerate').disabled = n === 0 || invalid;
    $('needModel').classList.remove('hidden');
    $('needModel').textContent = invalid ? 'Perbaiki harga: perubahan harus lebih besar dari -100%.'
      : n ? 'Siap disimpan · ' + n + ' model diubah. Hasil menjadi log baru.'
      : 'Ubah qty atau harga satu model untuk menyimpan.';
    $('summary').classList.toggle('input-error', invalid);
  }

  function changed(full) {
    if (full) { renderPeriod(); rows.forEach(renderRow); applyFilter(); }
    else applyFilter();
    const n = changedCount();
    $('changedPill').textContent = n + ' model diubah';
    $('workflowChanges').textContent = n ? n + ' model diubah' : 'Belum ada perubahan';
    $('workflowChanges').classList.toggle('pill-info', n > 0);
    $('workflowChanges').classList.toggle('pill-gray', n === 0);
    $('resetProducts').disabled = n === 0;
    $('btnResetAll').disabled = n === 0 && !state.fxGlobal && !state.fxMonth.some(v => v > 0)
      && state.monthStart === 1 && state.monthEnd === 12;
    updateActions();
    saveDraft();
    clearTimeout(timer);
    timer = setTimeout(preview, 250);
  }
  function renderAll() { renderPeriod(); rows.forEach(renderRow); applyFilter(); }

  // ---------- Generate ----------
  const dlg = $('genDialog');
  $('btnGenerate').addEventListener('click', () => { $('genError').classList.add('hidden'); dlg.showModal(); $('genName').focus(); });
  $('genCancel').addEventListener('click', () => dlg.close());
  $('genForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('genSubmit'); btn.disabled = true;
    try {
      const res = await fetch(data.urls.generate, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token },
        body: JSON.stringify({ input: payload(), name: $('genName').value, notes: $('genNotes').value })
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || ('HTTP ' + res.status));
      location.href = r.url;
    } catch (err) {
      $('genError').textContent = err.message; $('genError').classList.remove('hidden');
      btn.disabled = false;
    }
  });

  renderAll();
  if ($('monthDetails')) $('monthDetails').open = state.fxMonth.some(v => v > 0);
  changed(false);
})();
