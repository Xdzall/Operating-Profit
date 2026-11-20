(function () {
  document.querySelectorAll('[data-role-original]').forEach(select => {
    const save = select.form.querySelector('[data-role-save]');
    const sync = () => { save.disabled = select.value === select.dataset.roleOriginal; };
    select.addEventListener('change', sync);
    window.addEventListener('pageshow', sync);
    sync();
  });

  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const status = document.getElementById('copyStatus');
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.querySelector('[data-copy-label]').textContent = 'Tersalin';
      status.textContent = 'Username dan password sementara berhasil disalin.';
    } catch {
      // Clipboard dapat tidak tersedia pada intranet HTTP. Sediakan seluruh teks untuk salin manual.
      let text = document.getElementById('manualCredentials');
      if (!text) {
        text = document.createElement('textarea');
        text.id = 'manualCredentials'; text.className = 'input mono'; text.readOnly = true;
        text.setAttribute('aria-label', 'Username dan password sementara untuk disalin');
        button.after(text);
      }
      text.value = button.dataset.copy; text.focus(); text.select();
      status.textContent = 'Salin otomatis tidak tersedia. Tekan Ctrl+C atau gunakan menu Salin untuk teks yang dipilih.';
    }
  }));
})();
