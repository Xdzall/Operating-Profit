// Base data upload: 1 file (CU + CS) or 2 files (CU line and CS line) merged into one.
(function () {
  const drop = document.getElementById('drop');
  const file = document.getElementById('file');
  const form = document.getElementById('uploadForm');
  const button = document.getElementById('uploadBtn');
  const error = document.getElementById('fileError');
  const name = document.getElementById('fileName');
  const clear = document.getElementById('clearFiles');
  const status = document.getElementById('uploadStatus');
  let uploading = false;
  if (!file || !form) return;
  const mb = n => (n / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB';
  const validate = () => {
    const files = Array.from(file.files);
    let message = '';
    if (files.length > 2) message = 'Choose at most 2 files: one for the CU line and one for the CS line.';
    else if (files.some(f => !/\.(xlsx|xlsm|xls)$/i.test(f.name))) message = 'The file must be .xlsx, .xlsm or .xls.';
    else if (files.some(f => f.size > 60 * 1024 * 1024)) message = 'The file is larger than 60 MB. Choose a smaller file.';
    else if (files.some(f => f.size === 0)) message = 'The file is empty. Choose an Excel file that contains data.';
    file.setCustomValidity(message);
    file.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message;
    name.textContent = files.length === 0 ? 'No file selected yet'
      : files.map(f => f.name + ' · ' + mb(f.size)).join('  +  ') + (files.length === 2 ? ' (merged)' : '');
    drop.classList.toggle('has-file', files.length > 0 && !message);
    drop.classList.toggle('has-error', Boolean(message));
    button.disabled = uploading || files.length === 0 || Boolean(message);
    if (clear) clear.disabled = uploading || files.length === 0;
    return files.length > 0 && !message;
  };
  clear?.addEventListener('click', () => {
    file.value = ''; validate();
    status.textContent = 'A valid file becomes the active data right away.';
    file.focus();
  });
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
    if (clear) clear.disabled = true;
    button.querySelector('[data-upload-label]').textContent = 'Processing file…';
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Upload and validation are running, usually 10–60 seconds. Wait until the result appears.';
  });
  window.addEventListener('pageshow', () => {
    uploading = false;
    form.removeAttribute('aria-busy');
    button.querySelector('[data-upload-label]').textContent = 'Upload & validate';
    status.textContent = 'A valid file becomes the active data right away.';
    validate();
  });
  validate();
})();
