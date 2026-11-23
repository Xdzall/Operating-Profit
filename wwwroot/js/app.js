// Shared behaviour: sidebar open/close, tabs, table filters, confirmation dialogs.
(function () {
  const shell = document.getElementById('shell');
  const toggle = document.getElementById('toggleSidebar');
  const collapse = document.getElementById('collapseSidebar');
  const scrim = document.getElementById('scrim');
  const sidebar = document.getElementById('sidebar');
  const main = document.querySelector('.main');
  const mobile = () => window.matchMedia('(max-width: 1023px)').matches;

  // Top bar turns into frosted glass once the page is scrolled.
  const glassBar = document.querySelector('.topbar');
  if (glassBar) {
    let ticking = false;
    const syncTopbar = () => { glassBar.classList.toggle('scrolled', window.scrollY > 4); ticking = false; };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(syncTopbar); } }, { passive: true });
    syncTopbar();
  }
  const syncSidebar = () => {
    if (!shell || !sidebar) return;
    const opened = mobile() ? shell.classList.contains('open') : true;
    document.body.classList.toggle('drawer-open', mobile() && opened);
    sidebar.inert = mobile() && !opened;
    if (main) main.inert = mobile() && opened;
    toggle?.setAttribute('aria-expanded', String(mobile() && opened));
    toggle?.setAttribute('aria-label', opened && mobile() ? 'Close navigation menu' : 'Open navigation menu');
    const isCollapsed = shell.classList.contains('collapsed');
    collapse?.setAttribute('aria-expanded', String(!isCollapsed));
    collapse?.setAttribute('aria-label', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
    collapse?.setAttribute('title', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
  };
  const closeSidebar = () => { shell.classList.remove('open'); syncSidebar(); toggle?.focus(); };

  try { if (localStorage.getItem('op.sidebar') === 'collapsed' && !mobile()) shell?.classList.add('collapsed'); } catch (e) { }
  // Top bar button: opens the drawer on small screens. Sidebar button: collapses the sidebar on desktop.
  toggle?.addEventListener('click', () => {
    shell.classList.toggle('open'); syncSidebar();
    if (shell.classList.contains('open')) sidebar.querySelector('a')?.focus();
  });
  collapse?.addEventListener('click', () => {
    shell.classList.toggle('collapsed');
    syncSidebar();
    try { localStorage.setItem('op.sidebar', shell.classList.contains('collapsed') ? 'collapsed' : 'open'); } catch (e) { }
  });
  scrim?.addEventListener('click', closeSidebar);
  document.getElementById('closeSidebar')?.addEventListener('click', closeSidebar);
  document.addEventListener('keydown', e => {
    if (!mobile() || !shell?.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSidebar(); }
    if (e.key === 'Tab') {
      const links = Array.from(sidebar.querySelectorAll('a[href], button:not([disabled])'));
      const first = links[0], last = links[links.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  });
  window.matchMedia('(max-width: 1023px)').addEventListener('change', () => {
    shell?.classList.remove('open'); syncSidebar();
  });
  syncSidebar();

  // Sidebar sub-menu anchors (sections on the same page): highlight the clicked item.
  document.querySelectorAll('.nav-sub a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    a.parentElement.querySelectorAll('a').forEach(x => x.classList.toggle('active', x === a));
    if (mobile()) { shell.classList.remove('open'); syncSidebar(); }
  }));

  // Tabs: a [data-tab] button shows the [data-panel] with the same name.
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const buttons = group.querySelectorAll('[data-tab]');
    group.setAttribute('role', 'tablist');
    group.setAttribute('aria-label', 'Comparison sections');
    buttons.forEach(b => {
      b.id = 'tab-' + b.dataset.tab;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'panel-' + b.dataset.tab);
      const panel = document.querySelector('[data-panel="' + b.dataset.tab + '"]');
      if (panel) {
        panel.id = 'panel-' + b.dataset.tab;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', b.id);
        panel.tabIndex = 0;
      }
    });
    const show = name => {
      buttons.forEach(b => {
        const selected = b.dataset.tab === name;
        b.classList.toggle('active', selected);
        b.setAttribute('aria-selected', String(selected));
        b.tabIndex = selected ? 0 : -1;
      });
      document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== name));
      document.querySelectorAll('.nav-sub a[href*="tab="]').forEach(a => a.classList.toggle('active', new URL(a.href).searchParams.get('tab') === name));
      const url = new URL(location.href);
      url.searchParams.set('tab', name);
      history.replaceState(null, '', url);
    };
    buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    // Sidebar sub-menu links to tabs of the current page switch the tab without reloading.
    document.querySelectorAll('.nav-sub a[href*="tab="]').forEach(a => a.addEventListener('click', e => {
      const target = new URL(a.href);
      const name = target.searchParams.get('tab');
      if (target.pathname !== location.pathname || !Array.from(buttons).some(b => b.dataset.tab === name)) return;
      e.preventDefault(); show(name);
      if (mobile()) { shell.classList.remove('open'); syncSidebar(); }
    }));
    group.addEventListener('keydown', e => {
      const index = Array.from(buttons).indexOf(e.target);
      if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
        : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      show(buttons[next].dataset.tab); buttons[next].focus();
    });
    const activeTab = Array.from(buttons).find(b => b.classList.contains('active')) || buttons[0];
    if (activeTab) show(activeTab.dataset.tab);
  });

  // Generic table filter: [data-filter-for="tableId [tableId…]"] holds input[data-f] / select[data-f] / checkbox[data-f=changed].
  // Several ids filter side-by-side tables together (rows stay aligned); the count comes from the first table.
  document.querySelectorAll('[data-filter-for]').forEach(bar => {
    const ids = bar.dataset.filterFor.split(/\s+/).filter(Boolean);
    const tables = ids.map(id => document.getElementById(id)).filter(Boolean);
    if (!tables.length) return;
    const rows = tables.flatMap(t => Array.from(t.querySelectorAll('tbody tr[data-row]')));
    const counter = document.querySelector('[data-count-for="' + ids[0] + '"]');
    const apply = () => {
      const q = (bar.querySelector('[data-f=q]')?.value || '').trim().toLowerCase();
      const series = bar.querySelector('[data-f=series]')?.value || '';
      const customer = bar.querySelector('[data-f=customer]')?.value || '';
      const region = bar.querySelector('[data-f=region]')?.value || '';
      const onlyChanged = bar.querySelector('[data-f=changed]')?.checked;
      const unit = bar.querySelector('[data-f=unit]')?.value || '';
      const role = bar.querySelector('[data-f=role]')?.value || '';
      const status = bar.querySelector('[data-f=status]')?.value || '';
      const source = bar.querySelector('[data-f=source]')?.value || '';
      let n = 0;
      rows.forEach(r => {
        const ok = (!q || (r.dataset.search || r.textContent.toLowerCase()).includes(q)) && (!series || r.dataset.series === series)
          && (!customer || r.dataset.customer === customer) && (!region || r.dataset.region === region)
          && (!onlyChanged || r.dataset.changed === '1') && (!unit || (r.dataset.unit || '').split(' ').includes(unit))
          && (!role || r.dataset.role === role) && (!status || r.dataset.status === status) && (!source || r.dataset.source === source);
        r.classList.toggle('hidden', !ok);
        // Rows in a hidden tbody (e.g. the other combined/per-unit view) are not counted.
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
      const active = [series, customer, region, onlyChanged, unit, role, status, source].filter(Boolean).length;
      const badge = bar.querySelector('[data-filter-active]');
      if (badge) badge.textContent = active ? active + ' active' : '';
      const reset = bar.querySelector('[data-filter-reset]');
      if (reset) reset.disabled = !q && !active;
    };
    bar.querySelector('[data-filter-reset]')?.addEventListener('click', () => {
      bar.querySelectorAll('[data-f]').forEach(input => {
        if (input.type === 'checkbox') input.checked = false;
        else input.value = '';
      });
      apply();
      bar.querySelector('[data-f=q]')?.focus();
    });
    bar.addEventListener('input', apply);
    bar.addEventListener('change', apply);
    apply();
  });

  // Confirmation before destructive actions. Uses our own <dialog> instead of window.confirm(): the built-in
  // confirm is blocked in some webviews or after the user chose "don't show dialogs again", which would
  // silently cancel the form.
  let confirmDialog = null;
  const askConfirm = (message, onYes, title, yesLabel) => {
    const opener = document.activeElement;
    if (!confirmDialog) {
      confirmDialog = document.createElement('dialog');
      confirmDialog.className = 'modal';
      confirmDialog.setAttribute('aria-labelledby', 'confirmTitle');
      confirmDialog.setAttribute('aria-describedby', 'confirmText');
      confirmDialog.innerHTML =
        '<div class="modal-head"><h3 id="confirmTitle">Confirm delete</h3></div>' +
        '<div class="modal-body"><p id="confirmText"></p></div>' +
        '<div class="modal-foot">' +
        '<button type="button" class="btn btn-outline" data-confirm-no>Cancel</button>' +
        '<button type="button" class="btn btn-danger" data-confirm-yes>Delete</button></div>';
      document.body.appendChild(confirmDialog);
      confirmDialog.querySelector('[data-confirm-no]').addEventListener('click', () => confirmDialog.close());
    }
    confirmDialog.querySelector('#confirmText').textContent = message;
    confirmDialog.querySelector('#confirmTitle').textContent = title || 'Confirm delete';
    const yes = confirmDialog.querySelector('[data-confirm-yes]');
    yes.textContent = yesLabel || 'Delete';
    yes.className = 'btn ' + (!yesLabel || yesLabel === 'Delete' ? 'btn-danger' : 'btn-primary');
    confirmDialog.onclose = () => opener?.focus();
    yes.onclick = () => { confirmDialog.close(); onYes(); };
    if (typeof confirmDialog.showModal === 'function') {
      confirmDialog.showModal();
      confirmDialog.querySelector('[data-confirm-no]').focus();
    } else if (window.confirm(message)) onYes();
  };
  window.OpUI = { confirm: askConfirm };
  document.querySelectorAll('form[data-confirm]').forEach(f => f.addEventListener('submit', e => {
    if (f.dataset.confirmed === '1') return;
    e.preventDefault();
    askConfirm(f.dataset.confirm, () => {
      f.dataset.confirmed = '1';
      window.OpUI.busy(f);
      HTMLFormElement.prototype.submit.call(f);
    }, f.dataset.confirmTitle, f.dataset.confirmYes);
  }));

  // Popovers built on <details> (filters, column menu, help): close on outside click or Escape.
  document.querySelectorAll('details.filter-pop, details.calc-pop').forEach(pop => {
    document.addEventListener('click', e => { if (pop.open && !pop.contains(e.target)) pop.open = false; });
    pop.addEventListener('keydown', e => { if (e.key === 'Escape') { pop.open = false; pop.querySelector('summary').focus(); } });
  });

  // Account menu: close on outside click or Escape.
  const userMenu = document.querySelector('.user-menu');
  if (userMenu) {
    document.addEventListener('click', e => { if (userMenu.open && !userMenu.contains(e.target)) userMenu.open = false; });
    userMenu.addEventListener('keydown', e => { if (e.key === 'Escape') { userMenu.open = false; userMenu.querySelector('summary').focus(); } });
  }

  // Regular forms: clear validation, progress feedback and no double submits.
  const pendingForms = new Map();
  window.OpUI.busy = form => {
    if (pendingForms.has(form)) return;
    const buttons = Array.from(form.querySelectorAll('button[type="submit"]'));
    pendingForms.set(form, buttons.map(b => ({ b, html: b.innerHTML, disabled: b.disabled })));
    form.setAttribute('aria-busy', 'true');
    buttons.forEach(b => { b.disabled = true; b.textContent = b.dataset.busyLabel || 'Processing…'; });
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

  // Password fields keep the browser's own autocomplete; add a show/hide toggle.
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

  // Track the topbar height so sticky panels and section anchors are not hidden under it.
  const topbar = document.querySelector('.topbar');
  if (topbar && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => document.documentElement.style.setProperty('--header-height', topbar.offsetHeight + 'px')).observe(topbar);
  }
  document.querySelectorAll('.table-wrap').forEach(wrap => {
    const table = wrap.querySelector('table');
    if (!table) return;
    const sync = () => {
      const overflow = wrap.scrollWidth > wrap.clientWidth + 2;
      wrap.classList.toggle('can-scroll', overflow);
      wrap.classList.toggle('at-end', wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 2);
    };
    wrap.addEventListener('scroll', sync, { passive: true });
    if (typeof ResizeObserver !== 'undefined') { const observer = new ResizeObserver(sync); observer.observe(wrap); observer.observe(table); }
    sync();
  });
})();
