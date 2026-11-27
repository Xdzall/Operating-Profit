// Base data upload drawer: 1 file (CU + CS) or 2 files (CU line and CS line) merged into one version.
(function () {
  const $ = id => document.getElementById(id);
  const drawer = $('uploadDrawer'), drop = $('drop'), file = $('file'), form = $('uploadForm');
  const button = $('uploadBtn'), error = $('fileError'), list = $('fileList'), status = $('uploadStatus');
  if (!file || !form) return;
  const READY = 'A file that passes the checks becomes the active base data right away.';
  const ICON = { file: $('tplFile')?.innerHTML || '', x: $('tplRemove')?.innerHTML || '' };
  let uploading = false;
  const mb = n => (n / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const validate = () => {
    const files = Array.from(file.files);
    let message = '';
    if (files.length > 2) message = 'Choose at most 2 files: one for the CU line and one for the CS line.';
    else if (files.some(f => !/\.(xlsx|xlsm|xls)$/i.test(f.name))) message = 'Only Excel files work here (.xlsx, .xlsm or .xls).';
    else if (files.some(f => f.size > 60 * 1024 * 1024)) message = 'A file is larger than 60 MB. Remove unused sheets or choose a smaller file.';
    else if (files.some(f => f.size === 0)) message = 'A file is empty. Choose the MP Maps Source file that contains data.';
    file.setCustomValidity(message);
    file.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message;
    list.innerHTML = files.map(f => `<div class="file-row">${ICON.file}<div><b>${esc(f.name)}</b><small>${mb(f.size)}${files.length === 2 ? ', merged with the other file' : ''}</small></div></div>`).join('')
      + (files.length ? `<button type="button" class="btn btn-tertiary btn-sm" id="clearFiles">${ICON.x} Remove ${files.length === 1 ? 'file' : 'files'}</button>` : '');
    $('clearFiles')?.addEventListener('click', () => { file.value = ''; validate(); status.textContent = READY; file.focus(); });
    drop.classList.toggle('has-error', Boolean(message));
    drop.hidden = files.length > 0 && !message;
    button.disabled = uploading || files.length === 0 || Boolean(message);
    return files.length > 0 && !message;
  };
  file.addEventListener('change', validate);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
  drop.addEventListener('dragleave', e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('drag'); });
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('drag');
    if (uploading) return;
    if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; validate(); }
  });
  form.addEventListener('submit', e => {
    if (uploading) { e.preventDefault(); return; }
    if (!validate()) { e.preventDefault(); file.reportValidity(); return; }
    uploading = true;
    button.disabled = true;
    form.querySelectorAll('[data-close]').forEach(b => { b.disabled = true; });
    button.querySelector('[data-upload-label]').textContent = 'Checking file…';
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Uploading and checking, usually 10 to 60 seconds. Keep this page open.';
  });
  drawer?.addEventListener('cancel', e => { if (uploading) e.preventDefault(); });
  window.addEventListener('pageshow', () => {
    uploading = false;
    form.removeAttribute('aria-busy');
    form.querySelectorAll('[data-close]').forEach(b => { b.disabled = false; });
    button.querySelector('[data-upload-label]').textContent = 'Upload and check';
    status.textContent = READY;
    validate();
  });
  validate();
  // /data?upload=1 (from the header menu or the empty simulation page) opens the drawer right away.
  if (new URLSearchParams(location.search).get('upload') === '1') window.OpUI?.openDialog(drawer, $('openUpload'));
})();
