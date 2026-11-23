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
      button.querySelector('[data-copy-label]').textContent = 'Copied';
      status.textContent = 'Username and temporary password copied.';
    } catch {
      // The clipboard may be unavailable on an HTTP intranet. Provide the full text for manual copying.
      let text = document.getElementById('manualCredentials');
      if (!text) {
        text = document.createElement('textarea');
        text.id = 'manualCredentials'; text.className = 'input mono'; text.readOnly = true;
        text.setAttribute('aria-label', 'Username and temporary password to copy');
        button.after(text);
      }
      text.value = button.dataset.copy; text.focus(); text.select();
      status.textContent = 'Automatic copy is not available. Press Ctrl+C or use the Copy menu on the selected text.';
    }
  }));
})();
