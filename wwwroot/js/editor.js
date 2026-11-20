// Editor simulasi: state input, tabel produk (gabung set CU+CS / pisah per unit), hitung ulang di server (debounce),
// dan rekomendasi otomatis (uji satu skenario ke setiap produk).
(function () {
  const data = JSON.parse(document.getElementById('editorData').textContent);
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const $ = id => document.getElementById(id);
  const previewStatus = message => {
    if ($('previewStatus')) $('previewStatus').textContent = message;
    $('summary')?.classList.toggle('preview-error', message.startsWith('Gagal'));
    if ($('compactStatus')) $('compactStatus').textContent = message;
  };
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mn = v => (Math.abs(v) < 0.05 ? '0,0' : nf1.format(v));
  const dmn = v => (Math.abs(v) < 0.05 ? '0,0' : (v > 0 ? '+' : '') + nf1.format(v));
  const dint = v => (Math.abs(v) < 0.5 ? '0' : (v > 0 ? '+' : '') + nf0.format(v));
  const toneCls = v => (Math.abs(v) < 0.05 ? 'tone-flat' : v > 0 ? 'tone-up' : 'tone-down');
  const tone = (el, v) => { el.classList.remove('tone-up', 'tone-down', 'tone-flat'); el.classList.add(toneCls(v)); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const draftKey = 'op.draft.' + data.userId + '.' + data.datasetId;
  const SPLIT = 'pisah', COMBINED = 'gabung';

  // ---------- Katalog: set (mode gabung) dan unit (mode pisah) ----------
  const sets = data.products.map(p => ({
    k: p.k, kind: p.t === 'Set' ? 'set' : 'model', tag: p.t === 'Set' ? 'SET' : 'MODEL', sub: p.m,
    s: p.s, c: p.c, r: p.r, q: p.q, u: p.u, sa: p.sa, members: p.t === 'Set' ? (p.mem || []) : [],
    units: p.t === 'Set' ? (p.m || '').split(' + ').join(' ') : 'Lain'
  }));
  const units = data.models.map(m => ({
    k: m.k, kind: m.t === 'CU' ? 'cu' : m.t === 'CS' ? 'cs' : 'model', tag: m.t === 'Lain' ? 'MODEL' : m.t,
    sub: m.set ? 'Set ' + m.set : 'Model tunggal', s: m.s, c: m.c, r: m.r, q: m.q, u: m.q, sa: m.sa, set: m.set || '', members: [], units: m.t
  }));
  const unitByCode = new Map(units.map(u => [u.k.toUpperCase(), u]));
  const setItems = sets.filter(s => s.kind === 'set');
  const validKeys = new Set([...sets.map(s => s.k.toUpperCase()), ...units.map(u => u.k.toUpperCase())]);

  // ---------- State ----------
  const blank = () => ({ monthStart: 1, monthEnd: 12, fxGlobal: null, fxMonth: Array(12).fill(null), products: {}, mode: COMBINED, sim: 'manual' });
  let state = blank();
  let restoredDraft = false;
  if (data.initial) {
    state = {
      monthStart: data.initial.monthStart, monthEnd: data.initial.monthEnd, fxGlobal: data.initial.fxGlobal,
      fxMonth: (data.initial.fxMonth || []).concat(Array(12)).slice(0, 12).map(v => v || null),
      products: {}, mode: data.initial.mode === SPLIT ? SPLIT : COMBINED, sim: 'manual'
    };
    Object.entries(data.initial.products || {}).forEach(([k, v]) => state.products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0 });
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || 'null');
      if (saved && Array.isArray(saved.fxMonth) && saved.products && typeof saved.products === 'object') {
        state = Object.assign(blank(), saved);
        state.monthStart = Math.min(12, Math.max(1, Number(state.monthStart) || 1));
        state.monthEnd = Math.min(12, Math.max(state.monthStart, Number(state.monthEnd) || 12));
        state.fxMonth = state.fxMonth.concat(Array(12).fill(null)).slice(0, 12).map(v => Number.isFinite(v) && v > 0 ? v : null);
        state.fxGlobal = Number.isFinite(state.fxGlobal) && state.fxGlobal > 0 ? state.fxGlobal : null;
        state.mode = state.mode === SPLIT ? SPLIT : COMBINED;
        restoredDraft = true;
      }
    } catch (e) { }
  }
  // Kunci produk dicocokkan tanpa beda huruf besar/kecil; buang kunci yang tidak ada di data dasar ini.
  const canonical = new Map([...sets, ...units].map(i => [i.k.toUpperCase(), i.k]));
  state.products = Object.fromEntries(Object.entries(state.products)
    .filter(([k, v]) => validKeys.has(k.toUpperCase()) && v && Number.isFinite(v.dQty) && Number.isFinite(v.dPrice) && v.dPrice > -1 && (v.dQty || v.dPrice))
    .map(([k, v]) => [canonical.get(k.toUpperCase()), v]));

  const get = k => state.products[k];
  const same = (a, b) => a && b && (a.dQty || 0) === (b.dQty || 0) && (a.dPrice || 0) === (b.dPrice || 0);
  const saveDraft = () => {
    if (data.initial) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(state));
      $('draftStatus').textContent = restoredDraft ? 'Draf dipulihkan dari perangkat ini. Perubahan berikutnya tersimpan otomatis.' : 'Draf tersimpan di perangkat ini.';
    } catch (e) { $('draftStatus').textContent = 'Draf belum tersimpan di perangkat ini. Simpan simulasi sebelum meninggalkan halaman.'; }
    $('draftStatus').classList.remove('hidden');
  };
  const changedCount = () => Object.values(state.products).filter(v => v.dQty || v.dPrice).length;
  const inPeriod = i => i + 1 >= state.monthStart && i + 1 <= state.monthEnd;
  const sumPeriod = arr => arr.reduce((a, v, i) => a + (inPeriod(i) ? v : 0), 0);

  // Pindah mode: perubahan set dibagi ke CU & CS (pisah), atau digabung kembali bila CU & CS sama (gabung).
  function toSplit() {
    setItems.forEach(s => {
      const c = get(s.k); if (!c) return;
      s.members.forEach(m => { if (!get(m)) state.products[m] = { ...c }; });
      delete state.products[s.k];
    });
  }
  function toCombined() {
    setItems.forEach(s => {
      const entries = s.members.map(get);
      if (entries.length && entries.every(e => same(e, entries[0]))) {
        state.products[s.k] = { ...entries[0] };
        s.members.forEach(m => delete state.products[m]);
      }
    });
  }
  const memberOverrides = item => item.members.filter(m => get(m));

  // ---------- Periode & kurs ----------
  const monthsEl = $('months');
  monthsEl.innerHTML = data.months.map((m, i) => `
    <div class="month" data-i="${i}">
      <div class="month-name">${m.name}</div>
      <div class="month-fx" id="fx-base-${i}">Dasar ${nf0.format(m.fx)}</div>
      <input class="input" type="number" min="1" step="1" inputmode="numeric" data-fx="${i}" aria-label="Kurs ${m.name}, IDR per USD" aria-describedby="fx-base-${i}" />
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
  $('fxGlobal').addEventListener('input', e => { if (!validateNumber(e.target, 'fx')) return; const v = parseFloat(e.target.value); state.fxGlobal = v > 0 ? v : null; renderPeriodLight(); changed(false); });
  monthsEl.addEventListener('input', e => {
    const i = e.target.dataset.fx; if (i === undefined) return;
    if (!validateNumber(e.target, 'fx')) return;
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
  let items = [], rows = [];
  const items_ = () => (state.mode === SPLIT ? units : sets);
  const signInput = (field, label, extra) => `<span class="sign-input"><button type="button" class="sign-btn" data-sign title="Balik tanda (+/−)" aria-label="Balik tanda ${label}">±</button>${extra ? '<span class="suffix" data-suffix="%">' : ''}<input class="input sm num" type="number" ${field === 'p' ? 'step="any"' : 'step="1"'} data-in="${field}" aria-label="${label}" aria-describedby="inputMessage" placeholder="±0" />${extra ? '</span>' : ''}</span>`;

  function buildTable() {
    items = items_();
    body.innerHTML = items.map((p, idx) => `
      <tr data-idx="${idx}">
        <td class="nowrap"><div class="cell-main">${esc(p.k)} <span class="tag ${p.kind === 'model' ? '' : 'tag-set'}">${p.tag}</span><span class="sr-only row-status"></span></div>
            <div class="cell-sub">${esc(p.sub)}</div><div class="row-note" data-c="note"></div><div class="mobile-base" data-c="mobilebase"></div></td>
        <td class="product-detail"><div>${esc(p.s)}</div><div class="cell-sub">${esc(p.c)} · ${esc(p.r)}</div></td>
        <td class="num product-base bl" data-c="qty"></td>
        <td class="num nowrap editable-col">${signInput('q', 'Perubahan qty per bulan ' + esc(p.k), false)}</td>
        <td class="num product-base" data-c="qsim"></td>
        <td class="num product-base bl" data-c="price"></td>
        <td class="num nowrap editable-col">${signInput('p', 'Perubahan harga ' + esc(p.k) + ', persen', true)}</td>
        <td class="num product-base" data-c="psim"></td>
        <td class="num product-detail bl" data-c="sales"></td>
        <td><button class="btn btn-ghost btn-sm" type="button" data-reset title="Reset" aria-label="Reset ${esc(p.k)}">Reset</button></td>
      </tr>`).join('') + '<tr class="empty-row hidden"><td colspan="10">Tidak ada produk yang cocok dengan filter.</td></tr>';
    rows = Array.from(body.querySelectorAll('tr[data-idx]'));
    $('totalCount').textContent = nf0.format(items.length);
    $('countLabel').textContent = state.mode === SPLIT ? 'unit / model' : 'produk';
    $('colModel').textContent = state.mode === SPLIT ? 'Model (unit)' : 'Model / set';
    document.querySelectorAll('[data-mode]').forEach(b => {
      const on = b.dataset.mode === state.mode;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
  }
  $('showProductDetails')?.addEventListener('change', e => $('productTable').classList.toggle('show-details', e.target.checked));

  function avgPrice(p) { const u = sumPeriod(p.u); return u ? sumPeriod(p.sa) * 1e6 / u : 0; }
  const qtySim = (q, dQty) => q.reduce((a, v, i) => a + (inPeriod(i) ? Math.max(0, v + dQty) : 0), 0);

  /** Perubahan yang berlaku dan statusnya untuk satu baris. */
  function effective(p) {
    if (p.kind === 'set') {
      const over = memberOverrides(p);
      if (over.length) {
        const qtyUnit = p.members.find(m => /^CU-/i.test(m)) || p.members[0];
        return { mixed: true, ch: get(qtyUnit) || get(p.k) || { dQty: 0, dPrice: 0 }, own: get(p.k) };
      }
      return { ch: get(p.k) || { dQty: 0, dPrice: 0 }, own: get(p.k) };
    }
    const own = get(p.k);
    if (own) return { ch: own, own };
    if (p.set && get(p.set)) return { ch: get(p.set), inherited: true };
    return { ch: { dQty: 0, dPrice: 0 } };
  }

  function setSign(input, v) {
    input.classList.toggle('pos', v > 0);
    input.classList.toggle('neg', v < 0);
  }

  function renderRow(tr) {
    const p = items[+tr.dataset.idx];
    const eff = effective(p), ch = eff.ch;
    const qty = sumPeriod(p.q), price = avgPrice(p);
    tr.querySelector('[data-c=qty]').textContent = nf0.format(qty);
    tr.querySelector('[data-c=sales]').textContent = mn(sumPeriod(p.sa));
    tr.querySelector('[data-c=price]').textContent = price ? nf0.format(price) : '–';
    tr.querySelector('[data-c=mobilebase]').textContent = 'Dasar: ' + nf0.format(qty) + ' unit · ' + (price ? 'Rp ' + nf0.format(price) : 'harga –');
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    const shownQ = eff.mixed ? '' : ch.dQty, shownP = eff.mixed ? 0 : ch.dPrice;
    if (document.activeElement !== qi && qi.getAttribute('aria-invalid') !== 'true') qi.value = shownQ ? shownQ : '';
    if (document.activeElement !== pi && pi.getAttribute('aria-invalid') !== 'true') {
      pi.value = shownP ? +(shownP * 100).toFixed(4) : '';
    }
    qi.placeholder = eff.mixed ? 'per unit' : '±0';
    pi.placeholder = eff.mixed ? 'per unit' : '±0';
    qi.classList.toggle('changed', !!ch.dQty && !eff.mixed);
    pi.classList.toggle('changed', !!ch.dPrice && !eff.mixed);
    qi.classList.toggle('inherited', !!eff.inherited);
    pi.classList.toggle('inherited', !!eff.inherited);
    setSign(qi, eff.mixed ? 0 : ch.dQty); setSign(pi, eff.mixed ? 0 : ch.dPrice);

    // Qty simulasi: set memakai unit CU sebagai jumlah set; mixed memakai perubahan unit CU.
    const qs = qtySim(p.q, ch.dQty || 0);
    const qsEl = tr.querySelector('[data-c=qsim]');
    qsEl.textContent = nf0.format(qs);
    qsEl.className = 'num product-base ' + (Math.abs(qs - qty) >= 0.5 ? toneCls(qs - qty) + ' strong' : '');
    const ps = tr.querySelector('[data-c=psim]');
    ps.textContent = eff.mixed ? 'per unit' : price ? nf0.format(price * (1 + (ch.dPrice || 0))) : '–';
    ps.className = 'num product-base ' + (!eff.mixed && ch.dPrice ? toneCls(ch.dPrice) + ' strong' : '');

    const note = tr.querySelector('[data-c=note]');
    note.textContent = eff.mixed ? 'CU & CS diatur berbeda (lihat mode pisah)' : eff.inherited ? 'Mengikuti perubahan set ' + p.set : '';
    const isChanged = !!(eff.mixed || eff.own && (eff.own.dQty || eff.own.dPrice) || eff.inherited);
    tr.classList.toggle('is-changed', isChanged);
    tr.dataset.changed = isChanged ? '1' : '0';
    tr.querySelector('.row-status').textContent = isChanged ? ', diubah' : '';
    tr.querySelector('[data-reset]').disabled = !(eff.own || eff.mixed || tr.querySelector('[aria-invalid="true"]'));
  }

  /** Ubah satu field. Pada set: perubahan berlaku seragam untuk CU & CS, jadi pengaturan per unit dihapus. */
  function setChange(item, field, value) {
    if (item.kind === 'set') {
      const base = effective(item);
      const cur = { ...(base.mixed ? { dQty: 0, dPrice: 0 } : base.ch) };
      item.members.forEach(m => delete state.products[m]);
      cur[field] = value;
      if (!cur.dQty && !cur.dPrice) delete state.products[item.k]; else state.products[item.k] = cur;
      return;
    }
    const cur = { ...(get(item.k) || (item.set && get(item.set)) || { dQty: 0, dPrice: 0 }) };
    cur[field] = value;
    if (!cur.dQty && !cur.dPrice) delete state.products[item.k]; else state.products[item.k] = cur;
  }
  function setBoth(item, change) {
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
    if (!change.dQty && !change.dPrice) delete state.products[item.k]; else state.products[item.k] = { ...change };
  }
  function resetItem(item) {
    delete state.products[item.k];
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
  }

  body.addEventListener('input', e => {
    const tr = e.target.closest('tr[data-idx]'); if (!tr || !e.target.dataset.in) return;
    const p = items[+tr.dataset.idx];
    const v = parseFloat(e.target.value);
    if (!validateNumber(e.target, e.target.dataset.in)) return;
    if (e.target.dataset.in === 'q') setChange(p, 'dQty', isFinite(v) ? Math.round(v) : 0);
    if (e.target.dataset.in === 'p') setChange(p, 'dPrice', isFinite(v) && v > -100 ? v / 100 : 0);
    renderRow(tr);
    changed(false);
  });
  body.addEventListener('click', e => {
    const sign = e.target.closest('[data-sign]');
    if (sign) {
      const input = sign.parentElement.querySelector('input');
      const v = parseFloat(input.value);
      if (isFinite(v) && v !== 0) { input.value = String(-v); input.dispatchEvent(new Event('input', { bubbles: true })); }
      input.focus();
      return;
    }
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr'); clearInputErrors(tr); resetItem(items[+tr.dataset.idx]);
    renderRow(tr); changed(false);
  });

  // ---------- Mode gabung / pisah ----------
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.mode === SPLIT ? SPLIT : COMBINED;
    if (mode === state.mode) return;
    if (invalidInputs().length) { invalidInputs()[0].focus(); return; }
    if (mode === SPLIT) toSplit(); else toCombined();
    state.mode = mode;
    buildTable(); rows.forEach(renderRow); changed(false);
    scheduleRank(0);
  }));

  // ---------- Filter ----------
  const filters = { q: $('fq'), unit: $('funit'), series: $('fseries'), customer: $('fcustomer'), region: $('fregion'), changed: $('fchanged') };
  const isItemChanged = p => { const e = effective(p); return !!(e.mixed || e.inherited || e.own && (e.own.dQty || e.own.dPrice)); };
  const filterActive = () => !!(filters.q.value.trim() || filters.unit.value || filters.series.value || filters.customer.value || filters.region.value || filters.changed.checked);
  function matches(p) {
    const q = filters.q.value.trim().toLowerCase();
    return (!q || (p.k + ' ' + p.sub + ' ' + p.members.join(' ')).toLowerCase().includes(q))
      && (!filters.unit.value || p.units.split(' ').includes(filters.unit.value))
      && (!filters.series.value || p.s === filters.series.value)
      && (!filters.customer.value || p.c === filters.customer.value) && (!filters.region.value || p.r === filters.region.value)
      && (!filters.changed.checked || isItemChanged(p));
  }
  function applyFilter() {
    let n = 0;
    rows.forEach(tr => {
      const ok = matches(items[+tr.dataset.idx]);
      tr.classList.toggle('hidden', !ok);
      if (ok) n++;
    });
    body.querySelector('.empty-row').classList.toggle('hidden', n > 0);
    $('filteredCount').textContent = nf0.format(n);
    const active = [filters.unit.value, filters.series.value, filters.customer.value, filters.region.value].filter(Boolean).length;
    if ($('activeFilters')) $('activeFilters').textContent = active ? active + ' aktif' : '';
    $('clearFilters')?.classList.toggle('hidden', !filterActive());
  }
  const onFilter = () => { applyFilter(); scheduleRank(); };
  $('filters').addEventListener('input', onFilter);
  $('filters').addEventListener('change', onFilter);
  $('clearFilters')?.addEventListener('click', () => {
    Object.values(filters).forEach(f => { if (f.type === 'checkbox') f.checked = false; else f.value = ''; });
    onFilter(); filters.q.focus();
  });

  function clearInputErrors(scope) {
    scope.querySelectorAll('input[aria-invalid="true"]').forEach(input => { input.setCustomValidity(''); input.removeAttribute('aria-invalid'); delete input.dataset.error; });
  }
  const resetProducts = () => {
    state.products = {}; clearInputErrors($('productSection'));
    rows.forEach(renderRow); changed(false);
    if (recOn()) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
  };
  $('resetProducts').addEventListener('click', () => window.OpUI.confirm('Reset semua perubahan qty dan harga? Periode dan kurs tetap dipakai.', resetProducts, 'Reset qty dan harga', 'Reset'));
  $('btnResetAll').addEventListener('click', () => window.OpUI.confirm('Reset periode, kurs, qty, dan harga ke data dasar?', () => {
    const { mode, sim } = state; state = blank(); state.mode = mode; state.sim = sim;
    clearInputErrors($('editor')); renderAll(); changed(true);
    if (recOn()) scheduleRank(0);
  }, 'Reset seluruh simulasi', 'Reset semua'));

  // ---------- Ringkasan (server) ----------
  let timer = null, seq = 0, previewController = null, calculationState = 'pending';
  const invalidInputs = () => Array.from(document.querySelectorAll('#editor input[aria-invalid="true"]')).filter(input => !input.disabled && !['recQty', 'recPrice'].includes(input.id));
  function invalidatePreview() {
    clearTimeout(timer); ++seq; previewController?.abort();
    $('summary').classList.remove('loading'); $('summary').setAttribute('aria-busy', 'false');
    calculationState = 'invalid'; previewStatus('Periksa input');
    $('compactOp').textContent = '–';
    $('sumOpDelta').textContent = 'Hasil belum diperbarui';
    $('retryPreview').classList.add('hidden'); updateActions();
  }
  function validateNumber(input, kind) {
    input.setCustomValidity('');
    const v = input.valueAsNumber;
    const invalidNumber = input.validity.badInput || (input.value !== '' && !Number.isFinite(v));
    const message = invalidNumber ? 'Masukkan angka yang valid.'
      : kind === 'p' && input.value !== '' && v <= -100 ? 'Perubahan harga harus lebih besar dari -100%.'
      : kind === 'q' && input.value !== '' && !Number.isInteger(v) ? 'Qty harus berupa bilangan bulat.'
      : kind === 'fx' && input.value !== '' && (!Number.isInteger(v) || v <= 0) ? 'Kurs harus berupa bilangan bulat lebih dari 0, atau kosong untuk kurs dasar.' : '';
    input.setCustomValidity(message); input.setAttribute('aria-invalid', String(!!message)); input.dataset.error = message;
    if (message) { invalidatePreview(); return false; }
    return true;
  }
  function payload() {
    const products = {};
    Object.entries(state.products).forEach(([k, v]) => { if (v.dQty || v.dPrice) products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0 }; });
    return { monthStart: state.monthStart, monthEnd: state.monthEnd, fxGlobal: state.fxGlobal, fxMonth: state.fxMonth, products, mode: state.mode };
  }
  const post = (url, body, signal) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(body), signal
  });
  async function preview() {
    if (invalidInputs().length) { invalidatePreview(); return; }
    const my = seq;
    previewController?.abort(); previewController = new AbortController();
    calculationState = 'pending'; updateActions();
    $('summary').classList.add('loading');
    $('summary').setAttribute('aria-busy', 'true');
    previewStatus('Menghitung…');
    try {
      const res = await post(data.urls.preview, payload(), previewController.signal);
      if (res.status === 401) { location.reload(); return; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const r = await res.json();
      if (my !== seq) return;
      calculationState = 'ready';
      const d = r.sim.op - r.base.op;
      $('sumOpSim').textContent = mn(r.sim.op);
      $('compactOp').textContent = mn(r.sim.op);
      tone($('compactOp'), r.sim.op);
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
      $('retryPreview').classList.add('hidden');
    } catch (e) {
      if (my !== seq) return;
      calculationState = 'error';
      previewStatus('Gagal menghitung');
      $('sumOpDelta').textContent = 'Hasil belum diperbarui';
      $('retryPreview').classList.remove('hidden');
    } finally {
      if (my === seq) {
        $('summary').classList.remove('loading');
        $('summary').setAttribute('aria-busy', 'false');
        updateActions();
      }
    }
  }

  function updateActions() {
    const n = changedCount();
    const errors = invalidInputs();
    const invalid = errors.length > 0;
    $('inputMessage').classList.toggle('hidden', !invalid);
    $('inputMessage').textContent = invalid ? (errors[0].getAttribute('aria-label') || 'Input simulasi') + ': ' + (errors[0].dataset.error || 'Periksa angka yang diisi.') : '';
    $('btnGenerate').disabled = n === 0 || invalid || calculationState !== 'ready';
    $('needModel').classList.remove('hidden');
    $('needModel').textContent = invalid ? 'Perbaiki input yang ditandai sebelum menyimpan.'
      : calculationState === 'error' ? 'Hitungan belum berhasil. Coba hitung lagi sebelum menyimpan.'
      : calculationState === 'pending' ? 'Menunggu hasil hitungan terbaru…'
      : n ? 'Siap disimpan · ' + n + ' model diubah. Hasil menjadi log baru.'
      : 'Ubah qty atau harga satu model untuk menyimpan.';
    $('summary').classList.toggle('input-error', invalid);
    $('resetProducts').disabled = n === 0 && !errors.some(input => input.closest('#productSection'));
    $('btnResetAll').disabled = n === 0 && !invalid && !state.fxGlobal && !state.fxMonth.some(v => v > 0)
      && state.monthStart === 1 && state.monthEnd === 12;
  }

  function changed(full) {
    if (full) { renderPeriod(); rows.forEach(renderRow); }
    applyFilter();
    const n = changedCount();
    $('changedPill').textContent = n + ' model diubah';
    $('workflowChanges').textContent = n ? n + ' model diubah' : 'Belum ada perubahan';
    $('workflowChanges').classList.toggle('pill-info', n > 0);
    $('workflowChanges').classList.toggle('pill-gray', n === 0);
    $('resetProducts').disabled = n === 0 && !invalidInputs().some(input => input.closest('#productSection'));
    $('btnResetAll').disabled = n === 0 && !state.fxGlobal && !state.fxMonth.some(v => v > 0)
      && state.monthStart === 1 && state.monthEnd === 12;
    clearTimeout(timer); ++seq; previewController?.abort();
    calculationState = invalidInputs().length ? 'invalid' : 'pending';
    $('compactOp').textContent = '–';
    $('sumOpDelta').textContent = 'Hasil belum diperbarui';
    previewStatus(calculationState === 'invalid' ? 'Periksa input' : 'Menunggu hitungan…');
    $('retryPreview').classList.add('hidden');
    updateActions();
    saveDraft();
    if (calculationState !== 'invalid') timer = setTimeout(preview, 250);
    const pk = JSON.stringify([state.monthStart, state.monthEnd, state.fxGlobal, state.fxMonth, state.mode]);
    if (pk !== lastPeriodKey) { lastPeriodKey = pk; scheduleRank(); }
    else if (recOn() && full) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => renderRankRow(tr));
  }
  let lastPeriodKey = '';
  $('retryPreview').addEventListener('click', () => { ++seq; preview(); });
  function renderAll() { buildTable(); renderPeriod(); rows.forEach(renderRow); applyFilter(); }

  // ---------- Simulasi dengan rekomendasi ----------
  // Model diurutkan dari potensi kenaikan OP bila skenario uji diterapkan (dibanding tanpa perubahan).
  // Qty dan harga di tabel ini adalah input simulasi yang sama dengan tabel biasa, jadi user bebas mengisi angka apa pun.
  // OP dihitung per baris data, sehingga potensi & hasil tiap model tidak bergantung pada model lain: urutan tidak
  // berubah saat user mengetik.
  const recQty = $('recQty'), recPrice = $('recPrice');
  const ALL = 100000;   // semua model ditampilkan, terurut dari yang paling profit
  let recTimer = null, recSeq = 0, recItems = [], recStale = true;
  const ownTimers = new Map(), ownSeq = new Map();
  const K = k => k.toUpperCase();
  const recOn = () => state.sim === 'rekomendasi';
  const recStatus = msg => { $('recStatus').textContent = msg; };
  const noProducts = () => ({ ...payload(), products: {} });
  const itemByKey = key => items.find(i => K(i.k) === K(key)) || unitByCode.get(K(key));
  function scenario() {
    const q = parseFloat(recQty.value), p = parseFloat(recPrice.value);
    const dQty = isFinite(q) ? Math.round(q) : 0, dPricePct = isFinite(p) ? p : 0;
    return { dQty, dPrice: dPricePct / 100, invalid: dPricePct <= -100, empty: !dQty && !dPricePct };
  }
  const scenarioLabel = sc => [sc.dQty ? dint(sc.dQty) + ' unit/bulan' : '', sc.dPrice ? (sc.dPrice > 0 ? '+' : '') + nf1.format(sc.dPrice * 100) + '% harga' : ''].filter(Boolean).join(' & ');

  function setSim(mode) {
    if (invalidInputs().length) { invalidInputs()[0].focus(); return; }
    state.sim = mode === 'rekomendasi' ? 'rekomendasi' : 'manual';
    const on = recOn();
    document.querySelectorAll('[data-sim]').forEach(b => {
      const active = b.dataset.sim === state.sim;
      b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active));
    });
    $('recPanel').classList.toggle('hidden', !on);
    $('recWrap').classList.toggle('hidden', !on);
    $('recFoot').classList.toggle('hidden', !on);
    $('manualWrap').classList.toggle('hidden', on);
    $('simModeHint').textContent = on
      ? 'Model paling profit tampil paling atas. Isi qty dan persen naik/turun per model sesuai keinginan.'
      : 'Isi qty dan harga per model secara bebas.';
    if (on) {
      if (scenario().empty) recQty.value = '10';   // skenario awal supaya urutan langsung tampil
      scheduleRank(0);
    } else {
      rows.forEach(renderRow); applyFilter();
    }
    saveDraft();
  }
  document.querySelectorAll('[data-sim]').forEach(b => b.addEventListener('click', () => setSim(b.dataset.sim)));

  function scheduleRank(delay = 450) {
    clearTimeout(recTimer);
    ++recSeq;
    $('retryRank').classList.add('hidden');
    $('recWrap').classList.remove('loading');
    if (!recOn()) { recStale = true; return; }
    const sc = scenario();
    recPrice.setAttribute('aria-invalid', String(sc.invalid));
    setSign(recQty, sc.dQty); setSign(recPrice, sc.dPrice);
    if (sc.invalid || sc.empty) {
      recItems = []; $('recBody').innerHTML = ''; $('recBest').classList.add('hidden');
      recStatus(sc.invalid ? 'Skenario harga harus lebih besar dari -100%.' : 'Isi skenario uji (qty atau harga) untuk mengurutkan model.');
      return;
    }
    recTimer = setTimeout(rank, delay);
  }
  async function rank() {
    const sc = scenario(); if (sc.empty || sc.invalid) return;
    const my = recSeq;
    recStale = false;
    recStatus('Mengurutkan model…');
    $('recWrap').classList.add('loading');
    // Filter tabel (cari, unit, series, customer, region) juga membatasi kandidat.
    const filtered = filterActive() ? items.filter(p => matches(p)).map(p => p.k) : null;
    if (filtered && filtered.length === 0) { recItems = []; renderRank({ total: 0, positive: 0, items: [] }, sc); $('recWrap').classList.remove('loading'); return; }
    try {
      const res = await post(data.urls.recommend, { input: noProducts(), dQty: sc.dQty, dPrice: sc.dPrice, keys: filtered, top: ALL });
      if (res.status === 401) { location.reload(); return; }
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || ('HTTP ' + res.status));
      if (my !== recSeq) return;
      recItems = r.items;
      renderRank(r, sc);
    } catch (e) {
      if (my !== recSeq) return;
      recStatus('Gagal mengurutkan: ' + e.message);
      $('recBest').classList.add('hidden');
      $('retryRank').classList.remove('hidden');
    } finally {
      if (my === recSeq) $('recWrap').classList.remove('loading');
    }
  }
  function renderRank(r, sc) {
    $('recPotHead').firstChild.textContent = 'Potensi ' + (scenarioLabel(sc) || 'skenario');
    const best = r.items[0], bestEl = $('recBest');
    bestEl.classList.remove('hidden');
    if (!best || best.dOp <= 0.05) {
      bestEl.className = 'rec-best is-neg';
      bestEl.innerHTML = `<b>Tidak ada model yang menaikkan laba</b> dengan skenario uji ${esc(scenarioLabel(sc))}. Coba skenario lain (mis. qty negatif atau harga naik).`;
    } else {
      bestEl.className = 'rec-best';
      bestEl.innerHTML = `Paling profit: <b>${esc(best.key)}</b>, potensi <b class="tone-up">${dmn(best.dOp)} juta</b> dengan ${esc(scenarioLabel(sc))}. `
        + `${nf0.format(r.positive)} dari ${nf0.format(r.total)} model berpotensi menaikkan laba.`;
    }
    $('recBody').innerHTML = r.items.map((x, i) => {
      const item = itemByKey(x.key);
      if (!item) return '';
      return `
      <tr data-key="${esc(x.key)}" class="${i === 0 && x.dOp > 0.05 ? 'is-best' : ''}">
        <td class="num muted">${i + 1}</td>
        <td class="nowrap"><div class="cell-main">${esc(item.k)} <span class="tag ${item.kind === 'model' ? '' : 'tag-set'}">${item.tag}</span><span class="sr-only row-status"></span></div>
            <div class="cell-sub">${esc(item.s)} · ${esc(item.c)}</div><div class="row-note" data-c="note"></div></td>
        <td class="num bl" data-c="qty"></td>
        <td class="num nowrap editable-col">${signInput('q', 'Perubahan qty per bulan ' + esc(item.k), false)}</td>
        <td class="num bl" data-c="price"></td>
        <td class="num nowrap editable-col">${signInput('p', 'Perubahan harga ' + esc(item.k) + ', persen', true)}</td>
        <td class="num bl"><b class="${toneCls(x.dOp)}">${dmn(x.dOp)}</b><div class="cell-sub">OP ${mn(x.opNow)} → ${mn(x.opAfter)}</div></td>
        <td class="num" data-c="own"><span class="muted">–</span></td>
        <td><button class="btn btn-ghost btn-sm" type="button" data-reset aria-label="Reset ${esc(item.k)}">Reset</button></td>
      </tr>`;
    }).join('') || '<tr class="empty-row"><td colspan="9">Tidak ada model yang cocok dengan filter.</td></tr>';
    $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
    recStatus(`${nf0.format(r.total)} ${state.mode === SPLIT ? 'unit/model' : 'model'} diurutkan dari yang paling profit.`);
  }
  /** Isi sel & input satu baris dari state (sama seperti tabel biasa). */
  function renderRankRow(tr) {
    const item = itemByKey(tr.dataset.key); if (!item) return;
    const eff = effective(item), ch = eff.ch;
    const qty = sumPeriod(item.q), price = avgPrice(item);
    tr.querySelector('[data-c=qty]').textContent = nf0.format(qty);
    tr.querySelector('[data-c=price]').textContent = price ? nf0.format(price) : '–';
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    if (document.activeElement !== qi && qi.getAttribute('aria-invalid') !== 'true') qi.value = eff.mixed || !ch.dQty ? '' : ch.dQty;
    if (document.activeElement !== pi && pi.getAttribute('aria-invalid') !== 'true') pi.value = eff.mixed || !ch.dPrice ? '' : +(ch.dPrice * 100).toFixed(4);
    qi.placeholder = pi.placeholder = eff.mixed ? 'per unit' : '±0';
    qi.classList.toggle('changed', !!ch.dQty && !eff.mixed); pi.classList.toggle('changed', !!ch.dPrice && !eff.mixed);
    setSign(qi, eff.mixed ? 0 : ch.dQty); setSign(pi, eff.mixed ? 0 : ch.dPrice);
    tr.querySelector('[data-c=note]').textContent = eff.mixed ? 'CU & CS diatur berbeda (lihat mode pisah)' : eff.inherited ? 'Mengikuti perubahan set ' + item.set : '';
    const isChanged = !!(eff.mixed || eff.own && (eff.own.dQty || eff.own.dPrice) || eff.inherited);
    tr.classList.toggle('is-changed', isChanged);
    tr.querySelector('.row-status').textContent = isChanged ? ', diubah' : '';
    tr.querySelector('[data-reset]').disabled = !(eff.own || eff.mixed || tr.querySelector('[aria-invalid="true"]'));
  }
  /** Δ OP dari angka yang diisi user untuk model ini (dibanding tanpa perubahan). */
  function ownDelta(key, delay = 350) {
    clearTimeout(ownTimers.get(K(key)));
    const my = (ownSeq.get(K(key)) || 0) + 1; ownSeq.set(K(key), my);
    const cell = () => rowOfRank(key)?.querySelector('[data-c=own]');
    cell()?.classList.remove('loading');
    const item = itemByKey(key); if (!item) return;
    const eff = effective(item);
    if (eff.mixed) { if (cell()) cell().innerHTML = '<span class="muted">per unit</span>'; return; }
    const v = eff.ch;
    if (!v.dQty && !v.dPrice) { if (cell()) cell().innerHTML = '<span class="muted">–</span>'; return; }
    if (v.dPrice <= -1) return;
    const request = { input: noProducts(), dQty: v.dQty, dPrice: v.dPrice, keys: [item.k], top: 1 };
    ownTimers.set(K(key), setTimeout(async () => {
      cell()?.classList.add('loading');
      try {
        const res = await post(data.urls.recommend, request);
        if (res.status === 401) { location.reload(); return; }
        const r = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(r.error || ('HTTP ' + res.status));
        if (ownSeq.get(K(key)) !== my || !cell()) return;
        const x = r.items[0];
        cell().innerHTML = x ? `<b class="${toneCls(x.dOp)}">${dmn(x.dOp)}</b><div class="cell-sub">OP ${mn(x.opNow)} → ${mn(x.opAfter)}</div>` : '<span class="muted">–</span>';
      } catch (e) {
        if (ownSeq.get(K(key)) === my && cell()) cell().innerHTML = '<span class="tone-down small">gagal</span>';
      } finally {
        if (ownSeq.get(K(key)) === my) cell()?.classList.remove('loading');
      }
    }, delay));
  }
  const rowOfRank = key => Array.from($('recBody').querySelectorAll('tr[data-key]')).find(tr => K(tr.dataset.key) === K(key));
  const syncManualRow = item => { const tr = rows.find(r => items[+r.dataset.idx] === item); if (tr) renderRow(tr); };

  $('recBody').addEventListener('input', e => {
    const tr = e.target.closest('tr[data-key]'); if (!tr || !e.target.dataset.in) return;
    const item = itemByKey(tr.dataset.key); if (!item) return;
    const v = parseFloat(e.target.value);
    if (!validateNumber(e.target, e.target.dataset.in)) return;
    if (e.target.dataset.in === 'q') setChange(item, 'dQty', isFinite(v) ? Math.round(v) : 0);
    if (e.target.dataset.in === 'p') setChange(item, 'dPrice', isFinite(v) && v > -100 ? v / 100 : 0);
    renderRankRow(tr);
    syncManualRow(item);
    changed(false);
    ownDelta(item.k);
  });
  $('recBody').addEventListener('click', e => {
    const sign = e.target.closest('[data-sign]');
    if (sign) {
      const input = sign.parentElement.querySelector('input');
      const v = parseFloat(input.value);
      if (isFinite(v) && v !== 0) { input.value = String(-v); input.dispatchEvent(new Event('input', { bubbles: true })); }
      input.focus();
      return;
    }
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr[data-key]'), item = itemByKey(tr.dataset.key);
    clearInputErrors(tr); resetItem(item); renderRankRow(tr); syncManualRow(item); changed(false); ownDelta(item.k, 0);
  });
  document.querySelectorAll('[data-sign-for]').forEach(b => b.addEventListener('click', () => {
    const input = $(b.dataset.signFor), v = parseFloat(input.value);
    if (isFinite(v) && v !== 0) input.value = String(-v);
    input.focus(); scheduleRank();
  }));
  [recQty, recPrice].forEach(el => el.addEventListener('input', () => scheduleRank()));
  $('retryRank').addEventListener('click', () => scheduleRank(0));

  // ---------- Generate ----------
  const dlg = $('genDialog');
  let saving = false;
  $('btnGenerate').addEventListener('click', () => {
    if (calculationState !== 'ready' || invalidInputs().length) return;
    $('genError').classList.add('hidden'); dlg.showModal(); $('genName').focus();
  });
  dlg.addEventListener('cancel', e => { if (saving) e.preventDefault(); });
  dlg.addEventListener('close', () => $('btnGenerate').focus());
  $('genCancel').addEventListener('click', () => { if (!saving) dlg.close(); });
  $('genForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (saving) return;
    if (calculationState !== 'ready' || invalidInputs().length) {
      $('genError').textContent = 'Tunggu hitungan terbaru dan perbaiki input sebelum menyimpan.';
      $('genError').classList.remove('hidden'); return;
    }
    saving = true;
    const btn = $('genSubmit'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Menyimpan simulasi…';
    $('genCancel').disabled = true; $('genForm').setAttribute('aria-busy', 'true');
    try {
      const res = await post(data.urls.generate, { input: payload(), name: $('genName').value, notes: $('genNotes').value });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || (res.status === 401 ? 'Sesi berakhir. Muat ulang halaman dan masuk kembali.' : 'HTTP ' + res.status));
      if (!data.initial) { try { localStorage.removeItem(draftKey); } catch {} }
      location.href = r.url;
    } catch (err) {
      $('genError').textContent = err.message; $('genError').classList.remove('hidden');
      btn.disabled = false;
      btn.innerHTML = label; saving = false; $('genCancel').disabled = false; $('genForm').removeAttribute('aria-busy');
    }
  });

  if (state.mode === SPLIT) toSplit(); else toCombined();
  renderAll();
  if ($('monthDetails')) $('monthDetails').open = state.fxMonth.some(v => v > 0);
  changed(false);
  setSim(state.sim);
})();
