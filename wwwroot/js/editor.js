// Simulation editor: input state, product table (combined CU+CS sets / per unit), server recalculation (debounced),
// KPI cards + profit bridge, and automatic recommendation (one test scenario applied to every product).
(function () {
  const data = JSON.parse(document.getElementById('editorData').textContent);
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const $ = id => document.getElementById(id);
  const previewStatus = message => {
    if ($('previewStatus')) $('previewStatus').textContent = message;
    $('summary')?.classList.toggle('preview-error', message.startsWith('Failed'));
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
    sub: m.set ? 'Set ' + m.set : 'Single model', s: m.s, c: m.c, r: m.r, q: m.q, u: m.q, sa: m.sa, set: m.set || '', members: [], units: m.t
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
    Object.entries(data.initial.products || {}).forEach(([k, v]) => {
      const m = Array.isArray(v.dQtyMonth) && v.dQtyMonth.length === 12 ? v.dQtyMonth.map(x => Math.round(+x || 0)) : null;
      state.products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0, ...(m ? { dQtyM: m } : {}) };
    });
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
  // A change may carry a different qty per month (dQtyM); it then overrides dQty.
  const hasMonths = v => !!v && Array.isArray(v.dQtyM) && v.dQtyM.length === 12;
  const qtyAt = (v, i) => !v ? 0 : hasMonths(v) ? (v.dQtyM[i] || 0) : (v.dQty || 0);
  const hasAny = v => !!v && (!!v.dPrice || (hasMonths(v) ? v.dQtyM.some(x => x) : !!v.dQty));

  // Product keys are matched case-insensitively; keys missing from this base data are dropped.
  const canonical = new Map([...sets, ...units].map(i => [i.k.toUpperCase(), i.k]));
  Object.values(state.products).forEach(v => { if (v && v.dQtyM !== undefined && !(hasMonths(v) && v.dQtyM.every(Number.isFinite))) delete v.dQtyM; });
  state.products = Object.fromEntries(Object.entries(state.products)
    .filter(([k, v]) => validKeys.has(k.toUpperCase()) && v && Number.isFinite(v.dQty) && Number.isFinite(v.dPrice) && v.dPrice > -1 && hasAny(v))
    .map(([k, v]) => [canonical.get(k.toUpperCase()), v]));

  const get = k => state.products[k];
  const same = (a, b) => a && b && (a.dPrice || 0) === (b.dPrice || 0) && Array.from({ length: 12 }, (_, i) => qtyAt(a, i) === qtyAt(b, i)).every(Boolean);
  const saveDraft = () => {
    if (data.initial) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(state));
      $('draftStatus').textContent = restoredDraft ? 'Draft restored from this device. Further changes are saved automatically.' : 'Draft saved on this device.';
    } catch (e) { $('draftStatus').textContent = 'The draft could not be saved on this device. Save the simulation before leaving the page.'; }
    $('draftStatus').classList.remove('hidden');
  };
  const changedCount = () => Object.values(state.products).filter(hasAny).length;
  const inPeriod = i => i + 1 >= state.monthStart && i + 1 <= state.monthEnd;
  const sumPeriod = arr => arr.reduce((a, v, i) => a + (inPeriod(i) ? v : 0), 0);

  // Pindah mode: perubahan set dibagi ke CU & CS (pisah), atau digabung kembali bila CU & CS sama (gabung).
  function toSplit() {
    setItems.forEach(s => {
      const c = get(s.k); if (!c) return;
      s.members.forEach(m => { if (!get(m)) state.products[m] = { ...c, ...(hasMonths(c) ? { dQtyM: [...c.dQtyM] } : {}) }; });
      delete state.products[s.k];
    });
  }
  function toCombined() {
    setItems.forEach(s => {
      const entries = s.members.map(get);
      if (entries.length && entries.every(e => same(e, entries[0]))) {
        state.products[s.k] = { ...entries[0], ...(hasMonths(entries[0]) ? { dQtyM: [...entries[0].dQtyM] } : {}) };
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
      <div class="month-fx" id="fx-base-${i}">Base ${nf0.format(m.fx)}</div>
      <input class="input" type="number" min="1" step="1" inputmode="numeric" data-fx="${i}" aria-label="Exchange rate ${m.name}, IDR per USD" aria-describedby="fx-base-${i}" />
    </div>`).join('');

  function renderPeriod() {
    $('monthStart').value = state.monthStart;
    $('monthEnd').value = state.monthEnd;
    $('fxGlobal').value = state.fxGlobal ?? '';
    updatePeriodSub();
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
    $('sumPeriod').textContent = period;
    $('periodCount').textContent = count + (count === 1 ? ' month' : ' months');
    renderCustomFxCount();
  }
  function renderCustomFxCount() {
    const n = state.fxMonth.filter((v, i) => v > 0 && inPeriod(i)).length;
    if ($('customFxCount')) $('customFxCount').textContent = n + ' of ' + (state.monthEnd - state.monthStart + 1) + ' filled';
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
  const signInput = (field, label, extra) => `<span class="sign-input"><button type="button" class="sign-btn" data-sign title="Flip sign (+/−)" aria-label="Flip the sign of ${label}">±</button>${extra ? '<span class="suffix" data-suffix="%">' : ''}<input class="input sm num" type="number" ${field === 'p' ? 'step="any"' : 'step="1"'} data-in="${field}" aria-label="${label}" aria-describedby="inputMessage" placeholder="±0" />${extra ? '</span>' : ''}</span>`;

  function buildTable() {
    items = items_();
    body.innerHTML = items.map((p, idx) => `
      <tr data-idx="${idx}">
        <td class="nowrap"><div class="cell-main">${esc(p.k)} <span class="tag ${p.kind === 'model' ? '' : 'tag-set'}">${p.tag}</span><span class="sr-only row-status"></span></div>
            <div class="cell-sub">${esc(p.sub)}</div><div class="row-note" data-c="note"></div><div class="mobile-base" data-c="mobilebase"></div></td>
        <td class="product-detail"><div>${esc(p.s)}</div><div class="cell-sub">${esc(p.c)} · ${esc(p.r)}</div></td>
        <td class="num product-base bl" data-c="qty"></td>
        <td class="num nowrap editable-col"><span class="qty-cell">${signInput('q', 'monthly qty change ' + esc(p.k), false)}<button type="button" class="month-btn" data-months title="Different qty per month" aria-label="Per-month qty for ${esc(p.k)}" aria-expanded="false"><svg class='icon' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='3' y='4' width='18' height='18' rx='2'/><line x1='16' y1='2' x2='16' y2='6'/><line x1='8' y1='2' x2='8' y2='6'/><line x1='3' y1='10' x2='21' y2='10'/></svg></button></span></td>
        <td class="num product-base" data-c="qsim"></td>
        <td class="num product-base bl" data-c="price"></td>
        <td class="num nowrap editable-col">${signInput('p', 'price change ' + esc(p.k) + ', percent', true)}</td>
        <td class="num product-base" data-c="psim"></td>
        <td class="num product-detail bl" data-c="sales"></td>
        <td class="reset-col"><button class="btn btn-ghost btn-sm btn-icon" type="button" data-reset title="Reset ${esc(p.k)}" aria-label="Reset ${esc(p.k)}"><svg class='icon' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M3 12a9 9 0 1 0 3-6.7L3 8'/><polyline points='3 3 3 8 8 8'/></svg></button></td>
      </tr>`).join('') + '<tr class="empty-row hidden"><td colspan="10">No products match the filter.</td></tr>';
    rows = Array.from(body.querySelectorAll('tr[data-idx]'));
    expanded.clear();
    $('totalCount').textContent = nf0.format(items.length);
    $('countLabel').textContent = state.mode === SPLIT ? 'units / models' : 'products';
    $('colModel').textContent = state.mode === SPLIT ? 'Model (unit)' : 'Model / set';
    document.querySelectorAll('[data-mode]').forEach(b => {
      const on = b.dataset.mode === state.mode;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
  }
  $('showProductDetails')?.addEventListener('change', e => $('productTable').classList.toggle('show-details', e.target.checked));

  function avgPrice(p) { const u = sumPeriod(p.u); return u ? sumPeriod(p.sa) * 1e6 / u : 0; }
  const qtySim = (q, ch) => q.reduce((a, v, i) => a + (inPeriod(i) ? Math.max(0, v + qtyAt(ch, i)) : 0), 0);
  const qtyDelta = (p, ch) => qtySim(p.q, ch) - sumPeriod(p.q);
  const expanded = new Set();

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
    tr.querySelector('[data-c=mobilebase]').textContent = 'Base: ' + nf0.format(qty) + ' units · ' + (price ? 'Rp ' + nf0.format(price) : 'price –');
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    const monthly = hasMonths(ch) && !eff.mixed;
    const shownQ = eff.mixed || monthly ? '' : ch.dQty, shownP = eff.mixed ? 0 : ch.dPrice;
    if (document.activeElement !== qi && qi.getAttribute('aria-invalid') !== 'true') qi.value = shownQ ? shownQ : '';
    if (document.activeElement !== pi && pi.getAttribute('aria-invalid') !== 'true') {
      pi.value = shownP ? +(shownP * 100).toFixed(4) : '';
    }
    qi.placeholder = eff.mixed ? 'per unit' : monthly ? 'Σ ' + dint(qtyDelta(p, ch)) : '±0';
    qi.title = monthly ? 'Varies by month · total ' + dint(qtyDelta(p, ch)) + ' units in the period' : '';
    pi.placeholder = eff.mixed ? 'per unit' : '±0';
    qi.classList.toggle('changed', (monthly || !!ch.dQty) && !eff.mixed);
    pi.classList.toggle('changed', !!ch.dPrice && !eff.mixed);
    qi.classList.toggle('inherited', !!eff.inherited);
    pi.classList.toggle('inherited', !!eff.inherited);
    setSign(qi, eff.mixed ? 0 : monthly ? qtyDelta(p, ch) : ch.dQty); setSign(pi, eff.mixed ? 0 : ch.dPrice);
    const mb = tr.querySelector('[data-months]');
    mb.classList.toggle('on', monthly);
    mb.disabled = !!eff.mixed;
    mb.setAttribute('aria-expanded', String(expanded.has(p.k)));

    // Simulated qty: a set counts CU units; a mixed set uses the CU unit change.
    const qs = qtySim(p.q, ch);
    const qsEl = tr.querySelector('[data-c=qsim]');
    qsEl.textContent = nf0.format(qs);
    qsEl.className = 'num product-base ' + (Math.abs(qs - qty) >= 0.5 ? toneCls(qs - qty) + ' strong' : '');
    const ps = tr.querySelector('[data-c=psim]');
    ps.textContent = eff.mixed ? 'per unit' : price ? nf0.format(price * (1 + (ch.dPrice || 0))) : '–';
    ps.className = 'num product-base ' + (!eff.mixed && ch.dPrice ? toneCls(ch.dPrice) + ' strong' : '');

    const note = tr.querySelector('[data-c=note]');
    note.textContent = eff.mixed ? 'CU & CS set differently (see per-unit view)' : eff.inherited ? 'Follows the change of set ' + p.set : '';
    const isChanged = !!(eff.mixed || hasAny(eff.own) || eff.inherited);
    tr.classList.toggle('is-changed', isChanged);
    tr.dataset.changed = isChanged ? '1' : '0';
    tr.querySelector('.row-status').textContent = isChanged ? ', changed' : '';
    tr.querySelector('[data-reset]').disabled = !(eff.own || eff.mixed || tr.querySelector('[aria-invalid="true"]'));
    renderMonthRow(tr);
  }

  // ---------- Per-month qty row ----------
  function monthRowOf(tr) { const n = tr.nextElementSibling; return n && n.classList.contains('month-row') ? n : null; }
  function toggleMonths(tr) {
    const p = items[+tr.dataset.idx];
    if (expanded.has(p.k)) { expanded.delete(p.k); monthRowOf(tr)?.remove(); renderRow(tr); return; }
    expanded.add(p.k);
    const mr = document.createElement('tr');
    mr.className = 'month-row' + (tr.classList.contains('is-changed') ? ' is-changed' : '');
    mr.innerHTML = `<td colspan="10"><div class="month-editor">
      <div class="month-grid">${data.months.map((m, i) => `<label class="mcell" data-i="${i}"><span class="mname">${m.name}</span><span class="mbase" data-mb="${i}"></span>
        <input class="input sm num" type="number" step="1" data-m="${i}" aria-label="Qty change ${esc(p.k)} ${m.name}" placeholder="±0" /></label>`).join('')}</div>
      <div class="month-foot"><span data-msum></span><button type="button" class="btn btn-link" data-months-flat>Use one value for all months</button></div></div></td>`;
    tr.after(mr);
    renderRow(tr);
    mr.querySelector('input:not(:disabled)')?.focus();
  }
  function renderMonthRow(tr) {
    const mr = monthRowOf(tr); if (!mr) return;
    const p = items[+tr.dataset.idx];
    const eff = effective(p), ch = eff.ch;
    mr.classList.toggle('hidden', tr.classList.contains('hidden'));
    mr.classList.toggle('is-changed', tr.classList.contains('is-changed'));
    mr.querySelectorAll('.mcell').forEach(cell => {
      const i = +cell.dataset.i, on = inPeriod(i);
      const input = cell.querySelector('input');
      cell.classList.toggle('off', !on);
      input.disabled = !on || !!eff.mixed;
      cell.querySelector('[data-mb]').textContent = 'base ' + nf0.format(p.q[i] || 0);
      if (document.activeElement !== input && input.getAttribute('aria-invalid') !== 'true') { const v = qtyAt(ch, i); input.value = v ? v : ''; }
      input.classList.toggle('changed', !!qtyAt(ch, i));
      setSign(input, qtyAt(ch, i));
    });
    const d = qtyDelta(p, ch);
    mr.querySelector('[data-msum]').innerHTML = `Δ qty in period <b class="${toneCls(d)}">${dint(d)}</b> units · simulated qty <b>${nf0.format(qtySim(p.q, ch))}</b>`;
    mr.querySelector('[data-months-flat]').disabled = !hasMonths(ch);
  }

  /** Change one field. Pada set: perubahan berlaku seragam untuk CU & CS, jadi pengaturan per unit dihapus. */
  function setChange(item, field, value) {
    if (item.kind === 'set') {
      const base = effective(item);
      const cur = { ...(base.mixed ? { dQty: 0, dPrice: 0 } : base.ch) };
      item.members.forEach(m => delete state.products[m]);
      cur[field] = value;
      if (field === 'dQty') delete cur.dQtyM;
      if (!hasAny(cur)) delete state.products[item.k]; else state.products[item.k] = cur;
      return;
    }
    const cur = { ...(get(item.k) || (item.set && get(item.set)) || { dQty: 0, dPrice: 0 }) };
    cur[field] = value;
    if (field === 'dQty') delete cur.dQtyM;
    if (!hasAny(cur)) delete state.products[item.k]; else state.products[item.k] = cur;
  }
  /** Set the qty change of all 12 months (values outside the period are ignored by the calculation). */
  function setMonths(item, arr) {
    const base = item.kind === 'set' ? effective(item) : null;
    const cur = { ...(item.kind === 'set' ? (base.mixed ? { dQty: 0, dPrice: 0 } : base.ch) : (get(item.k) || (item.set && get(item.set)) || { dQty: 0, dPrice: 0 })) };
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
    const vals = arr.map(v => Math.round(v || 0));
    if (vals.every(v => v === vals[0])) { cur.dQty = vals[0]; delete cur.dQtyM; }
    else { cur.dQty = 0; cur.dQtyM = vals; }
    if (!hasAny(cur)) delete state.products[item.k]; else state.products[item.k] = cur;
  }
  function setMonth(item, i, value) {
    const ch = effective(item).ch;
    const arr = Array.from({ length: 12 }, (_, k) => qtyAt(ch, k));
    arr[i] = value;
    setMonths(item, arr);
  }
  function setBoth(item, change) {
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
    if (!hasAny(change)) delete state.products[item.k]; else state.products[item.k] = { ...change };
  }
  function resetItem(item) {
    delete state.products[item.k];
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
  }

  body.addEventListener('input', e => {
    if (e.target.dataset.m !== undefined) {
      const mr = e.target.closest('tr.month-row'), tr = mr?.previousElementSibling; if (!tr) return;
      if (!validateNumber(e.target, 'q')) return;
      const v = parseFloat(e.target.value);
      setMonth(items[+tr.dataset.idx], +e.target.dataset.m, isFinite(v) ? Math.round(v) : 0);
      renderRow(tr); changed(false);
      return;
    }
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
    const mbtn = e.target.closest('[data-months]');
    if (mbtn) { toggleMonths(mbtn.closest('tr[data-idx]')); return; }
    const flat = e.target.closest('[data-months-flat]');
    if (flat) {
      const tr = flat.closest('tr.month-row').previousElementSibling, p = items[+tr.dataset.idx];
      const ch = effective(p).ch, vals = Array.from({ length: 12 }, (_, i) => qtyAt(ch, i)).filter((v, i) => inPeriod(i));
      const avg = vals.length ? Math.round(vals.reduce((a, v) => a + v, 0) / vals.length) : 0;
      clearInputErrors(flat.closest('tr.month-row'));
      setChange(p, 'dQty', avg); renderRow(tr); changed(false);
      return;
    }
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr'); clearInputErrors(tr); const mr = monthRowOf(tr); if (mr) clearInputErrors(mr);
    resetItem(items[+tr.dataset.idx]);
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
  const isItemChanged = p => { const e = effective(p); return !!(e.mixed || e.inherited || hasAny(e.own)); };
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
      monthRowOf(tr)?.classList.toggle('hidden', !ok);
      if (ok) n++;
    });
    body.querySelector('.empty-row').classList.toggle('hidden', n > 0);
    $('filteredCount').textContent = nf0.format(n);
    const active = [filters.unit.value, filters.series.value, filters.customer.value, filters.region.value].filter(Boolean).length;
    if ($('activeFilters')) $('activeFilters').textContent = active ? active + ' active' : '';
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
  $('resetProducts').addEventListener('click', () => window.OpUI.confirm('Reset all sales qty and sales price changes? The period and exchange rate stay as they are.', resetProducts, 'Reset qty and price', 'Reset'));
  $('btnResetAll').addEventListener('click', () => window.OpUI.confirm('Reset the period, exchange rate, sales qty and sales price to the base data?', () => {
    const { mode, sim } = state; state = blank(); state.mode = mode; state.sim = sim;
    clearInputErrors($('editor')); renderAll(); changed(true);
    if (recOn()) scheduleRank(0);
  }, 'Reset the whole simulation', 'Reset all'));

  // ---------- Ringkasan (server) ----------
  let timer = null, seq = 0, previewController = null, calculationState = 'pending';
  const invalidInputs = () => Array.from(document.querySelectorAll('#editor input[aria-invalid="true"]')).filter(input => !input.disabled && !['recQty', 'recPrice'].includes(input.id));
  function invalidatePreview() {
    clearTimeout(timer); ++seq; previewController?.abort();
    $('summary').classList.remove('loading'); $('summary').setAttribute('aria-busy', 'false');
    calculationState = 'invalid'; previewStatus('Check the input');
    $('compactOp').textContent = '–';
    $('sumOpDelta').textContent = 'Not updated'; tone($('sumOpDelta'), 0);
    $('retryPreview').classList.add('hidden'); updateActions();
  }
  function validateNumber(input, kind) {
    input.setCustomValidity('');
    const v = input.valueAsNumber;
    const invalidNumber = input.validity.badInput || (input.value !== '' && !Number.isFinite(v));
    const message = invalidNumber ? 'Enter a valid number.'
      : kind === 'p' && input.value !== '' && v <= -100 ? 'The sales price change must be greater than -100%.'
      : kind === 'q' && input.value !== '' && !Number.isInteger(v) ? 'Qty must be a whole number.'
      : kind === 'fx' && input.value !== '' && (!Number.isInteger(v) || v <= 0) ? 'The exchange rate must be a whole number above 0, or empty for the base rate.' : '';
    input.setCustomValidity(message); input.setAttribute('aria-invalid', String(!!message)); input.dataset.error = message;
    if (message) { invalidatePreview(); return false; }
    return true;
  }
  function payload() {
    const products = {};
    Object.entries(state.products).forEach(([k, v]) => { if (hasAny(v)) products[k] = { dQty: v.dQty || 0, dPrice: v.dPrice || 0, ...(hasMonths(v) ? { dQtyMonth: v.dQtyM } : {}) }; });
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
    previewStatus('Calculating…');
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
      $('sumBaseHint').textContent = 'Million IDR · base ' + mn(r.base.op);
      tone($('sumOpDelta'), d);
      $('sumBig').classList.toggle('neg', r.sim.op < 0);
      $('sumOpBase').textContent = mn(r.base.op);
      $('sumSalesB').textContent = mn(r.base.sales);
      $('sumSales').textContent = mn(r.sim.sales);
      const dSales = r.sim.sales - r.base.sales, dSalesPct = r.base.sales ? dSales / Math.abs(r.base.sales) * 100 : 0;
      $('kpiSalesDelta').textContent = (dSales > 0.05 ? '↑ ' : dSales < -0.05 ? '↓ ' : '') + (Math.abs(dSalesPct) < 0.05 ? '0,0%' : (dSalesPct > 0 ? '+' : '') + nf1.format(dSalesPct) + '%');
      tone($('kpiSalesDelta'), dSales);
      $('kpiSalesCap').textContent = 'Million IDR · base ' + mn(r.base.sales);
      $('sumMp').textContent = mn(r.sim.marginalProfit);
      $('sumOpPct').textContent = nf2.format(r.sim.opPct * 100) + '%';
      $('sumOpPct').title = 'Base OP %: ' + nf2.format(r.base.opPct * 100) + '%';
      const dMargin = (r.sim.opPct - r.base.opPct) * 100;
      $('kpiMarginDelta').textContent = (dMargin > 0.005 ? '↑ +' : dMargin < -0.005 ? '↓ ' : '') + nf2.format(dMargin) + ' pt';
      tone($('kpiMarginDelta'), Math.abs(dMargin) < 0.005 ? 0 : dMargin);
      $('kpiMarginCap').textContent = 'Base OP % ' + nf2.format(r.base.opPct * 100) + '%';
      [['brVol', r.bridge.volume], ['brPrice', r.bridge.price], ['brImp', r.bridge.importCharge], ['brFx', r.bridge.fx], ['brTotal', r.bridge.total]]
        .forEach(([id, v]) => { $(id).textContent = dmn(v); tone($(id), v); });
      const maxBridge = Math.max(0.0001, ...[r.bridge.volume, r.bridge.price, r.bridge.importCharge, r.bridge.fx].map(Math.abs));
      [['brVolBar', r.bridge.volume], ['brPriceBar', r.bridge.price], ['brImpBar', r.bridge.importCharge], ['brFxBar', r.bridge.fx]]
        .forEach(([id, v]) => { $(id).style.width = (Math.abs(v) / maxBridge * 100).toFixed(1) + '%'; tone($(id), v); });
      document.querySelectorAll('.kpi-card').forEach(card => { card.classList.remove('updated'); void card.offsetWidth; card.classList.add('updated'); });
      previewStatus('Live');
      $('retryPreview').classList.add('hidden');
    } catch (e) {
      if (my !== seq) return;
      calculationState = 'error';
      previewStatus('Failed to calculate');
      $('sumOpDelta').textContent = 'Not updated'; tone($('sumOpDelta'), 0);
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
    $('inputMessage').textContent = invalid ? (errors[0].getAttribute('aria-label') || 'Simulation input') + ': ' + (errors[0].dataset.error || 'Check the number you entered.') : '';
    $('btnGenerate').disabled = n === 0 || invalid || calculationState !== 'ready';
    $('needModel').classList.remove('hidden');
    $('needModel').textContent = invalid ? 'Fix the highlighted input before saving.'
      : calculationState === 'error' ? 'The calculation did not succeed. Try again before saving.'
      : calculationState === 'pending' ? 'Waiting for the latest calculation…'
      : n ? 'Ready to save · ' + n + (n === 1 ? ' model' : ' models') + ' changed. The result becomes a new log under Comparison.'
      : 'Change the sales qty or sales price of a model to save.';
    $('summary').classList.toggle('input-error', invalid);
    $('resetProducts').disabled = n === 0 && !errors.some(input => input.closest('#productSection'));
    $('btnResetAll').disabled = n === 0 && !invalid && !state.fxGlobal && !state.fxMonth.some(v => v > 0)
      && state.monthStart === 1 && state.monthEnd === 12;
  }

  function changed(full) {
    if (full) { renderPeriod(); rows.forEach(renderRow); }
    applyFilter();
    const n = changedCount();
    $('changedPill').textContent = n + (n === 1 ? ' model changed' : ' models changed');
    $('changedPill').classList.toggle('pill-info', n > 0);
    $('changedPill').classList.toggle('pill-gray', n === 0);
    $('kpiChanged').textContent = nf0.format(n);
    updateTotals();
    $('resetProducts').disabled = n === 0 && !invalidInputs().some(input => input.closest('#productSection'));
    $('btnResetAll').disabled = n === 0 && !state.fxGlobal && !state.fxMonth.some(v => v > 0)
      && state.monthStart === 1 && state.monthEnd === 12;
    clearTimeout(timer); ++seq; previewController?.abort();
    calculationState = invalidInputs().length ? 'invalid' : 'pending';
    $('compactOp').textContent = '–';
    $('sumOpDelta').textContent = 'Updating…'; tone($('sumOpDelta'), 0);
    previewStatus(calculationState === 'invalid' ? 'Check the input' : 'Waiting for calculation…');
    $('retryPreview').classList.add('hidden');
    updateActions();
    saveDraft();
    if (calculationState !== 'invalid') timer = setTimeout(preview, 250);
    const pk = JSON.stringify([state.monthStart, state.monthEnd, state.fxGlobal, state.fxMonth, state.mode]);
    if (pk !== lastPeriodKey) { lastPeriodKey = pk; scheduleRank(); }
    else if (recOn() && full) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => renderRankRow(tr));
  }
  let lastPeriodKey = '';
  /** Total qty change over the period for the current view (sets count CU units = AC units in the combined view). */
  function qtyTotal() { return items_().reduce((a, p) => a + qtyDelta(p, effective(p).ch), 0); }
  function updateTotals() {
    if (!$('qtyTotalPill')) return; // page rendered by an older view
    const t = qtyTotal(), count = state.monthEnd - state.monthStart + 1;
    const unit = state.mode === SPLIT ? ' units (CU and CS counted separately)' : ' units';
    $('qtyTotalPill').textContent = 'Δ qty ' + dint(t) + (state.mode === SPLIT ? ' units' : ' units');
    $('qtyTotalPill').title = 'Total qty change in the period' + (state.mode === SPLIT ? ', CU and CS counted separately' : ', one set = one AC unit');
    $('qtyTotalPill').classList.toggle('pill-info', Math.abs(t) >= 0.5);
    $('qtyTotalPill').classList.toggle('pill-gray', Math.abs(t) < 0.5);
    $('kpiChangedCap').textContent = 'Δ qty ' + dint(t) + unit + ' · ' + count + (count === 1 ? ' month' : ' months');
  }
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
  const scenarioLabel = sc => [sc.dQty ? dint(sc.dQty) + ' units/month' : '', sc.dPrice ? (sc.dPrice > 0 ? '+' : '') + nf1.format(sc.dPrice * 100) + '% sales price' : ''].filter(Boolean).join(' & ');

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
      ? 'The most profitable models are listed first. Enter qty and percent up/down per model as you like.'
      : 'Enter qty and price per model freely.';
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
      recItems = []; $('recBody').innerHTML = ''; $('recBest')?.classList.add('hidden');
      recStatus(sc.invalid ? 'The price scenario must be greater than -100%.' : 'Enter a test scenario (qty or price) to rank models.');
      return;
    }
    recTimer = setTimeout(rank, delay);
  }
  async function rank() {
    const sc = scenario(); if (sc.empty || sc.invalid) return;
    const my = recSeq;
    recStale = false;
    recStatus('Ranking models…');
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
      recStatus('Ranking failed: ' + e.message);
      $('recBest')?.classList.add('hidden');
      $('retryRank').classList.remove('hidden');
    } finally {
      if (my === recSeq) $('recWrap').classList.remove('loading');
    }
  }
  function renderRank(r, sc) {
    $('recPotHead').firstChild.textContent = 'Potential ' + (scenarioLabel(sc) || 'scenario');
    $('recBody').innerHTML = r.items.map((x, i) => {
      const item = itemByKey(x.key);
      if (!item) return '';
      return `
      <tr data-key="${esc(x.key)}" class="${i === 0 && x.dOp > 0.05 ? 'is-best' : ''}">
        <td class="num muted">${i + 1}</td>
        <td class="nowrap"><div class="cell-main">${esc(item.k)} <span class="tag ${item.kind === 'model' ? '' : 'tag-set'}">${item.tag}</span><span class="sr-only row-status"></span></div>
            <div class="cell-sub">${esc(item.sub)}</div><div class="row-note" data-c="note"></div></td>
        <td class="num bl" data-c="qty"></td>
        <td class="num nowrap editable-col"><span class="qty-cell">${signInput('q', 'monthly qty change ' + esc(item.k), false)}<button type="button" class="month-btn" data-months title="Different qty per month (opens in Manual)" aria-label="Per-month qty for ${esc(item.k)}"><svg class='icon' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='3' y='4' width='18' height='18' rx='2'/><line x1='16' y1='2' x2='16' y2='6'/><line x1='8' y1='2' x2='8' y2='6'/><line x1='3' y1='10' x2='21' y2='10'/></svg></button></span></td>
        <td class="num bl" data-c="price"></td>
        <td class="num nowrap editable-col">${signInput('p', 'price change ' + esc(item.k) + ', percent', true)}</td>
        <td class="num bl"><b class="${toneCls(x.dOp)}">${dmn(x.dOp)}</b><div class="cell-sub">OP ${mn(x.opNow)} → ${mn(x.opAfter)}</div></td>
        <td class="num" data-c="own"><span class="muted">–</span></td>
        <td class="reset-col"><button class="btn btn-ghost btn-sm btn-icon" type="button" data-reset title="Reset ${esc(item.k)}" aria-label="Reset ${esc(item.k)}"><svg class='icon' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M3 12a9 9 0 1 0 3-6.7L3 8'/><polyline points='3 3 3 8 8 8'/></svg></button></td>
      </tr>`;
    }).join('') || '<tr class="empty-row"><td colspan="9">No models match the filter.</td></tr>';
    $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
    recStatus(`${nf0.format(r.total)} ${state.mode === SPLIT ? 'units/models' : 'models'} ranked from most to least profitable · ${nf0.format(r.positive)} could increase profit.`);
  }
  /** Isi sel & input satu baris dari state (sama seperti tabel biasa). */
  function renderRankRow(tr) {
    const item = itemByKey(tr.dataset.key); if (!item) return;
    const eff = effective(item), ch = eff.ch;
    const qty = sumPeriod(item.q), price = avgPrice(item);
    tr.querySelector('[data-c=qty]').textContent = nf0.format(qty);
    tr.querySelector('[data-c=price]').textContent = price ? nf0.format(price) : '–';
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    if (document.activeElement !== qi && qi.getAttribute('aria-invalid') !== 'true') qi.value = eff.mixed || hasMonths(ch) || !ch.dQty ? '' : ch.dQty;
    if (document.activeElement !== pi && pi.getAttribute('aria-invalid') !== 'true') pi.value = eff.mixed || !ch.dPrice ? '' : +(ch.dPrice * 100).toFixed(4);
    const monthly = hasMonths(ch) && !eff.mixed;
    qi.placeholder = pi.placeholder = eff.mixed ? 'per unit' : '±0';
    if (monthly) qi.placeholder = 'Σ ' + dint(qtyDelta(item, ch));
    qi.title = monthly ? 'Varies by month · total ' + dint(qtyDelta(item, ch)) + ' units in the period' : '';
    qi.classList.toggle('changed', (!!ch.dQty || monthly) && !eff.mixed); pi.classList.toggle('changed', !!ch.dPrice && !eff.mixed);
    setSign(qi, eff.mixed ? 0 : monthly ? qtyDelta(item, ch) : ch.dQty); setSign(pi, eff.mixed ? 0 : ch.dPrice);
    const mb = tr.querySelector('[data-months]');
    mb.classList.toggle('on', monthly); mb.disabled = !!eff.mixed;
    tr.querySelector('[data-c=note]').textContent = eff.mixed ? 'CU & CS set differently (see per-unit view)' : eff.inherited ? 'Follows the change of set ' + item.set : '';
    const isChanged = !!(eff.mixed || hasAny(eff.own) || eff.inherited);
    tr.classList.toggle('is-changed', isChanged);
    tr.querySelector('.row-status').textContent = isChanged ? ', changed' : '';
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
    if (hasMonths(v)) { if (cell()) cell().innerHTML = `<span class="muted" title="Δ OP per model is shown after the preview">Σ ${dint(qtyDelta(item, v))} units</span>`; return; }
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
        if (ownSeq.get(K(key)) === my && cell()) cell().innerHTML = '<span class="tone-down small">failed</span>';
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
  /** Per-month qty is edited in the manual table: switch there and open the month row of this model. */
  function openMonthsInManual(key) {
    setSim('manual');
    requestAnimationFrame(() => {
      let tr = rows.find(r => K(items[+r.dataset.idx].k) === K(key));
      if (tr && tr.classList.contains('hidden')) {
        const q = $('fq'); if (q) { q.value = key; q.dispatchEvent(new Event('input', { bubbles: true })); }
        tr = rows.find(r => K(items[+r.dataset.idx].k) === K(key));
      }
      if (!tr) return;
      if (!expanded.has(items[+tr.dataset.idx].k)) toggleMonths(tr);
      tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }
  $('recBody').addEventListener('click', e => {
    const mbtn = e.target.closest('[data-months]');
    if (mbtn) { openMonthsInManual(mbtn.closest('tr[data-key]').dataset.key); return; }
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

  // ---------- Period & FX card can be minimised (remembered per browser) ----------
  /** Collapsed card: the subtitle shows the current period and FX so nothing is hidden. */
  function updatePeriodSub() {
    const sec = $('periodSection'), sub = $('periodSub'); if (!sec || !sub) return;
    if (!sec.classList.contains('collapsed')) { sub.textContent = 'Changes apply within this period.'; return; }
    const ms = $('monthStart'), me = $('monthEnd');
    const fx = parseFloat($('fxGlobal').value);
    const custom = Object.values(state.fxMonth || {}).filter(v => v).length;
    const n = Math.max(1, +me.value - +ms.value + 1);
    sub.textContent = `${ms.options[ms.selectedIndex].text}–${me.options[me.selectedIndex].text} (${n} ${n === 1 ? 'month' : 'months'}) · ${isFinite(fx) && fx > 0 ? 'rate ' + nf0.format(fx) : 'base rate'}${custom ? ' · ' + custom + ' month FX' : ''}`;
  }
  function setPeriodCollapsed(on) {
    const sec = $('periodSection'), btn = $('togglePeriod'); if (!sec || !btn) return;
    sec.classList.toggle('collapsed', on);
    btn.setAttribute('aria-expanded', String(!on));
    btn.setAttribute('aria-label', on ? 'Expand Period & exchange rate' : 'Minimize Period & exchange rate');
    btn.title = on ? 'Expand' : 'Minimize';
    updatePeriodSub();
  }
  $('togglePeriod')?.addEventListener('click', () => {
    const on = !$('periodSection').classList.contains('collapsed');
    setPeriodCollapsed(on);
    try { localStorage.setItem('op.periodCollapsed', on ? '1' : '0'); } catch (e) { }
  });
  $('periodSection')?.addEventListener('change', updatePeriodSub);
  $('periodSection')?.addEventListener('input', updatePeriodSub);
  try { if (localStorage.getItem('op.periodCollapsed') === '1') setPeriodCollapsed(true); } catch (e) { }

  // ---------- Volume target allocator ----------
  // Spreads a total qty change (e.g. +10.000 units in the period) over models and months as whole numbers that add up
  // exactly to the target (largest-remainder rounding), then writes it as per-month qty changes the user can still edit.
  const alloc = {
    dlg: $('allocDialog'), target: $('allocTarget'), scope: $('allocScope'), topN: $('allocTopN'), basis: $('allocBasis'),
    pattern: $('allocPattern'), months: $('allocMonths'), preview: $('allocPreview'), error: $('allocError'), apply: $('allocApply')
  };
  /** Split an integer total over weights so the parts are integers summing exactly to the total. */
  function largestRemainder(total, weights) {
    const sign = total < 0 ? -1 : 1, T = Math.abs(Math.round(total));
    const sum = weights.reduce((a, w) => a + w, 0);
    const w = sum > 0 ? weights : weights.map(() => 1);
    const s = sum > 0 ? sum : w.length;
    if (!w.length) return [];
    const raw = w.map(x => x / s * T), base = raw.map(Math.floor);
    let rest = T - base.reduce((a, v) => a + v, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (rest > 0) { base[i]++; rest--; } });
    return base.map(v => v * sign);
  }
  const periodIdx = () => Array.from({ length: 12 }, (_, i) => i).filter(inPeriod);
  function renderAllocMonths() {
    alloc.months.innerHTML = periodIdx().map(i => `<label class="field">${data.months[i].name}<span class="suffix" data-suffix="%"><input class="input num" type="number" min="0" step="any" data-am="${i}" placeholder="0" /></span></label>`).join('');
  }
  function allocCandidates() {
    const scope = alloc.scope.value;
    let list = scope === 'changed' ? items.filter(isItemChanged) : items.filter(p => matches(p));
    if (scope === 'top') {
      const n = Math.max(1, Math.round(+alloc.topN.value || 10));
      list = [...list].sort((a, b) => sumPeriod(b.q) - sumPeriod(a.q)).slice(0, n);
    }
    return list.filter(p => !effective(p).mixed);
  }
  function allocPlan() {
    const target = Math.round(+alloc.target.value);
    if (!Number.isFinite(target) || target === 0) return { error: 'Enter a non-zero target, e.g. 10000 or -5000.' };
    const list = allocCandidates();
    if (!list.length) return { error: 'No models to allocate to. Change the filter or the model choice.' };
    const idx = periodIdx();
    let custom = null;
    if (alloc.pattern.value === 'custom') {
      custom = idx.map(i => Math.max(0, +(alloc.months.querySelector(`[data-am="${i}"]`)?.value) || 0));
      if (!custom.some(v => v > 0)) return { error: 'Enter a percentage for at least one month.' };
    }
    const weights = list.map(p => alloc.basis.value === 'sales' ? Math.max(0, sumPeriod(p.sa)) : alloc.basis.value === 'equal' ? 1 : Math.max(0, sumPeriod(p.q)));
    const totals = largestRemainder(target, weights);
    const plan = list.map((p, k) => {
      const mw = custom ? custom : alloc.pattern.value === 'flat' ? idx.map(() => 1) : idx.map(i => Math.max(0, p.q[i] || 0));
      const parts = largestRemainder(totals[k], mw);
      const arr = Array(12).fill(0);
      idx.forEach((i, j) => { arr[i] = parts[j] || 0; });
      return { p, arr, total: totals[k] };
    });
    // Qty never goes below zero: report what will really be applied.
    const applied = plan.reduce((a, x) => a + x.p.q.reduce((s, v, i) => s + (inPeriod(i) ? Math.max(0, v + x.arr[i]) - v : 0), 0), 0);
    return { plan, target, applied };
  }
  function renderAllocPreview() {
    alloc.months.closest('.alloc-custom').classList.toggle('hidden', alloc.pattern.value !== 'custom');
    alloc.topN.closest('.field').classList.toggle('hidden', alloc.scope.value !== 'top');
    const r = allocPlan();
    alloc.error.classList.add('hidden');
    if (r.error) { alloc.preview.innerHTML = `<span class="muted">${esc(r.error)}</span>`; alloc.apply.disabled = true; return; }
    alloc.apply.disabled = false;
    const top = [...r.plan].sort((a, b) => Math.abs(b.total) - Math.abs(a.total)).slice(0, 5);
    const months = periodIdx().length;
    alloc.preview.innerHTML = `<div class="alloc-sum"><b class="${toneCls(r.applied)}">${dint(r.applied)}</b> units over <b>${nf0.format(r.plan.length)}</b> ${r.plan.length === 1 ? 'model' : 'models'} × <b>${months}</b> ${months === 1 ? 'month' : 'months'}</div>`
      + (Math.round(r.applied) !== r.target ? `<div class="alloc-warn">Qty cannot drop below 0, so ${dint(r.applied)} of the ${dint(r.target)} target can be applied. Choose more models or a smaller cut.</div>` : '')
      + `<table class="tbl compact"><thead><tr><th>Largest shares</th><th class="num">Period</th>${periodIdx().slice(0, 3).map(i => `<th class="num">${data.months[i].name}</th>`).join('')}</tr></thead><tbody>`
      + top.map(x => `<tr><td class="strong">${esc(x.p.k)}</td><td class="num v-blue">${dint(x.total)}</td>${periodIdx().slice(0, 3).map(i => `<td class="num">${dint(x.arr[i])}</td>`).join('')}</tr>`).join('')
      + `</tbody></table>`;
  }
  if (alloc.dlg) {
  $('btnAllocate').addEventListener('click', () => {
    if (invalidInputs().length) { invalidInputs()[0].focus(); return; }
    renderAllocMonths();
    alloc.scope.querySelector('option[value="filtered"]').textContent = `Models shown by the current filter (${nf0.format(items.filter(p => matches(p)).length)})`;
    renderAllocPreview();
    alloc.dlg.showModal(); alloc.target.focus(); alloc.target.select();
  });
  alloc.dlg.addEventListener('input', renderAllocPreview);
  alloc.dlg.addEventListener('change', renderAllocPreview);
  $('allocCancel').addEventListener('click', () => alloc.dlg.close());
  $('allocForm').addEventListener('submit', e => {
    e.preventDefault();
    const r = allocPlan();
    if (r.error) { alloc.error.textContent = r.error; alloc.error.classList.remove('hidden'); return; }
    r.plan.forEach(x => setMonths(x.p, x.arr));
    alloc.dlg.close();
    rows.forEach(renderRow); changed(false);
    if (recOn()) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
    $('qtyTotalPill').scrollIntoView({ block: 'nearest' });
  });
  }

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
      $('genError').textContent = 'Wait for the latest calculation and fix the input before saving.';
      $('genError').classList.remove('hidden'); return;
    }
    saving = true;
    const btn = $('genSubmit'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Saving simulation…';
    $('genCancel').disabled = true; $('genForm').setAttribute('aria-busy', 'true');
    try {
      const res = await post(data.urls.generate, { input: payload(), name: $('genName').value, notes: $('genNotes').value });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || (res.status === 401 ? 'Your session has expired. Reload the page and sign in again.' : 'HTTP ' + res.status));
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
