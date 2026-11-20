// Perilaku umum: buka/tutup sidebar, tab segment, filter tabel, konfirmasi hapus.
(function () {
  const shell = document.getElementById('shell');
  const toggle = document.getElementById('toggleSidebar');
  const scrim = document.getElementById('scrim');
  const sidebar = document.getElementById('sidebar');
  const main = document.querySelector('.main');
  const mobile = () => window.matchMedia('(max-width: 1023px)').matches;
  const syncSidebar = () => {
    if (!shell || !sidebar) return;
    const opened = mobile() ? shell.classList.contains('open') : true;
    document.body.classList.toggle('drawer-open', mobile() && opened);
    sidebar.inert = mobile() && !opened;
    if (main) main.inert = mobile() && opened;
    toggle?.setAttribute('aria-expanded', String(mobile() ? opened : !shell.classList.contains('collapsed')));
    toggle?.setAttribute('aria-label', mobile() ? opened ? 'Tutup menu navigasi' : 'Buka menu navigasi' : shell.classList.contains('collapsed') ? 'Perluas sidebar' : 'Ciutkan sidebar');
  };
  const closeSidebar = () => { shell.classList.remove('open'); syncSidebar(); toggle?.focus(); };

  try { if (localStorage.getItem('op.sidebar') === 'collapsed' && !mobile()) shell?.classList.add('collapsed'); } catch (e) { }
  toggle?.addEventListener('click', () => {
    if (mobile()) {
      shell.classList.toggle('open'); syncSidebar();
      if (shell.classList.contains('open')) sidebar.querySelector('a')?.focus();
      return;
    }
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

  // Tab segment: tombol [data-tab] menampilkan panel [data-panel] yang sama.
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const buttons = group.querySelectorAll('[data-tab]');
    group.setAttribute('role', 'tablist');
    group.setAttribute('aria-label', 'Bagian perbandingan');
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
      const url = new URL(location.href);
      url.searchParams.set('tab', name);
      history.replaceState(null, '', url);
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
    const activeTab = Array.from(buttons).find(b => b.classList.contains('active')) || buttons[0];
    if (activeTab) show(activeTab.dataset.tab);
  });

  // Filter tabel generik: [data-filter-for="tableId"] berisi input[data-f] / select[data-f] / checkbox[data-f=changed].
  document.querySelectorAll('[data-filter-for]').forEach(bar => {
    const table = document.getElementById(bar.dataset.filterFor);
    if (!table) return;
    const rows = Array.from(table.querySelectorAll('tbody tr[data-row]'));
    const counter = document.querySelector('[data-count-for="' + bar.dataset.filterFor + '"]');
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
        // Baris di tbody yang sedang disembunyikan (mis. tampilan gabung/pisah lain) tidak ikut dihitung.
        if (ok && !r.parentElement.classList.contains('hidden')) n++;
      });
      if (counter) counter.textContent = n.toLocaleString('id-ID');
      table.querySelectorAll('tbody').forEach(tb => {
        const visible = tb.classList.contains('empty-body') ? n > 0 : tb.querySelector('tr[data-row]:not(.hidden)');
        tb.querySelector('.empty-row')?.classList.toggle('hidden', !!visible);
      });
      const active = [series, customer, region, onlyChanged, unit, role, status, source].filter(Boolean).length;
      const badge = bar.querySelector('[data-filter-active]');
      if (badge) badge.textContent = active ? active + ' aktif' : '';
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

  // Konfirmasi sebelum hapus. Memakai <dialog> sendiri, bukan window.confirm(): confirm bawaan
  // diblokir di webview (mis. VS Code Simple Browser) atau bila pengguna pernah memilih
  // "jangan tampilkan dialog lagi", sehingga form batal terkirim tanpa pesan apa pun.
  let confirmDialog = null;
  const askConfirm = (message, onYes, title, yesLabel) => {
    const opener = document.activeElement;
    if (!confirmDialog) {
      confirmDialog = document.createElement('dialog');
      confirmDialog.className = 'modal';
      confirmDialog.setAttribute('aria-labelledby', 'confirmTitle');
      confirmDialog.setAttribute('aria-describedby', 'confirmText');
      confirmDialog.innerHTML =
        '<div class="modal-head"><h3 id="confirmTitle">Konfirmasi hapus</h3></div>' +
        '<div class="modal-body"><p id="confirmText"></p></div>' +
        '<div class="modal-foot">' +
        '<button type="button" class="btn btn-outline" data-confirm-no>Batal</button>' +
        '<button type="button" class="btn btn-danger" data-confirm-yes>Hapus</button></div>';
      document.body.appendChild(confirmDialog);
      confirmDialog.querySelector('[data-confirm-no]').addEventListener('click', () => confirmDialog.close());
    }
    confirmDialog.querySelector('#confirmText').textContent = message;
    confirmDialog.querySelector('#confirmTitle').textContent = title || 'Konfirmasi hapus';
    const yes = confirmDialog.querySelector('[data-confirm-yes]');
    yes.textContent = yesLabel || 'Hapus';
    yes.className = 'btn ' + (!yesLabel || yesLabel === 'Hapus' ? 'btn-danger' : 'btn-primary');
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

  // Menu akun: tutup saat klik di luar atau Escape.
  const userMenu = document.querySelector('.user-menu');
  if (userMenu) {
    document.addEventListener('click', e => { if (userMenu.open && !userMenu.contains(e.target)) userMenu.open = false; });
    userMenu.addEventListener('keydown', e => { if (e.key === 'Escape') { userMenu.open = false; userMenu.querySelector('summary').focus(); } });
  }

  // Formulir biasa: validasi jelas, umpan balik proses, dan cegah pengiriman ganda.
  const pendingForms = new Map();
  window.OpUI.busy = form => {
    if (pendingForms.has(form)) return;
    const buttons = Array.from(form.querySelectorAll('button[type="submit"]'));
    pendingForms.set(form, buttons.map(b => ({ b, html: b.innerHTML, disabled: b.disabled })));
    form.setAttribute('aria-busy', 'true');
    buttons.forEach(b => { b.disabled = true; b.textContent = b.dataset.busyLabel || 'Memproses…'; });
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

  // Kolom password tetap memakai autocomplete bawaan browser.
  document.querySelectorAll('input[type="password"]').forEach((input, index) => {
    input.id ||= 'password-' + index;
    const wrap = document.createElement('span');
    wrap.className = 'password-input';
    input.replaceWith(wrap); wrap.appendChild(input);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'password-toggle';
    button.textContent = 'Lihat'; button.setAttribute('aria-controls', input.id);
    button.setAttribute('aria-label', 'Tampilkan password'); button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const shown = input.type === 'password';
      input.type = shown ? 'text' : 'password';
      button.textContent = shown ? 'Sembunyikan' : 'Lihat';
      button.setAttribute('aria-label', shown ? 'Sembunyikan password' : 'Tampilkan password');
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
      confirm.setCustomValidity(mismatch ? 'Konfirmasi password tidak sama.' : '');
      confirm.setAttribute('aria-invalid', String(mismatch));
      hint.textContent = mismatch ? 'Konfirmasi password tidak sama.' : '';
    };
    confirm.addEventListener('input', validate); next.addEventListener('input', validate);
  });

  // Tinggi topbar dinamis menjaga hasil dan tautan bagian tidak tertutup judul.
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
