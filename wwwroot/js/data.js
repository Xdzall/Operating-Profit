// Upload data dasar: 1 file (CU + CS) atau 2 file (line CU dan line CS) yang digabung.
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
    if (files.length > 2) message = 'Pilih maksimal 2 file: satu untuk line CU dan satu untuk line CS.';
    else if (files.some(f => !/\.(xlsx|xlsm|xls)$/i.test(f.name))) message = 'Format file harus .xlsx, .xlsm, atau .xls.';
    else if (files.some(f => f.size > 60 * 1024 * 1024)) message = 'Ukuran file melebihi 60 MB. Pilih file yang lebih kecil.';
    else if (files.some(f => f.size === 0)) message = 'File kosong. Pilih file Excel yang berisi data.';
    file.setCustomValidity(message);
    file.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message;
    name.textContent = files.length === 0 ? 'Belum ada file dipilih'
      : files.map(f => f.name + ' · ' + mb(f.size)).join('  +  ') + (files.length === 2 ? ' (digabung)' : '');
    drop.classList.toggle('has-file', files.length > 0 && !message);
    drop.classList.toggle('has-error', Boolean(message));
    button.disabled = uploading || files.length === 0 || Boolean(message);
    if (clear) clear.disabled = uploading || files.length === 0;
    return files.length > 0 && !message;
  };
  clear?.addEventListener('click', () => {
    file.value = ''; validate();
    status.textContent = 'File yang valid langsung menjadi data aktif.';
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
    button.querySelector('[data-upload-label]').textContent = 'Memproses file…';
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Upload dan validasi sedang berjalan, biasanya 10–60 detik. Tunggu hingga hasil muncul.';
  });
  window.addEventListener('pageshow', () => {
    uploading = false;
    form.removeAttribute('aria-busy');
    button.querySelector('[data-upload-label]').textContent = 'Upload & validasi';
    status.textContent = 'File yang valid langsung menjadi data aktif.';
    validate();
  });
  validate();
})();
