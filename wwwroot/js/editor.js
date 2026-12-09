// Simulation editor: input state, model grid (combined CU+CS sets / per unit), facet filters, period and exchange rate
// menus, per-month qty popover, server recalculation (debounced) shown in the profit line, and the ranked mode
// (one test scenario applied to every model).
(function () {
  const data = JSON.parse(document.getElementById('editorData').textContent);
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const $ = id => document.getElementById(id);
  // Lucide icons rendered by the server (Services/Icons.cs) for rows built here.
  const ICON = { calendar: $('iconCalendar')?.innerHTML.trim() || '', reset: $('iconReset')?.innerHTML.trim() || '' };
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MINUS = '−';
  const neg = s => s.replace(/^-/, MINUS);
  const mn = v => (Math.abs(v) < 0.05 ? '0,0' : neg(nf1.format(v)));
  const dmn = v => (Math.abs(v) < 0.05 ? '0,0' : (v > 0 ? '+' : '') + neg(nf1.format(v)));
  const dint = v => (Math.abs(v) < 0.5 ? '0' : (v > 0 ? '+' : '') + neg(nf0.format(v)));
  const toneCls = v => (Math.abs(v) < 0.05 ? 'tone-flat' : v > 0 ? 'tone-up' : 'tone-down');
  const tone = (el, v) => { el.classList.remove('tone-up', 'tone-down', 'tone-flat'); el.classList.add(toneCls(v)); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Grid inputs are text fields so they can show a sign ("+120", "+2,0"). Qty: dots are thousands separators.
  // Percent: a comma is the decimal mark (a dot also works when there is no comma).
  const readNum = (input, kind) => {
    if (input.type === 'number') return input.value === '' ? NaN : input.valueAsNumber;
    let t = input.value.trim().replace(/\s/g, '').replace(/[−–]/g, '-').replace(/^\+/, '');
    if (t === '') return NaN;
    if (kind === 'q') t = t.replace(/\./g, '');
    else if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
  };
  const isBlank = input => /^[+\-−]?$/.test(input.value.trim());
  const fmtQ = v => (v > 0 ? '+' : '') + neg(nf0.format(v));
  const nfP = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 4 });
  const fmtP = v => (v > 0 ? '+' : '') + neg(nfP.format(v));
  // ---------- Motion: only for things the user caused, and never when the OS asks for reduced motion ----------
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tweens = new WeakMap();
  /** Count a figure from its previous value to the new one (about 0,3 s), so a change reads as a change. */
  function tweenText(el, from, to, fmt) {
    cancelAnimationFrame(tweens.get(el));
    if (reduceMotion.matches || from == null || !Number.isFinite(from) || Math.abs(to - from) < 0.05) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 320;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(k < 1 ? from + (to - from) * e : to);
      if (k < 1) tweens.set(el, requestAnimationFrame(step));
    };
    tweens.set(el, requestAnimationFrame(step));
  }
  /** Replay a one-shot CSS animation class on an element. */
  const bump = (el, cls = 'is-bumped') => { if (reduceMotion.matches) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const market = r => (r === 'Domestik' ? 'Domestic' : r === 'Ekspor' ? 'Export' : r || '–');
  const draftKey = 'op.draft.' + data.userId + '.' + data.datasetId;
  const SPLIT = 'pisah', COMBINED = 'gabung';
  const K = k => String(k).toUpperCase();

  // ---------- Catalogue: sets (combined view) and units (per-unit view) ----------
  const sets = data.products.map(p => ({
    k: p.k, kind: p.t === 'Set' ? 'set' : 'model', tag: p.t === 'Set' ? 'SET' : 'MODEL', sub: p.m,
    s: p.s, c: p.c, r: p.r, q: p.q, u: p.u, sa: p.sa, pr: p.pr || [], members: p.t === 'Set' ? (p.mem || []) : []
  }));
  const units = data.models.map(m => ({
    k: m.k, kind: m.t === 'CU' ? 'cu' : m.t === 'CS' ? 'cs' : 'model', tag: m.t === 'Lain' ? 'MODEL' : m.t,
    sub: m.set ? 'Set ' + m.set : 'Single model', s: m.s, c: m.c, r: m.r, q: m.q, u: m.q, sa: m.sa, pr: m.pr || [], set: m.set || '', members: []
  }));
  const unitByCode = new Map(units.map(u => [K(u.k), u]));
  const setItems = sets.filter(s => s.kind === 'set');
  const validKeys = new Set([...sets.map(s => K(s.k)), ...units.map(u => K(u.k))]);
  const TAG_LABEL = { SET: 'Set (CU + CS)', CU: 'Outdoor unit CU', CS: 'Indoor unit CS', MODEL: 'Single model' };
  const subOf = p => (p.kind === 'set' ? 'CU + CS' : p.kind === 'cu' ? 'CU' : p.kind === 'cs' ? 'CS' : 'Single');

  // ---------- State ----------
  const blank = () => ({ monthStart: 1, monthEnd: 12, fxGlobal: null, fxMonth: Array(12).fill(null), products: {}, mode: COMBINED, sim: 'manual' });
  let state = blank();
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
      }
    } catch (e) { }
  }
  // A change may carry a different qty per month (dQtyM); it then overrides dQty.
  const hasMonths = v => !!v && Array.isArray(v.dQtyM) && v.dQtyM.length === 12;
  const qtyAt = (v, i) => !v ? 0 : hasMonths(v) ? (v.dQtyM[i] || 0) : (v.dQty || 0);
  const hasAny = v => !!v && (!!v.dPrice || (hasMonths(v) ? v.dQtyM.some(x => x) : !!v.dQty));

  // Product keys are matched case-insensitively; keys missing from this base data are dropped.
  const canonical = new Map([...sets, ...units].map(i => [K(i.k), i.k]));
  Object.values(state.products).forEach(v => { if (v && v.dQtyM !== undefined && !(hasMonths(v) && v.dQtyM.every(Number.isFinite))) delete v.dQtyM; });
  state.products = Object.fromEntries(Object.entries(state.products)
    .filter(([k, v]) => validKeys.has(K(k)) && v && Number.isFinite(v.dQty) && Number.isFinite(v.dPrice) && v.dPrice > -1 && hasAny(v))
    .map(([k, v]) => [canonical.get(K(k)), v]));

  const get = k => state.products[k];
  const same = (a, b) => a && b && (a.dPrice || 0) === (b.dPrice || 0) && Array.from({ length: 12 }, (_, i) => qtyAt(a, i) === qtyAt(b, i)).every(Boolean);
  const saveDraft = () => {
    if (data.initial) return;
    // Saved silently; only a failure is shown, because unsaved work would be lost on leaving the page.
    try { localStorage.setItem(draftKey, JSON.stringify(state)); $('draftStatus').classList.add('hidden'); }
    catch (e) { $('draftStatus').textContent = 'The draft could not be kept on this device. Save before leaving the page.'; $('draftStatus').classList.remove('hidden'); }
  };
  const changedCount = () => Object.values(state.products).filter(hasAny).length;
  const inPeriod = i => i + 1 >= state.monthStart && i + 1 <= state.monthEnd;
  const sumPeriod = arr => arr.reduce((a, v, i) => a + (inPeriod(i) ? v : 0), 0);
  const fxTouched = () => !!state.fxGlobal || state.fxMonth.some(v => v > 0);
  const periodTouched = () => state.monthStart !== 1 || state.monthEnd !== 12;

  // Switching views: a set change is copied to CU & CS (per unit), or merged back when CU & CS are equal (per set).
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

  // ---------- Period menu ----------
  const monthName = i => data.months[i - 1].name;
  const periodText = () => state.monthStart === state.monthEnd ? monthName(state.monthStart) : monthName(state.monthStart) + ' – ' + monthName(state.monthEnd);
  function renderPeriod() {
    $('monthStart').value = state.monthStart;
    $('monthEnd').value = state.monthEnd;
    $('periodLabel').textContent = periodText();
    $('plPeriod').textContent = periodText();
    document.querySelectorAll('[data-period]').forEach(b => {
      const [a, z] = b.dataset.period.split('-').map(Number);
      const on = a === state.monthStart && z === state.monthEnd;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
    });
    renderRate();
  }
  document.querySelectorAll('[data-period]').forEach(b => b.addEventListener('click', () => {
    const [a, z] = b.dataset.period.split('-').map(Number);
    state.monthStart = a; state.monthEnd = z; changed(true);
  }));
  $('monthStart').addEventListener('change', e => { state.monthStart = +e.target.value; if (state.monthEnd < state.monthStart) state.monthEnd = state.monthStart; changed(true); });
  $('monthEnd').addEventListener('change', e => { state.monthEnd = +e.target.value; if (state.monthStart > state.monthEnd) state.monthStart = state.monthEnd; changed(true); });

  // ---------- Exchange rate menu ----------
  const monthsEl = $('months');
  monthsEl.innerHTML = data.months.map((m, i) => `
    <label class="fx-cell" data-i="${i}"><span class="fx-name">${m.name}</span>
      <input class="input num sm" type="number" min="1" step="1" inputmode="numeric" data-fx="${i}" placeholder="–" aria-label="Exchange rate ${m.name}, IDR per USD" aria-describedby="fx-base-${i}" />
      <span class="fx-base" id="fx-base-${i}">base ${nf0.format(m.fx)}</span></label>`).join('');
  const derivedFxMode = () => state.fxMonth.some(v => v > 0) ? 'month' : state.fxGlobal ? 'one' : 'base';
  let fxUi = derivedFxMode();
  function renderRate() {
    document.querySelectorAll('input[name=fxMode]').forEach(r => { r.checked = r.value === fxUi; });
    $('fxOneBox').hidden = fxUi !== 'one';
    $('fxMonthBox').hidden = fxUi !== 'month';
    const fx = $('fxGlobal');
    if (document.activeElement !== fx && fx.getAttribute('aria-invalid') !== 'true') fx.value = state.fxGlobal ?? '';
    monthsEl.querySelectorAll('.fx-cell').forEach(el => {
      const i = +el.dataset.i, on = inPeriod(i);
      el.classList.toggle('off', !on);
      const input = el.querySelector('input');
      input.disabled = !on;
      if (document.activeElement !== input && input.getAttribute('aria-invalid') !== 'true') input.value = state.fxMonth[i] ?? '';
      input.classList.toggle('changed', !!state.fxMonth[i]);
    });
    const n = state.fxMonth.filter((v, i) => v > 0 && inPeriod(i)).length;
    $('rateLabel').textContent = n ? 'Per month, ' + n + ' set' : state.fxGlobal ? nf0.format(state.fxGlobal) + ' every month' : 'Base per month';
    $('customFxCount').textContent = fxUi === 'month' ? n + ' of ' + (state.monthEnd - state.monthStart + 1) + ' months set' : '';
    $('fxClear').disabled = !fxTouched() && !document.querySelector('#rateMenu input[aria-invalid="true"]');
  }
  document.querySelectorAll('input[name=fxMode]').forEach(r => r.addEventListener('change', () => {
    fxUi = r.value;
    clearInputErrors($('rateMenu'));
    if (fxUi === 'base') { state.fxGlobal = null; state.fxMonth = Array(12).fill(null); }
    if (fxUi === 'one') state.fxMonth = Array(12).fill(null);
    if (fxUi === 'month') state.fxGlobal = null;
    changed(false); renderRate();
    if (fxUi === 'one') $('fxGlobal').focus();
    if (fxUi === 'month') monthsEl.querySelector('input:not(:disabled)')?.focus();
  }));
  $('fxGlobal').addEventListener('input', e => { if (!validateNumber(e.target, 'fx')) return; const v = parseFloat(e.target.value); state.fxGlobal = v > 0 ? v : null; changed(false); renderRate(); });
  monthsEl.addEventListener('input', e => {
    const i = e.target.dataset.fx; if (i === undefined) return;
    if (!validateNumber(e.target, 'fx')) return;
    const v = parseFloat(e.target.value); state.fxMonth[+i] = v > 0 ? v : null;
    changed(false); renderRate();
  });
  $('fxClear').addEventListener('click', () => {
    clearInputErrors($('rateMenu'));
    state.fxGlobal = null; state.fxMonth = Array(12).fill(null);
    changed(false); renderRate();
  });

  // ---------- Facet filters ----------
  const fsel = { tag: new Set(), s: new Set(), r: new Set(), c: new Set() };
  const FACETS = [['tag', 'Unit type', v => TAG_LABEL[v] || v], ['s', 'Series', v => v], ['r', 'Market', market], ['c', 'Customer', v => v]];
  function buildFacets() {
    const list = items_();
    fsel.tag.clear();
    $('facets').innerHTML = FACETS.map(([key, title, label]) => {
      const counts = new Map();
      list.forEach(p => counts.set(p[key], (counts.get(p[key]) || 0) + 1));
      if (counts.size < 2) return '';
      const order = (key === 'tag' ? ['SET', 'CU', 'CS', 'MODEL'] : [...counts.keys()].sort((a, b) => String(a).localeCompare(String(b)))).filter(v => counts.has(v));
      // Long lists show the first six; "Show all" reveals the rest (a checked value always stays visible).
      const long = order.length > 8;
      return `<fieldset class="facet${long ? ' is-collapsed' : ''}"><legend>${title}</legend>${order.map((v, i) => `
        <label class="facet-opt${long && i >= 6 && !fsel[key].has(v) ? ' facet-extra' : ''}"><input type="checkbox" data-facet="${key}" value="${esc(v)}" ${fsel[key].has(v) ? 'checked' : ''} />
          <span>${esc(label(v))}</span><span class="facet-n">${nf0.format(counts.get(v))}</span></label>`).join('')}${long
        ? `<button type="button" class="btn btn-tertiary btn-sm facet-more" data-facet-more aria-expanded="false">Show all ${order.length}</button>` : ''}</fieldset>`;
    }).join('');
    Object.keys(fsel).forEach(key => { if (key !== 'tag') fsel[key].forEach(v => { if (!list.some(p => p[key] === v)) fsel[key].delete(v); }); });
  }
  $('facets').addEventListener('click', e => {
    const more = e.target.closest('[data-facet-more]'); if (!more) return;
    const set = more.closest('.facet'), open = set.classList.toggle('is-collapsed') === false;
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Show fewer' : 'Show all ' + set.querySelectorAll('.facet-opt').length;
  });
  $('facets').addEventListener('change', e => {
    const box = e.target.closest('[data-facet]'); if (!box) return;
    fsel[box.dataset.facet][box.checked ? 'add' : 'delete'](box.value);
  });

  // ---------- Model grid ----------
  const body = $('productBody');
  let items = [], rows = [];
  const items_ = () => (state.mode === SPLIT ? units : sets);
  const editInput = (field, label) => field === 'p'
    ? `<span class="suffix" data-suffix="%"><input class="cell-input num" type="text" autocomplete="off" spellcheck="false" data-in="p" aria-label="${label}" aria-describedby="inputMessage" placeholder="–" /></span>`
    : `<input class="cell-input num" type="text" autocomplete="off" spellcheck="false" data-in="q" aria-label="${label}" aria-describedby="inputMessage" placeholder="–" />`;
  const actCell = (p) => `<td class="col-act"><span class="row-acts">
      <button type="button" class="icon-btn sm month-btn" data-months title="Different qty per month" aria-label="Per-month qty for ${esc(p.k)}" aria-haspopup="dialog" aria-expanded="false">${ICON.calendar}</button>
      <button type="button" class="icon-btn sm reset-btn" data-reset title="Reset ${esc(p.k)}" aria-label="Reset ${esc(p.k)}">${ICON.reset}</button></span></td>`;
  const modelCell = p => `<td class="col-model"><span class="m-code">${esc(p.k)}</span><span class="m-sub" title="${esc(p.sub)}">${subOf(p)}</span><span class="m-note" data-c="note"></span><span class="sr-only row-status"></span></td>`;

  function buildTable() {
    items = items_();
    body.innerHTML = items.map((p, idx) => `
      <tr data-idx="${idx}">
        ${modelCell(p)}
        <td class="col-series">${esc(p.s)}</td>
        <td class="col-market" title="${esc(p.c)}">${esc(market(p.r))}</td>
        <td class="num" data-c="qty"></td>
        <td class="num col-edit">${editInput('q', 'Monthly qty change ' + esc(p.k))}</td>
        <td class="num" data-c="qsim"></td>
        <td class="num" data-c="price"></td>
        <td class="num col-edit">${editInput('p', 'Price change ' + esc(p.k) + ', percent')}</td>
        <td class="num" data-c="psim"></td>
        <td class="num" data-c="dop"></td>
        ${actCell(p)}
      </tr>`).join('') + '<tr class="empty-row hidden"><td colspan="11">No models match the filters.</td></tr>';
    rows = Array.from(body.querySelectorAll('tr[data-idx]'));
    if (sortKey) requestAnimationFrame(applySort);
    $('totalCount').textContent = nf0.format(items.length);
    $('countLabel').textContent = state.mode === SPLIT ? 'units' : 'models';
    $('colModel').textContent = state.mode === SPLIT ? 'Model (unit)' : 'Model';
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    buildFacets();
  }

  function avgPrice(p) {
    const u = sumPeriod(p.u);
    if (u) return sumPeriod(p.sa) * 1e6 / u;
    // No sales qty in the period: the price per unit in the base data still applies.
    const list = p.pr.filter((v, i) => inPeriod(i) && v);
    return list.length ? list.reduce((a, v) => a + v, 0) / list.length : 0;
  }
  const qtySim = (q, ch) => q.reduce((a, v, i) => a + (inPeriod(i) ? Math.max(0, v + qtyAt(ch, i)) : 0), 0);
  const qtyDelta = (p, ch) => qtySim(p.q, ch) - sumPeriod(p.q);

  /** The change that applies to a row and its status. */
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

  function setSign(input, v) { input.classList.toggle('pos', v > 0); input.classList.toggle('neg', v < 0); }
  const noteOf = (p, eff) => eff.mixed ? 'CU and CS differ, see Per unit' : eff.inherited ? 'Follows set ' + p.set : '';

  /** Fill the editable inputs, row status and action buttons of a grid row (manual and ranked share this). */
  function renderInputs(tr, p, eff) {
    const ch = eff.ch;
    const qi = tr.querySelector('[data-in=q]'), pi = tr.querySelector('[data-in=p]');
    const monthly = hasMonths(ch) && !eff.mixed;
    if (document.activeElement !== qi && qi.getAttribute('aria-invalid') !== 'true') qi.value = eff.mixed || monthly || !ch.dQty ? '' : fmtQ(ch.dQty);
    if (document.activeElement !== pi && pi.getAttribute('aria-invalid') !== 'true') pi.value = eff.mixed || !ch.dPrice ? '' : fmtP(+(ch.dPrice * 100).toFixed(4));
    qi.placeholder = eff.mixed ? 'per unit' : monthly ? dint(qtyDelta(p, ch)) : '–';
    qi.title = monthly ? 'Varies by month, ' + dint(qtyDelta(p, ch)) + ' units in the period' : '';
    pi.placeholder = eff.mixed ? 'per unit' : '–';
    qi.classList.toggle('changed', (monthly || !!ch.dQty) && !eff.mixed);
    pi.classList.toggle('changed', !!ch.dPrice && !eff.mixed);
    qi.classList.toggle('inherited', !!eff.inherited);
    pi.classList.toggle('inherited', !!eff.inherited);
    setSign(qi, eff.mixed ? 0 : monthly ? qtyDelta(p, ch) : ch.dQty); setSign(pi, eff.mixed ? 0 : ch.dPrice);
    const mb = tr.querySelector('[data-months]');
    mb.classList.toggle('on', monthly);
    mb.disabled = !!eff.mixed;
    mb.setAttribute('aria-expanded', String(!!popItem && K(popItem.k) === K(p.k)));
    tr.querySelector('[data-c=note]').textContent = noteOf(p, eff);
    const isChanged = !!(eff.mixed || hasAny(eff.own) || eff.inherited);
    tr.classList.toggle('is-changed', isChanged);
    tr.dataset.changed = isChanged ? '1' : '0';
    tr.querySelector('.row-status').textContent = isChanged ? ', changed' : '';
    const canReset = !!(eff.own || eff.mixed || tr.querySelector('[aria-invalid="true"]'));
    tr.querySelector('[data-reset]').disabled = !canReset;
    tr.querySelector('[data-reset]').classList.toggle('is-hidden', !canReset);
  }

  function renderRow(tr) {
    const p = items[+tr.dataset.idx];
    const eff = effective(p), ch = eff.ch;
    const qty = sumPeriod(p.q), price = avgPrice(p);
    tr.querySelector('[data-c=qty]').textContent = nf0.format(qty);
    tr.querySelector('[data-c=price]').textContent = price ? nf0.format(price) : '–';
    renderInputs(tr, p, eff);
    const qs = qtySim(p.q, ch);
    const qsEl = tr.querySelector('[data-c=qsim]');
    qsEl.textContent = nf0.format(qs);
    qsEl.className = 'num' + (Math.abs(qs - qty) >= 0.5 ? ' v-sim' : '');
    const ps = tr.querySelector('[data-c=psim]');
    ps.textContent = eff.mixed ? 'per unit' : price ? nf0.format(price * (1 + (ch.dPrice || 0))) : '–';
    ps.className = 'num' + (!eff.mixed && ch.dPrice ? ' v-sim' : '');
    renderDop(tr.querySelector('[data-c=dop]'), p);
    if (popItem && K(popItem.k) === K(p.k)) renderMonthPop();
  }

  // Δ OP per row comes from the last server calculation ([model, set key, unit type, Δ OP]).
  let dopByModel = new Map(), dopBySet = new Map(), dopStale = true;
  function setDop(models) {
    dopByModel = new Map(); dopBySet = new Map();
    (models || []).forEach(([m, set, type, d]) => {
      dopByModel.set(K(m), (dopByModel.get(K(m)) || 0) + d);
      if (type === 'CU' || type === 'CS') dopBySet.set(K(set), (dopBySet.get(K(set)) || 0) + d);
    });
    dopStale = false;
  }
  const dopOf = p => (p.kind === 'set' ? dopBySet.get(K(p.k)) : dopByModel.get(K(p.k))) || 0;
  function renderDop(cell, p) {
    if (!cell) return;
    const v = dopOf(p);
    cell.textContent = dmn(v);
    cell.className = 'num v-dop ' + toneCls(v) + (dopStale ? ' is-stale' : '');
  }
  const renderAllDop = () => {
    rows.forEach(tr => renderDop(tr.querySelector('[data-c=dop]'), items[+tr.dataset.idx]));
  };

  // ---------- Sorting (header buttons). Rows keep their order while typing; they re-sort only on a header click. ----------
  let sortKey = '', sortDir = 1;
  const SORT = {
    k: p => p.k, s: p => p.s, r: p => market(p.r),
    qty: p => sumPeriod(p.q), qsim: p => qtySim(p.q, effective(p).ch),
    price: p => avgPrice(p), psim: p => { const e = effective(p); return avgPrice(p) * (1 + (e.mixed ? 0 : e.ch.dPrice || 0)); },
    dop: p => dopOf(p)
  };
  function applySort() {
    document.querySelectorAll('#productTable th[data-sort]').forEach(th =>
      th.setAttribute('aria-sort', th.dataset.sort === sortKey ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'));
    const order = rows.slice();
    if (sortKey) {
      const f = SORT[sortKey];
      order.sort((a, b) => {
        const x = f(items[+a.dataset.idx]), y = f(items[+b.dataset.idx]);
        return (typeof x === 'string' ? x.localeCompare(y, 'en', { numeric: true }) : x - y) * sortDir;
      });
    } else order.sort((a, b) => a.dataset.idx - b.dataset.idx);
    const empty = body.querySelector('.empty-row');
    // FLIP: remember where the visible rows were, reorder, then let them slide into their new place.
    const wrap = $('manualWrap'), view = wrap.getBoundingClientRect();
    const animate = !reduceMotion.matches;
    const before = new Map();
    if (animate) rows.forEach(tr => { if (!tr.classList.contains('hidden')) before.set(tr, tr.getBoundingClientRect().top); });
    order.forEach(tr => body.insertBefore(tr, empty));
    if (!animate) return;
    const moved = [];
    rows.forEach(tr => {
      if (!before.has(tr) || tr.classList.contains('hidden')) return;
      const r = tr.getBoundingClientRect();
      if (r.bottom < view.top || r.top > view.bottom) return;
      const dy = before.get(tr) - r.top;
      if (Math.abs(dy) < 1) return;
      tr.style.transition = 'none'; tr.style.transform = `translateY(${Math.max(-view.height, Math.min(view.height, dy))}px)`;
      moved.push(tr);
    });
    requestAnimationFrame(() => moved.forEach(tr => {
      tr.style.transition = 'transform .28s cubic-bezier(.2, .8, .2, 1)'; tr.style.transform = '';
      tr.addEventListener('transitionend', () => { tr.style.transition = ''; }, { once: true });
    }));
  }
  document.querySelectorAll('#productTable th[data-sort] button').forEach(b => b.addEventListener('click', () => {
    const key = b.closest('th').dataset.sort;
    // A click cycles ascending, descending, then back to the base data order.
    if (sortKey !== key) { sortKey = key; sortDir = 1; } else if (sortDir > 0) sortDir = -1; else sortKey = '';
    applySort();
  }));

  /** Change one field. On a set the change applies to CU & CS alike, so per-unit settings are removed. */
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
  function resetItem(item) {
    delete state.products[item.k];
    if (item.kind === 'set') item.members.forEach(m => delete state.products[m]);
  }

  /** Shared input handling for the manual and the ranked grid. */
  function onCellInput(e, item, after) {
    const v = readNum(e.target, e.target.dataset.in);
    if (!validateNumber(e.target, e.target.dataset.in)) return;
    if (e.target.dataset.in === 'q') setChange(item, 'dQty', isFinite(v) ? Math.round(v) : 0);
    if (e.target.dataset.in === 'p') setChange(item, 'dPrice', isFinite(v) && v > -100 ? v / 100 : 0);
    after();
    changed(false);
  }
  body.addEventListener('input', e => {
    const tr = e.target.closest('tr[data-idx]'); if (!tr || !e.target.dataset.in) return;
    const p = items[+tr.dataset.idx];
    onCellInput(e, p, () => { renderRow(tr); syncRankRow(p); });
  });
  body.addEventListener('click', e => {
    const mbtn = e.target.closest('[data-months]');
    if (mbtn) { const tr = mbtn.closest('tr[data-idx]'); toggleMonths(items[+tr.dataset.idx], mbtn); return; }
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr'), p = items[+tr.dataset.idx];
    clearInputErrors(tr);
    resetItem(p);
    renderRow(tr); syncRankRow(p); changed(false);
  });

  // ---------- Per-month qty popover ----------
  const pop = $('monthPop'), grid = $('monthGrid');
  let popItem = null, popAnchor = null;
  grid.innerHTML = data.months.map((m, i) => `<label class="mcell" data-i="${i}"><span class="mcell-head"><span class="mname">${m.name}</span><span class="mbase" data-mb="${i}"></span></span>
      <input class="cell-input num" type="text" autocomplete="off" spellcheck="false" data-m="${i}" placeholder="–" /></label>`).join('');
  function placePop() {
    if (!popItem || !popAnchor) return;
    const r = popAnchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let left = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w));
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  }
  function toggleMonths(item, anchor) {
    if (popItem && K(popItem.k) === K(item.k)) { closeMonths(); return; }
    if (popItem) closeMonths(false);
    popItem = item; popAnchor = anchor;
    $('monthPopTitle').textContent = item.k;
    grid.querySelectorAll('input').forEach(input => input.setAttribute('aria-label', 'Qty change ' + item.k + ' ' + data.months[+input.dataset.m].name));
    pop.hidden = false;
    renderMonthPop(); placePop();
    syncButtons(item);
    grid.querySelector('input:not(:disabled)')?.focus();
  }
  function closeMonths(restoreFocus = true) {
    if (!popItem) return;
    const item = popItem, anchor = popAnchor;
    clearInputErrors(pop);
    popItem = null; popAnchor = null; pop.hidden = true;
    syncButtons(item);
    updateActions();
    if (restoreFocus && anchor?.isConnected) anchor.focus();
  }
  const syncButtons = item => document.querySelectorAll('#productBody tr, #recBody tr').forEach(tr => {
    const p = tr.dataset.idx !== undefined ? items[+tr.dataset.idx] : tr.dataset.key ? itemByKey(tr.dataset.key) : null;
    if (p && K(p.k) === K(item.k)) tr.querySelector('[data-months]')?.setAttribute('aria-expanded', String(!!popItem && K(popItem.k) === K(p.k)));
  });
  function renderMonthPop() {
    if (!popItem) return;
    const p = popItem, eff = effective(p), ch = eff.ch;
    grid.querySelectorAll('.mcell').forEach(cell => {
      const i = +cell.dataset.i, on = inPeriod(i);
      const input = cell.querySelector('input');
      cell.classList.toggle('off', !on);
      input.disabled = !on || !!eff.mixed;
      cell.querySelector('[data-mb]').textContent = nf0.format(p.q[i] || 0);
      if (document.activeElement !== input && input.getAttribute('aria-invalid') !== 'true') { const v = qtyAt(ch, i); input.value = v ? fmtQ(v) : ''; }
      input.classList.toggle('changed', !!qtyAt(ch, i));
      setSign(input, qtyAt(ch, i));
    });
    const d = qtyDelta(p, ch);
    $('monthSum').innerHTML = `Period total <b class="${toneCls(d)}">${dint(d)} units</b>`;
    $('monthFlat').disabled = !hasMonths(ch);
  }
  grid.addEventListener('input', e => {
    if (!popItem || e.target.dataset.m === undefined) return;
    if (!validateNumber(e.target, 'q')) return;
    const v = readNum(e.target, 'q');
    setMonth(popItem, +e.target.dataset.m, isFinite(v) ? Math.round(v) : 0);
    syncManualRow(popItem); syncRankRow(popItem); renderMonthPop(); changed(false);
  });
  $('monthFlat').addEventListener('click', () => {
    if (!popItem) return;
    const ch = effective(popItem).ch, vals = Array.from({ length: 12 }, (_, i) => qtyAt(ch, i)).filter((v, i) => inPeriod(i));
    const avg = vals.length ? Math.round(vals.reduce((a, v) => a + v, 0) / vals.length) : 0;
    clearInputErrors(pop);
    setChange(popItem, 'dQty', avg); syncManualRow(popItem); syncRankRow(popItem); renderMonthPop(); changed(false);
  });
  pop.querySelectorAll('[data-pop-close]').forEach(b => b.addEventListener('click', () => closeMonths()));
  pop.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeMonths(); } });
  document.addEventListener('mousedown', e => { if (popItem && !pop.contains(e.target) && !e.target.closest('[data-months]')) closeMonths(false); });
  window.addEventListener('resize', placePop);
  ['manualWrap', 'recWrap'].forEach(id => $(id).addEventListener('scroll', placePop, { passive: true }));

  // ---------- Per set / per unit ----------
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.mode === SPLIT ? SPLIT : COMBINED;
    if (mode === state.mode) return;
    if (invalidInputs().length) { invalidInputs()[0].focus(); return; }
    closeMonths(false);
    if (mode === SPLIT) toSplit(); else toCombined();
    state.mode = mode;
    dopStale = true;
    buildTable(); rows.forEach(renderRow); changed(false);
    scheduleRank(0);
  }));

  // ---------- Filter ----------
  const fq = $('fq'), fchanged = $('fchanged');
  const isItemChanged = p => { const e = effective(p); return !!(e.mixed || e.inherited || hasAny(e.own)); };
  const filterActive = () => !!(fq.value.trim() || fchanged.checked || Object.values(fsel).some(s => s.size));
  function matches(p) {
    const q = fq.value.trim().toLowerCase();
    return (!q || (p.k + ' ' + p.sub + ' ' + p.members.join(' ')).toLowerCase().includes(q))
      && Object.entries(fsel).every(([key, set]) => !set.size || set.has(p[key]))
      && (!fchanged.checked || isItemChanged(p));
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
    $('changedFacetCount').textContent = nf0.format(items.filter(isItemChanged).length);
    $('clearFilters').disabled = !filterActive();
  }
  const onFilter = () => { applyFilter(); scheduleRank(); };
  $('filters').addEventListener('input', onFilter);
  $('filters').addEventListener('change', onFilter);
  $('clearFilters').addEventListener('click', () => {
    fq.value = ''; fchanged.checked = false;
    Object.values(fsel).forEach(s => s.clear());
    $('facets').querySelectorAll('input').forEach(b => { b.checked = false; });
    onFilter(); fq.focus();
  });

  function clearInputErrors(scope) {
    scope.querySelectorAll('input[aria-invalid="true"]').forEach(input => { input.setCustomValidity(''); input.removeAttribute('aria-invalid'); delete input.dataset.error; });
  }
  const resetProducts = () => {
    closeMonths(false);
    state.products = {}; clearInputErrors($('productSection'));
    rows.forEach(renderRow); changed(false);
    if (recOn()) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
  };
  $('resetProducts').addEventListener('click', () => window.OpUI.confirm('Discard every qty and price change? The period and exchange rate stay as they are.', resetProducts, 'Discard changes', 'Discard'));
  $('btnResetAll').addEventListener('click', () => window.OpUI.confirm('Reset the period, exchange rate, sales qty and sales price to the base data?', () => {
    closeMonths(false);
    const { mode, sim, name } = state; state = blank(); state.mode = mode; state.sim = sim; state.name = name; fxUi = 'base';
    clearInputErrors($('editor')); renderAll(); changed(true);
    if (recOn()) scheduleRank(0);
  }, 'Reset the simulation', 'Reset'));

  // ---------- Calculation (server) and profit line ----------
  let timer = null, seq = 0, previewController = null, calculationState = 'pending', lastResult = null;
  const invalidInputs = () => Array.from(document.querySelectorAll('#editor input[aria-invalid="true"], #monthPop input[aria-invalid="true"]'))
    .filter(input => !input.disabled && !['recQty', 'recPrice'].includes(input.id));
  const status = (text, kind) => { const s = $('previewStatus'); s.textContent = text; s.dataset.kind = kind || ''; };
  function invalidatePreview() {
    clearTimeout(timer); ++seq; previewController?.abort();
    $('summary').classList.remove('loading'); $('summary').setAttribute('aria-busy', 'false');
    $('editor').classList.add('is-calc');
    calculationState = 'invalid';
    $('retryPreview').classList.add('hidden'); updateActions();
  }
  function validateNumber(input, kind) {
    input.setCustomValidity('');
    const v = readNum(input, kind);
    const blank = isBlank(input);
    const invalidNumber = input.validity.badInput || (!blank && !Number.isFinite(v));
    const message = invalidNumber ? 'Enter a valid number.'
      : kind === 'p' && !blank && v <= -100 ? 'The price change must be above −100%.'
      : kind === 'q' && !blank && !Number.isInteger(v) ? 'Qty must be a whole number.'
      : kind === 'fx' && !blank && (!Number.isInteger(v) || v <= 0) ? 'The exchange rate must be a whole number above 0, or empty for the base rate.' : '';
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

  /** Profit line bridge: a zero line across the middle; totals scale against each other, the four effects against
      the largest effect. Positive values rise above the line, negative ones hang below it in red. */
  function renderBridge(r) {
    const steps = { base: r.base.op, qty: r.bridge.volume, price: r.bridge.price, import: r.bridge.importCharge, rate: r.bridge.fx, sim: r.sim.op };
    const maxTotal = Math.max(Math.abs(steps.base), Math.abs(steps.sim), 1e-9);
    const maxEffect = Math.max(...['qty', 'price', 'import', 'rate'].map(k => Math.abs(steps[k])), 1e-9);
    document.querySelectorAll('#plBridge [data-step]').forEach(el => {
      const key = el.dataset.step, v = steps[key], total = key === 'base' || key === 'sim';
      const bar = el.querySelector('.wf-bar'), val = el.querySelector('.wf-val');
      const h = Math.abs(v) < 0.05 ? 0 : Math.max(8, Math.abs(v) / (total ? maxTotal : maxEffect) * 100);
      const hh = 'max(2px, ' + (h / 2) + '%)';
      bar.style.height = h ? hh : '0';
      bar.style.top = v >= 0 ? 'calc(50% - ' + hh + ')' : 'calc(50% + 1px)';
      bar.className = 'wf-bar ' + (v < -0.05 ? 'neg' : total ? key : v > 0.05 ? 'pos' : 'flat');
      val.textContent = total ? mn(v) : dmn(v);
      val.className = 'wf-val ' + (total ? '' : toneCls(v));
    });
    $('plBridge').setAttribute('aria-label', `Profit bridge: base ${mn(steps.base)}, qty ${dmn(steps.qty)}, price ${dmn(steps.price)}, import charge ${dmn(steps.import)}, exchange rate ${dmn(steps.rate)}, simulated ${mn(steps.sim)} million IDR`);
  }
  function renderResult(r) {
    const d = r.sim.op - r.base.op;
    tweenText($('plOp'), lastResult?.sim.op, r.sim.op, mn);
    const chip = $('plDelta');
    chip.textContent = (d > 0.05 ? '↑ ' : d < -0.05 ? '↓ ' : '') + dmn(d);
    chip.title = 'Change vs base operating profit ' + mn(r.base.op);
    $('plOp').title = 'Operating margin ' + neg(nf2.format(r.sim.opPct * 100)) + '%';
    tone(chip, d);
    if (lastResult && Math.abs((lastResult.sim.op - lastResult.base.op) - d) >= 0.05) bump(chip);
    renderBridge(r);
    tweenText($('plSales'), lastResult?.sim.sales, r.sim.sales, mn);
    const dSales = r.sim.sales - r.base.sales;
    $('plSalesDelta').textContent = Math.abs(dSales) < 0.05 ? '' : dmn(dSales);
    tone($('plSalesDelta'), dSales);
    $('plMargin').textContent = neg(nf2.format(r.sim.opPct * 100)) + '%';
    $('plMargin').title = 'OP ÷ sales amount. Base ' + neg(nf2.format(r.base.opPct * 100)) + '%';
    const dMargin = (r.sim.opPct - r.base.opPct) * 100;
    $('plMarginDelta').textContent = Math.abs(dMargin) < 0.005 ? '' : (dMargin > 0 ? '+' : '') + neg(nf2.format(dMargin)) + ' pt';
    tone($('plMarginDelta'), Math.abs(dMargin) < 0.005 ? 0 : dMargin);
  }
  async function preview() {
    if (invalidInputs().length) { invalidatePreview(); return; }
    const my = seq;
    previewController?.abort(); previewController = new AbortController();
    calculationState = 'pending'; updateActions();
    $('summary').classList.add('loading');
    $('summary').setAttribute('aria-busy', 'true');
    $('editor').classList.add('is-calc');
    try {
      const res = await post(data.urls.preview, payload(), previewController.signal);
      if (res.status === 401) { location.reload(); return; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const r = await res.json();
      if (my !== seq) return;
      calculationState = 'ready';
      renderResult(r);   // reads the previous lastResult to animate from it
      lastResult = r;
      setDop(r.models); renderAllDop();
      $('retryPreview').classList.add('hidden');
    } catch (e) {
      if (my !== seq) return;
      calculationState = 'error';
      $('retryPreview').classList.remove('hidden');
    } finally {
      if (my === seq) {
        $('summary').classList.remove('loading');
        $('summary').setAttribute('aria-busy', 'false');
        $('editor').classList.remove('is-calc');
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
    $('btnGenerate').title = invalid ? 'Fix the highlighted input first' : n === 0 ? 'Change the qty or price of a model to save' : '';
    $('summary').classList.toggle('input-error', invalid);
    $('resetProducts').disabled = n === 0 && !errors.some(input => input.closest('#productSection, #monthPop'));
    $('btnResetAll').disabled = n === 0 && !invalid && !fxTouched() && !periodTouched();
    $('unsavedTag').classList.toggle('hidden', n === 0 && !fxTouched() && !periodTouched());
    if (invalid) status('Fix the highlighted input', 'err');
    else if (calculationState === 'error') status('Calculation failed', 'err');
    else if (calculationState === 'pending') status('Calculating…', 'busy');
    else status(n === 0 ? 'No models changed' : n + (n === 1 ? ' model changed' : ' models changed'));
  }

  function changed(full) {
    if (full) { renderPeriod(); rows.forEach(renderRow); renderMonthPop(); }
    applyFilter();
    updateTotals();
    clearTimeout(timer); ++seq; previewController?.abort();
    calculationState = invalidInputs().length ? 'invalid' : 'pending';
    $('editor').classList.add('is-calc');
    $('retryPreview').classList.add('hidden');
    updateActions();
    saveDraft();
    if (calculationState !== 'invalid') timer = setTimeout(preview, 250);
    const pk = JSON.stringify([state.monthStart, state.monthEnd, state.fxGlobal, state.fxMonth, state.mode]);
    if (pk !== lastPeriodKey) { lastPeriodKey = pk; scheduleRank(); }
    else if (recOn() && full) $('recBody').querySelectorAll('tr[data-key]').forEach(tr => renderRankRow(tr));
  }
  let lastPeriodKey = '';
  /** Total qty change over the period for the current view (sets count CU units in the combined view). */
  function qtyTotal() { return items_().reduce((a, p) => a + qtyDelta(p, effective(p).ch), 0); }
  function updateTotals() {
    const n = items.filter(isItemChanged).length;
    const el = $('changedCount');
    el.textContent = n ? n + ' changed' : '';
    el.title = n ? 'Δ qty ' + dint(qtyTotal()) + (state.mode === SPLIT ? ' units (CU and CS counted separately)' : ' units') + ' in the period' : '';
  }
  $('retryPreview').addEventListener('click', () => { ++seq; preview(); });
  function renderAll() { buildTable(); renderPeriod(); rows.forEach(renderRow); applyFilter(); }

  // ---------- Ranked mode ----------
  // Models are sorted by the OP gain if the test scenario is applied (vs no change). Qty and price in this grid are
  // the same simulation inputs as in the manual grid. OP is calculated per data row, so the gain of one model does
  // not depend on the others and the order stays put while the user types.
  const recQty = $('recQty'), recPrice = $('recPrice');
  const ALL = 100000;
  let recTimer = null, recSeq = 0, recItems = [];
  const ownTimers = new Map(), ownSeq = new Map();
  const recOn = () => state.sim === 'rekomendasi';
  const recStatus = msg => { $('recStatus').textContent = msg; };
  const noProducts = () => ({ ...payload(), products: {} });
  const itemByKey = key => items.find(i => K(i.k) === K(key)) || unitByCode.get(K(key));
  function scenario() {
    const q = readNum(recQty, 'q'), p = readNum(recPrice, 'p');
    const dQty = isFinite(q) ? Math.round(q) : 0, dPricePct = isFinite(p) ? p : 0;
    return { dQty, dPrice: dPricePct / 100, invalid: dPricePct <= -100, empty: !dQty && !dPricePct };
  }

  function setSim(mode) {
    if (invalidInputs().length) { invalidInputs()[0].focus(); return; }
    closeMonths(false);
    state.sim = mode === 'rekomendasi' ? 'rekomendasi' : 'manual';
    const on = recOn();
    document.querySelectorAll('[data-sim]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sim === state.sim)));
    $('recPanel').classList.toggle('hidden', !on);
    $('recWrap').classList.toggle('hidden', !on);
    $('recStatus').classList.toggle('hidden', !on);
    $('manualWrap').classList.toggle('hidden', on);
    if (on) {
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
    if (!recOn()) return;
    const sc = scenario();
    recPrice.setAttribute('aria-invalid', String(sc.invalid));
    setSign(recQty, sc.dQty); setSign(recPrice, sc.dPrice);
    if (sc.invalid) {
      recItems = []; $('recBody').innerHTML = '';
      recStatus('The test price must be above −100%.');
      return;
    }
    recTimer = setTimeout(rank, delay);
  }
  async function rank() {
    const sc = scenario(); if (sc.invalid) return;
    const my = recSeq;
    recStatus('Ranking models…');
    $('recWrap').classList.add('loading');
    // The filters (search and facets) also limit the candidates.
    const filtered = filterActive() ? items.filter(p => matches(p)).map(p => p.k) : null;
    if (filtered && filtered.length === 0) { recItems = []; renderRank({ total: 0, positive: 0, items: [] }, sc); $('recWrap').classList.remove('loading'); return; }
    try {
      // split: the qty test and the price test come back as two separate gains.
      const res = await post(data.urls.recommend, { input: noProducts(), dQty: sc.dQty, dPrice: sc.dPrice, keys: filtered, top: ALL, split: true });
      if (res.status === 401) { location.reload(); return; }
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || ('HTTP ' + res.status));
      if (my !== recSeq) return;
      recItems = r.items;
      // Default order: by the qty gain when a qty test is set, otherwise by the price gain.
      // Default order: the qty gain, else the price gain, else (no test yet) the current OP.
      if (!rankSort.user) rankSort = { key: sc.dQty ? 'gq' : sc.dPrice ? 'gp' : 'op', dir: -1, user: false };
      renderRank(r, sc);
    } catch (e) {
      if (my !== recSeq) return;
      recStatus('Ranking failed: ' + e.message);
      $('retryRank').classList.remove('hidden');
    } finally {
      if (my === recSeq) $('recWrap').classList.remove('loading');
    }
  }
  // Ranked grid sorting: any numeric column, ascending or descending. "Rank" is the position in the current order.
  let rankSort = { key: 'gq', dir: -1, user: false }, lastRank = null;
  const opPct = x => (x.salesNow ? x.opNow / x.salesNow * 100 : null);
  const RSORT = { gq: x => x.dOpQty, gp: x => x.dOpPrice, op: x => x.opNow, pct: opPct, qty: x => { const it = itemByKey(x.key); return it ? sumPeriod(it.q) : 0; } };
  const gainCell = (v, max, title) => v == null
    ? '<td class="col-gain"><span class="muted">–</span></td>'
    : `<td class="col-gain" title="${title}"><span class="gain"><span class="gain-track"><span class="gain-bar ${v < -0.05 ? 'neg' : v > 0.05 ? 'pos' : 'flat'}" style="width:${Math.max(2, Math.abs(v) / max * 100).toFixed(1)}%"></span></span><b class="${toneCls(v)}">${dmn(v)}</b></span></td>`;
  function renderRank(r, sc) {
    lastRank = { r, sc };
    $('recQtyHead').textContent = sc.dQty ? 'OP gain, ' + dint(sc.dQty) + ' units' : 'OP gain, qty';
    $('recPriceHead').textContent = sc.dPrice ? 'OP gain, ' + (sc.dPrice > 0 ? '+' : '') + neg(nf1.format(sc.dPrice * 100)) + '% price' : 'OP gain, price';
    document.querySelectorAll('#recTable th[data-rsort]').forEach(th =>
      th.setAttribute('aria-sort', th.dataset.rsort === rankSort.key ? (rankSort.dir > 0 ? 'ascending' : 'descending') : 'none'));
    const f = RSORT[rankSort.key];
    const list = r.items.slice().sort((a, b) => {
      const x = f(a), y = f(b);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (x - y) * rankSort.dir || a.key.localeCompare(b.key);
    });
    const maxQ = Math.max(1e-9, ...list.map(x => Math.abs(x.dOpQty || 0)));
    const maxP = Math.max(1e-9, ...list.map(x => Math.abs(x.dOpPrice || 0)));
    $('recBody').innerHTML = list.map((x, i) => {
      const item = itemByKey(x.key);
      if (!item) return '';
      const pct = opPct(x);
      return `
      <tr data-key="${esc(x.key)}">
        <td class="num col-rank">${i + 1}</td>
        ${modelCell(item)}
        <td class="col-series">${esc(item.s)}</td>
        ${gainCell(x.dOpQty, maxQ, 'OP ' + mn(x.opNow) + ' → ' + mn(x.opNow + (x.dOpQty || 0)) + ' with the qty test')}
        ${gainCell(x.dOpPrice, maxP, 'OP ' + mn(x.opNow) + ' → ' + mn(x.opNow + (x.dOpPrice || 0)) + ' with the price test')}
        <td class="num ${x.opNow < -0.05 ? 'tone-down' : ''}">${mn(x.opNow)}</td>
        <td class="num ${pct != null && pct < -0.05 ? 'tone-down' : 'muted'}">${pct == null ? '–' : neg(nf1.format(pct)) + '%'}</td>
        <td class="num" data-c="own"><span class="muted">–</span></td>
        <td class="num" data-c="qty"></td>
        <td class="num col-edit">${editInput('q', 'Monthly qty change ' + esc(item.k))}</td>
        <td class="num col-edit">${editInput('p', 'Price change ' + esc(item.k) + ', percent')}</td>
        ${actCell(item)}
      </tr>`;
    }).join('') || '<tr class="empty-row"><td colspan="12">No models match the filters.</td></tr>';
    $('recBody').querySelectorAll('tr[data-key]').forEach(tr => { renderRankRow(tr); ownDelta(tr.dataset.key, 0); });
    recStatus(sc.empty ? 'Sorted by OP now. Enter a test qty or price to see the OP gain.'
      : `${nf0.format(r.positive)} of ${nf0.format(r.total)} gain profit from ${sc.dQty ? 'the qty test' : 'the price test'}`);
  }
  document.querySelectorAll('#recTable th[data-rsort] button').forEach(btn => btn.addEventListener('click', () => {
    const key = btn.closest('th').dataset.rsort;
    // First click sorts high to low (the useful direction for gains and OP), the next click flips it.
    rankSort = { key, dir: rankSort.key === key ? -rankSort.dir : -1, user: true };
    if (lastRank) renderRank(lastRank.r, lastRank.sc);
  }));
  /** Fill the cells and inputs of one ranked row from the state (same as the manual grid). */
  function renderRankRow(tr) {
    const item = itemByKey(tr.dataset.key); if (!item) return;
    tr.querySelector('[data-c=qty]').textContent = nf0.format(sumPeriod(item.q));
    renderInputs(tr, item, effective(item));
  }
  /** Δ OP from the numbers the user entered for this model (vs no change). */
  function ownDelta(key, delay = 350) {
    clearTimeout(ownTimers.get(K(key)));
    const my = (ownSeq.get(K(key)) || 0) + 1; ownSeq.set(K(key), my);
    const cell = () => rowOfRank(key)?.querySelector('[data-c=own]');
    cell()?.classList.remove('loading');
    const item = itemByKey(key); if (!item) return;
    const eff = effective(item);
    if (eff.mixed) { if (cell()) cell().innerHTML = '<span class="muted">per unit</span>'; return; }
    const v = eff.ch;
    if (hasMonths(v)) { if (cell()) cell().innerHTML = `<span class="muted" title="Varies by month">${dint(qtyDelta(item, v))} units</span>`; return; }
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
        cell().innerHTML = x ? `<b class="${toneCls(x.dOp)}" title="OP ${mn(x.opNow)} → ${mn(x.opAfter)}">${dmn(x.dOp)}</b>` : '<span class="muted">–</span>';
      } catch (e) {
        if (ownSeq.get(K(key)) === my && cell()) cell().innerHTML = '<span class="tone-down">failed</span>';
      } finally {
        if (ownSeq.get(K(key)) === my) cell()?.classList.remove('loading');
      }
    }, delay));
  }
  const rowOfRank = key => Array.from($('recBody').querySelectorAll('tr[data-key]')).find(tr => K(tr.dataset.key) === K(key));
  const syncManualRow = item => { const tr = rows.find(r => K(items[+r.dataset.idx].k) === K(item.k)); if (tr) renderRow(tr); };
  const syncRankRow = item => { if (!recOn()) return; const tr = rowOfRank(item.k); if (tr) { renderRankRow(tr); ownDelta(item.k); } };

  $('recBody').addEventListener('input', e => {
    const tr = e.target.closest('tr[data-key]'); if (!tr || !e.target.dataset.in) return;
    const item = itemByKey(tr.dataset.key); if (!item) return;
    onCellInput(e, item, () => { renderRankRow(tr); syncManualRow(item); ownDelta(item.k); });
  });
  $('recBody').addEventListener('click', e => {
    const mbtn = e.target.closest('[data-months]');
    if (mbtn) { toggleMonths(itemByKey(mbtn.closest('tr[data-key]').dataset.key), mbtn); return; }
    const btn = e.target.closest('[data-reset]'); if (!btn) return;
    const tr = btn.closest('tr[data-key]'), item = itemByKey(tr.dataset.key);
    clearInputErrors(tr); resetItem(item); renderRankRow(tr); syncManualRow(item); changed(false); ownDelta(item.k, 0);
  });
  [recQty, recPrice].forEach(el => el.addEventListener('input', () => scheduleRank()));
  $('retryRank').addEventListener('click', () => scheduleRank(0));

  // Leaving a grid input rewrites it in the display format ("120" becomes "+120", "2.5" becomes "+2,5").
  const normalize = e => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || t.getAttribute('aria-invalid') === 'true') return;
    setTimeout(() => {
      const tr = t.closest('tr');
      if (tr?.dataset.idx !== undefined) renderRow(tr);
      else if (tr?.dataset.key) renderRankRow(tr);
      else if (t.dataset.m !== undefined) renderMonthPop();
      else if (t === recQty || t === recPrice) {
        const sc = scenario();
        if (t === recQty) recQty.value = sc.dQty ? fmtQ(sc.dQty) : '';
        if (t === recPrice && !sc.invalid) recPrice.value = sc.dPrice ? fmtP(+(sc.dPrice * 100).toFixed(4)) : '';
      }
    }, 0);
  };
  // Arrow keys and the mouse wheel (on the focused field) step a value: price 0,1 %, qty 1 unit; Shift steps ×10.
  // The fields are text inputs (so they can show a sign), so this replaces the browser's number stepping.
  const stepKind = t => !(t instanceof HTMLInputElement) ? null
    : t.dataset.in === 'p' || t === recPrice ? 'p' : t.dataset.in === 'q' || t.dataset.m !== undefined || t === recQty ? 'q' : null;
  function stepValue(t, dir, big) {
    const kind = stepKind(t); if (!kind || t.disabled) return false;
    const cur = readNum(t, kind), base = Number.isFinite(cur) ? cur : 0;
    const step = (kind === 'p' ? 0.1 : 1) * (big ? 10 : 1);
    let next = Math.round((base + dir * step) * 10) / 10;
    if (kind === 'p') next = Math.max(-99.9, next); else next = Math.round(next);
    t.value = next ? (kind === 'p' ? fmtP(next) : fmtQ(next)) : '';
    t.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  const onStepKey = e => {
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.altKey && !e.ctrlKey && !e.metaKey && stepValue(e.target, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey)) e.preventDefault();
  };
  const onStepWheel = e => {
    // Shift + wheel arrives as horizontal scrolling in most browsers, so read deltaX too.
    const delta = e.deltaY || e.deltaX;
    if (e.target !== document.activeElement || !delta || e.ctrlKey) return;
    if (stepValue(e.target, delta < 0 ? 1 : -1, e.shiftKey)) e.preventDefault();
  };
  [$('editor'), pop].forEach(el => { el.addEventListener('keydown', onStepKey); el.addEventListener('wheel', onStepWheel, { passive: false }); });
  $('editor').addEventListener('focusout', normalize);
  pop.addEventListener('focusout', normalize);

  // ---------- Scenario name (pencil): used as the default name when saving ----------
  const nameEl = $('scenarioName'), nameInput = $('scenarioInput'), renameBtn = $('renameScenario'), defaultName = nameEl.textContent;
  const showName = () => { nameEl.textContent = state.name || defaultName; };
  renameBtn.addEventListener('click', () => {
    nameInput.value = state.name || ''; nameInput.placeholder = defaultName;
    nameEl.hidden = true; renameBtn.hidden = true; nameInput.hidden = false; nameInput.focus(); nameInput.select();
  });
  const endRename = save => {
    if (nameInput.hidden) return;
    if (save) { state.name = nameInput.value.trim().slice(0, 120) || null; saveDraft(); }
    nameInput.hidden = true; nameEl.hidden = false; renameBtn.hidden = false; showName();
    renameBtn.focus();
  };
  nameInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); endRename(true); }
    if (e.key === 'Escape') { e.preventDefault(); endRename(false); }
  });
  nameInput.addEventListener('blur', () => endRename(true));
  showName();

  // ---------- Filter pane on narrow screens ----------
  const setPane = open => {
    document.body.classList.toggle('pane-open', open);
    $('toggleFilters').setAttribute('aria-expanded', String(open));
    $('paneScrim').hidden = !open;
    if (open) fq.focus();
  };
  $('toggleFilters').addEventListener('click', () => setPane(!document.body.classList.contains('pane-open')));
  $('paneScrim').addEventListener('click', () => setPane(false));
  $('filters').addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('pane-open')) { setPane(false); $('toggleFilters').focus(); } });

  // ---------- Save and compare ----------
  const dlg = $('genDialog');
  let saving = false;
  function genFacts() {
    const n = changedCount();
    const facts = [['Period', periodText()], ['Exchange rate', $('rateLabel').textContent], ['Models changed', nf0.format(n)]];
    if (lastResult) facts.push(['Operating profit', mn(lastResult.base.op) + ' → ' + mn(lastResult.sim.op)]);
    $('genFacts').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  }
  $('btnGenerate').addEventListener('click', () => {
    if (calculationState !== 'ready' || invalidInputs().length) return;
    $('genError').classList.add('hidden'); genFacts();
    if (state.name && !$('genName').value) $('genName').value = state.name;
    dlg.showModal(); $('genName').focus();
  });
  dlg.addEventListener('cancel', e => { if (saving) e.preventDefault(); });
  dlg.addEventListener('close', () => $('btnGenerate').focus());
  ['genCancel', 'genX'].forEach(id => $(id).addEventListener('click', () => { if (!saving) dlg.close(); }));
  $('genForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (saving) return;
    if (calculationState !== 'ready' || invalidInputs().length) {
      $('genError').textContent = 'Wait for the latest calculation and fix the input before saving.';
      $('genError').classList.remove('hidden'); return;
    }
    saving = true;
    const btn = $('genSubmit'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Saving…';
    $('genCancel').disabled = true; $('genForm').setAttribute('aria-busy', 'true');
    try {
      const res = await post(data.urls.generate, { input: payload(), name: $('genName').value, notes: $('genNotes').value });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || (res.status === 401 ? 'Your session has expired. Reload the page and sign in again.' : 'HTTP ' + res.status));
      if (!data.initial) { try { localStorage.removeItem(draftKey); } catch { } }
      location.href = r.url;
    } catch (err) {
      $('genError').textContent = err.message; $('genError').classList.remove('hidden');
      btn.disabled = false;
      btn.innerHTML = label; saving = false; $('genCancel').disabled = false; $('genForm').removeAttribute('aria-busy');
    }
  });

  if (state.mode === SPLIT) toSplit(); else toCombined();
  renderAll();
  changed(false);
  setSim(state.sim);
})();
