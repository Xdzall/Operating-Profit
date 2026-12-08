// Shared behaviour: menus, dialogs and drawers, confirmations, toasts, tabs, table filters, busy forms,
// password fields and table fitting.
(function () {
  const $ = id => document.getElementById(id);

  // ---------- Menus: [data-menu] holds a [data-menu-button] and a [data-menu-panel] ----------
  // Panels are positioned fixed next to their button, so a menu inside a scrolling table is never clipped.
  let openMenu = null;
  const placeMenu = menu => {
    const button = menu.querySelector('[data-menu-button]'), panel = menu.querySelector('[data-menu-panel]');
    const r = button.getBoundingClientRect();
    panel.style.position = 'fixed';
    panel.style.top = '0px'; panel.style.left = '0px';
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const right = panel.classList.contains('menu-right');
    let left = right ? r.right - w : r.left;
    left = Math.min(window.innerWidth - w - 8, Math.max(8, left));
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8 && r.top - h - 4 > 8) top = r.top - h - 4;
    panel.style.left = left + 'px';
    panel.style.top = Math.max(8, top) + 'px';
    panel.style.maxHeight = (window.innerHeight - Math.max(8, top) - 8) + 'px';
  };
  const closeMenu = (focusButton) => {
    if (!openMenu) return;
    const menu = openMenu; openMenu = null;
    menu.querySelector('[data-menu-panel]').hidden = true;
    const button = menu.querySelector('[data-menu-button]');
    button.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
    if (focusButton) button.focus();
  };
  const showMenu = menu => {
    if (openMenu && openMenu !== menu) closeMenu(false);
    const panel = menu.querySelector('[data-menu-panel]');
    panel.hidden = false;
    menu.classList.add('is-open');
    menu.querySelector('[data-menu-button]').setAttribute('aria-expanded', 'true');
    openMenu = menu;
    placeMenu(menu);
    const first = panel.querySelector('.is-on, input:not([type=hidden]):not(:disabled), select, button:not(:disabled), a[href]');
    first?.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-menu-button]');
    if (button) {
      const menu = button.closest('[data-menu]');
      if (openMenu === menu) closeMenu(false); else showMenu(menu);
      return;
    }
    if (e.target.closest('[data-menu-close]') && openMenu?.contains(e.target)) { closeMenu(true); return; }
    if (openMenu && !openMenu.contains(e.target) && !e.target.closest('dialog')) closeMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openMenu && !document.querySelector('dialog[open]')) { e.preventDefault(); closeMenu(true); }
    if (openMenu && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && openMenu.contains(document.activeElement) && document.activeElement.matches('.menu-item, .option')) {
      e.preventDefault();
      const list = Array.from(openMenu.querySelectorAll('.menu-item:not(:disabled), .option:not(:disabled)'));
      const i = list.indexOf(document.activeElement);
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
    }
  });
  window.addEventListener('resize', () => openMenu && placeMenu(openMenu));
  document.addEventListener('scroll', e => {
    if (openMenu && !openMenu.querySelector('[data-menu-panel]').contains(e.target)) placeMenu(openMenu);
  }, true);

  // ---------- Dialogs and drawers: [data-open="id"] opens <dialog id>; [data-close] inside closes ----------
  const openDialog = (dlg, opener) => {
    if (!dlg || dlg.open) return;
    closeMenu(false);
    dlg._opener = opener || document.activeElement;
    dlg.showModal();
    (dlg.querySelector('[autofocus]') || dlg.querySelector('input:not([type=hidden]):not(:disabled), select, textarea, button:not([data-close])'))?.focus();
  };
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) { e.preventDefault(); openDialog($(opener.dataset.open), opener); return; }
    const closer = e.target.closest('dialog [data-close]');
    if (closer) closer.closest('dialog').close();
  });
  document.querySelectorAll('dialog').forEach(dlg => {
    dlg.addEventListener('close', () => { const o = dlg._opener; if (o?.isConnected) o.focus(); });
    // Clicking the scrim (the dialog's own box outside its content) closes it, unless it is busy.
    dlg.addEventListener('mousedown', e => { if (e.target === dlg && !dlg.querySelector('[aria-busy=true]')) dlg.close(); });
  });

  // ---------- Toasts ----------
  const toasts = $('toasts');
  const armToast = t => {
    t.querySelector('.toast-x')?.addEventListener('click', () => t.remove());
    if (!t.hasAttribute('data-sticky')) setTimeout(() => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 250); }, 6000);
  };
  toasts?.querySelectorAll('.toast').forEach(armToast);
  const toast = (message, kind) => {
    if (!toasts) return;
    const t = document.createElement('div');
    t.className = 'toast toast-' + (kind || 'ok');
    t.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    t.innerHTML = ($('tplIconOk')?.innerHTML || '') + '<span></span><button type="button" class="toast-x" aria-label="Dismiss">' + ($('tplIconX')?.innerHTML || '×') + '</button>';
    t.querySelector('span').textContent = message;
    toasts.appendChild(t); armToast(t);
  };

  // ---------- Confirmation dialog (own <dialog>, because window.confirm can be blocked) ----------
  let confirmDialog = null;
  const askConfirm = (message, onYes, title, yesLabel, opts = {}) => {
    // A confirmation started from a menu item closes the menu; focus then returns to the menu's button.
    let opener = document.activeElement;
    if (openMenu && (openMenu.contains(opener) || opener === document.body)) opener = openMenu.querySelector('[data-menu-button]');
    closeMenu(false);
    if (!confirmDialog) {
      confirmDialog = document.createElement('dialog');
      confirmDialog.className = 'dialog dialog-sm';
      confirmDialog.setAttribute('aria-labelledby', 'confirmTitle');
      confirmDialog.setAttribute('aria-describedby', 'confirmText');
      confirmDialog.innerHTML =
        '<div class="dialog-head"><h2 id="confirmTitle"></h2></div>' +
        '<div class="dialog-body"><p id="confirmText" class="dialog-text"></p>' +
        '<label class="field hidden" id="confirmTypeField"><span class="field-label" id="confirmTypeLabel"></span><input class="input" id="confirmTypeInput" autocomplete="off" autocapitalize="none" spellcheck="false" /></label></div>' +
        '<div class="dialog-foot"><button type="button" class="btn btn-secondary" data-confirm-no>Cancel</button>' +
        '<button type="button" class="btn btn-primary" data-confirm-yes></button></div>';
      document.body.appendChild(confirmDialog);
      confirmDialog.querySelector('[data-confirm-no]').addEventListener('click', () => confirmDialog.close());
      confirmDialog.addEventListener('mousedown', e => { if (e.target === confirmDialog) confirmDialog.close(); });
    }
    const yes = confirmDialog.querySelector('[data-confirm-yes]');
    const typeField = $('confirmTypeField'), typeInput = $('confirmTypeInput');
    $('confirmText').textContent = message;
    $('confirmTitle').textContent = title || 'Confirm';
    yes.textContent = yesLabel || 'Confirm';
    const danger = opts.danger ?? /^(Delete|Deactivate|Discard)/.test(yesLabel || '');
    yes.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
    typeField.classList.toggle('hidden', !opts.type);
    typeInput.value = '';
    yes.disabled = !!opts.type;
    if (opts.type) {
      $('confirmTypeLabel').textContent = 'Type ' + opts.type + ' to confirm';
      typeInput.oninput = () => { yes.disabled = typeInput.value.trim() !== opts.type; };
    }
    confirmDialog.onclose = () => opener?.focus();
    yes.onclick = () => { if (yes.disabled) return; confirmDialog.close(); onYes(); };
    if (typeof confirmDialog.showModal === 'function') {
      confirmDialog.showModal();
      (opts.type ? typeInput : confirmDialog.querySelector('[data-confirm-no]')).focus();
    } else if (window.confirm(message)) onYes();
  };
  window.OpUI = { confirm: askConfirm, toast, openDialog, closeMenu };
  document.addEventListener('submit', e => {
    const f = e.target;
    if (!f.matches('form[data-confirm]') || f.dataset.confirmed === '1') return;
    e.preventDefault();
    askConfirm(f.dataset.confirm, () => {
      f.dataset.confirmed = '1';
      window.OpUI.busy(f);
      HTMLFormElement.prototype.submit.call(f);
    }, f.dataset.confirmTitle, f.dataset.confirmYes, { type: f.dataset.confirmType, danger: f.dataset.confirmDanger === 'true' ? true : undefined });
  }, true);
  document.querySelectorAll('[data-reload]').forEach(b => b.addEventListener('click', () => location.reload()));

  // ---------- Tabs: a [data-tab] button shows the [data-panel] with the same name ----------
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const buttons = group.querySelectorAll('[data-tab]');
    group.setAttribute('role', 'tablist');
    buttons.forEach(b => {
      b.id = 'tab-' + b.dataset.tab;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'panel-' + b.dataset.tab);
      const panel = document.querySelector('[data-panel="' + b.dataset.tab + '"]');
      if (panel) { panel.id = 'panel-' + b.dataset.tab; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', b.id); }
    });
    const show = name => {
      buttons.forEach(b => {
        const selected = b.dataset.tab === name;
        b.setAttribute('aria-selected', String(selected));
        b.tabIndex = selected ? 0 : -1;
      });
      document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== name));
      const url = new URL(location.href);
      url.searchParams.set('tab', name);
      history.replaceState(null, '', url);
      document.dispatchEvent(new CustomEvent('op:tab', { detail: name }));
    };
    buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    group.addEventListener('keydown', e => {
      const index = Array.from(buttons).indexOf(e.target);
      if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
        : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      show(buttons[next].dataset.tab); buttons[next].focus();
    });
    const activeTab = Array.from(buttons).find(b => b.getAttribute('aria-selected') === 'true') || buttons[0];
    if (activeTab) show(activeTab.dataset.tab);
  });

  // ---------- Segmented filters: [data-seg-for="tableId"] buttons with data-f / data-v set a hidden filter value ----------
  document.querySelectorAll('[data-seg]').forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    seg.querySelectorAll('button[data-v]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const input = seg.querySelector('input[type=hidden]');
    if (input) { input.value = b.dataset.v; input.dispatchEvent(new Event('change', { bubbles: true })); }
  }));

  // ---------- Generic table filter: [data-filter-for="tableId"] holds [data-f] inputs ----------
  document.querySelectorAll('[data-filter-for]').forEach(bar => {
    const ids = bar.dataset.filterFor.split(/\s+/).filter(Boolean);
    const tables = ids.map(id => $(id)).filter(Boolean);
    if (!tables.length) return;
    const rows = tables.flatMap(t => Array.from(t.querySelectorAll('tbody tr[data-row]')));
    const counter = document.querySelector('[data-count-for="' + ids[0] + '"]');
    const val = f => { const el = bar.querySelector('[data-f=' + f + ']'); return el ? (el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value) : ''; };
    const KEYS = ['series', 'customer', 'region', 'unit', 'role', 'status', 'source', 'owner', 'by'];
    const apply = () => {
      const q = val('q').trim().toLowerCase();
      const onlyChanged = val('changed');
      const sel = Object.fromEntries(KEYS.map(k => [k, val(k)]));
      let n = 0;
      rows.forEach(r => {
        const ok = (!q || (r.dataset.search || r.textContent.toLowerCase()).includes(q))
          && (!onlyChanged || r.dataset.changed === '1')
          && KEYS.every(k => !sel[k] || (k === 'unit' ? (r.dataset.unit || '').split(' ').includes(sel[k]) : r.dataset[k] === sel[k]));
        r.classList.toggle('hidden', !ok);
        if (ok && !r.parentElement.classList.contains('hidden') && tables[0].contains(r)) n++;
      });
      if (counter) {
        counter.textContent = n.toLocaleString('id-ID');
        const noun = counter.parentElement.querySelector('[data-one]');
        if (noun) noun.textContent = n === 1 ? noun.dataset.one : noun.dataset.many;
      }
      tables.forEach(table => table.querySelectorAll('tbody').forEach(tb => {
        const visible = tb.classList.contains('empty-body') ? n > 0 : tb.querySelector('tr[data-row]:not(.hidden)');
        tb.querySelector('.empty-row')?.classList.toggle('hidden', !!visible);
      }));
      const active = KEYS.filter(k => sel[k]).length + (onlyChanged ? 1 : 0);
      const reset = bar.querySelector('[data-filter-reset]');
      if (reset) reset.disabled = !q && !active;
    };
    bar.querySelector('[data-filter-reset]')?.addEventListener('click', () => {
      bar.querySelectorAll('[data-f]').forEach(input => { if (input.type === 'checkbox') input.checked = false; else input.value = ''; });
      bar.querySelectorAll('[data-seg] button[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === '')));
      apply();
      bar.querySelector('[data-f=q]')?.focus();
    });
    bar.addEventListener('input', apply);
    bar.addEventListener('change', apply);
    apply();
  });

  // ---------- Forms: progress feedback and no double submits ----------
  const pendingForms = new Map();
  window.OpUI.busy = form => {
    if (pendingForms.has(form)) return;
    const buttons = Array.from(form.querySelectorAll('button[type="submit"]'));
    pendingForms.set(form, buttons.map(b => ({ b, html: b.innerHTML, disabled: b.disabled })));
    form.setAttribute('aria-busy', 'true');
    buttons.forEach(b => { b.disabled = true; b.textContent = b.dataset.busyLabel || 'Working…'; });
  };
  document.querySelectorAll('form[method="post"]:not(#uploadForm)').forEach(form => {
    form.addEventListener('submit', e => {
      if (e.defaultPrevented) return;
      if (pendingForms.has(form)) { e.preventDefault(); return; }
      window.OpUI.busy(form);
    });
  });
  window.addEventListener('pageshow', () => {
    pendingForms.forEach((buttons, form) => {
      buttons.forEach(({ b, html, disabled }) => { b.innerHTML = html; b.disabled = disabled; });
      form.removeAttribute('aria-busy');
      delete form.dataset.confirmed;
    });
    pendingForms.clear();
  });

  // ---------- Password fields: show / hide toggle and a match check on "Confirm" ----------
  document.querySelectorAll('input[type="password"]').forEach((input, index) => {
    input.id ||= 'password-' + index;
    const wrap = document.createElement('span');
    wrap.className = 'password-input';
    input.replaceWith(wrap); wrap.appendChild(input);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'password-toggle';
    button.textContent = 'Show'; button.setAttribute('aria-controls', input.id);
    button.setAttribute('aria-label', 'Show password'); button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const shown = input.type === 'password';
      input.type = shown ? 'text' : 'password';
      button.textContent = shown ? 'Hide' : 'Show';
      button.setAttribute('aria-label', shown ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(shown));
    });
    wrap.appendChild(button);
  });
  document.querySelectorAll('.auth-form').forEach(form => {
    const confirm = form.querySelector('[name="Confirm"]');
    const next = form.querySelector('[name="Next"], [name="Password"]');
    if (!confirm || !next) return;
    const hint = document.createElement('span');
    hint.id = confirm.id + '-hint'; hint.className = 'field-error'; hint.setAttribute('aria-live', 'polite');
    confirm.closest('.field').appendChild(hint); confirm.setAttribute('aria-describedby', hint.id);
    const validate = () => {
      const mismatch = !!confirm.value && confirm.value !== next.value;
      confirm.setCustomValidity(mismatch ? 'The passwords do not match.' : '');
      confirm.setAttribute('aria-invalid', String(mismatch));
      hint.textContent = mismatch ? 'The passwords do not match.' : '';
    };
    confirm.addEventListener('input', validate); next.addEventListener('input', validate);
  });

  // ---------- Tables never scroll sideways on tablet and desktop ----------
  // A table wider than its container first gets compact cells (.is-fit); if it is still too wide it is scaled down with
  // CSS zoom, so text, inputs and icons shrink together. Phones keep horizontal scrolling. [data-no-fit] opts out.
  const FIT_MIN_ZOOM = 0.72;
  const fitMedia = window.matchMedia('(min-width: 640px)');
  const fitTable = (wrap, table) => {
    table.classList.remove('is-fit');
    table.style.zoom = '';
    if (!fitMedia.matches || wrap.hasAttribute('data-no-fit') || !wrap.clientWidth) return;
    const tooWide = () => wrap.scrollWidth > wrap.clientWidth + 1;
    if (!tooWide()) return;
    table.classList.add('is-fit');
    for (let i = 0; i < 4 && tooWide(); i++) {
      const zoom = Math.max(FIT_MIN_ZOOM, Math.floor((parseFloat(table.style.zoom) || 1) * wrap.clientWidth / wrap.scrollWidth * 1000) / 1000);
      table.style.zoom = String(zoom);
      if (zoom === FIT_MIN_ZOOM) break;
    }
  };
  const fitWraps = [];
  document.querySelectorAll('.table-wrap, .grid-wrap').forEach(wrap => {
    const table = wrap.querySelector('table');
    if (!table) return;
    let frame = 0, mutations = null;
    const refit = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        fitTable(wrap, table);
        mutations?.takeRecords();
      });
    };
    fitWraps.push(refit);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(refit).observe(wrap);
    mutations = new MutationObserver(refit);
    mutations.observe(table, { attributes: true, attributeFilter: ['class'], childList: true, subtree: false });
    const tbodyObserver = new MutationObserver(refit);
    table.querySelectorAll('thead, tbody, tfoot').forEach(part => tbodyObserver.observe(part, { childList: true }));
    refit();
  });
  fitMedia.addEventListener?.('change', () => fitWraps.forEach(refit => refit()));
  document.fonts?.ready.then(() => fitWraps.forEach(refit => refit()));
  document.addEventListener('op:tab', () => fitWraps.forEach(refit => refit()));
})();
