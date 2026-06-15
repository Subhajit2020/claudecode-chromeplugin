const form = document.getElementById('settings-form');
const webAppUrlEl = document.getElementById('webAppUrl');
const secretEl = document.getElementById('secret');
const sheetUrlEl = document.getElementById('sheetUrl');
const statusEl = document.getElementById('status');
const testBtn = document.getElementById('test');

async function load() {
  const config = await getConfig();
  webAppUrlEl.value = config.webAppUrl || '';
  secretEl.value = config.secret || '';
  sheetUrlEl.value = config.sheetUrl || '';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  await setConfig({
    [STORAGE_KEYS.webAppUrl]: webAppUrlEl.value.trim(),
    [STORAGE_KEYS.secret]: secretEl.value.trim(),
    [STORAGE_KEYS.sheetUrl]: sheetUrlEl.value.trim(),
  });
  showStatus('Saved.', 'success');
});

testBtn.addEventListener('click', async () => {
  await setConfig({
    [STORAGE_KEYS.webAppUrl]: webAppUrlEl.value.trim(),
    [STORAGE_KEYS.secret]: secretEl.value.trim(),
    [STORAGE_KEYS.sheetUrl]: sheetUrlEl.value.trim(),
  });

  showStatus('Testing...', '');
  try {
    const data = await fetchRecentSubmissions(1);
    showStatus(`Connected. ${data.total} submission(s) found.`, 'success');
  } catch (err) {
    showStatus(err.message, 'error');
  }
});

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.classList.remove('error', 'success');
  if (type) statusEl.classList.add(type);
}

load();
