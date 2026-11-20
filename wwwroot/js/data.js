(function () {
  const drop = document.getElementById('drop');
  const file = document.getElementById('file');
  const form = document.getElementById('uploadForm');
  const button = document.getElementById('uploadBtn');
  const error = document.getElementById('fileError');
  const name = document.getElementById('fileName');
  if (!file || !form) return;
  const validate = () => {
    const selected = file.files[0];
    let message = '';
    if (file.files.length > 1) message = 'Pilih satu file Excel untuk setiap upload.';
    else if (selected && !/\.(xlsx|xlsm|xls)$/i.test(selected.name)) message = 'Format file harus .xlsx, .xlsm, atau .xls.';
    else if (selected && selected.size > 60 * 1024 * 1024) message = 'Ukuran file melebihi 60 MB. Pilih file yang lebih kecil.';
    else if (selected && selected.size === 0) message = 'File kosong. Pilih file Excel yang berisi data.';
    file.setCustomValidity(message);
    file.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message;
    name.textContent = selected ? selected.name + ' · ' + (selected.size / 1048576).toLocaleString('id-ID', {maximumFractionDigits: 1}) + ' MB' : 'Belum ada file dipilih';
    drop.classList.toggle('has-file', Boolean(selected) && !message);
    drop.classList.toggle('has-error', Boolean(message));
    return Boolean(selected) && !message;
  };
  file.addEventListener('change', validate);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
  drop.addEventListener('dragleave', e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('drag'); });
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('drag');
    if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; validate(); }
  });
  form.addEventListener('submit', e => {
    if (!validate()) { e.preventDefault(); file.reportValidity(); return; }
    button.disabled = true;
    button.querySelector('[data-upload-label]').textContent = 'Memproses file…';
    form.setAttribute('aria-busy', 'true');
    document.getElementById('uploadStatus').textContent = 'Upload dan validasi sedang berjalan, biasanya 10–30 detik. Tunggu hingga hasil muncul.';
  });
  validate();
})();
