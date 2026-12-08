// Users page: change-role dialog, temporary password copy, and dialogs that reopen after a redirect.
(function () {
  const $ = id => document.getElementById(id);

  // Change role: one dialog, filled from the row that opened it.
  const roleDialog = $('roleDialog'), roleForm = $('roleForm');
  let original = '';
  const syncRole = () => {
    const picked = roleForm.querySelector('input[name=role]:checked')?.value;
    $('roleSave').disabled = !picked || picked === original;
  };
  document.querySelectorAll('[data-role-open]').forEach(b => b.addEventListener('click', () => {
    original = b.dataset.role;
    roleForm.action = b.dataset.action;
    roleForm.querySelectorAll('input[name=role]').forEach(r => { r.checked = r.value === original; });
    $('roleTitle').textContent = 'Change role of ' + b.dataset.user;
    $('roleNote').textContent = b.dataset.user + ' is signed out and gets the new role at the next sign-in.';
    syncRole();
    window.OpUI.openDialog(roleDialog, b.closest('[data-menu]')?.querySelector('[data-menu-button]'));
  }));
  roleForm?.addEventListener('change', syncRole);

  // Temporary password: copy username and password together.
  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const status = $('copyStatus');
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.querySelector('[data-copy-label]').textContent = 'Copied';
      status.textContent = 'Username and password copied.';
    } catch {
      // The clipboard can be unavailable on an HTTP intranet: select the text for a manual copy instead.
      let text = $('manualCredentials');
      if (!text) {
        text = document.createElement('textarea');
        text.id = 'manualCredentials'; text.className = 'input manual-copy'; text.readOnly = true;
        text.setAttribute('aria-label', 'Username and temporary password to copy');
        status.before(text);
      }
      text.value = button.dataset.copy; text.focus(); text.select();
      status.textContent = 'Press Ctrl+C to copy the selected text.';
    }
  }));

  // Dialogs marked data-autoopen (the new credential, or Create account with an error) open on load.
  document.querySelectorAll('dialog[data-autoopen]').forEach(d => window.OpUI.openDialog(d, document.querySelector('[data-open="' + d.id + '"]')));
})();
