const statusEl = document.getElementById('status');
const tableEl = document.getElementById('table');
const refreshBtn = document.getElementById('refresh');
const openSheetEl = document.getElementById('open-sheet');
const openOptionsEl = document.getElementById('open-options');

openOptionsEl.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

refreshBtn.addEventListener('click', () => load());

async function load() {
  statusEl.textContent = 'Loading...';
  statusEl.classList.remove('error');
  tableEl.classList.add('hidden');

  const config = await getConfig();

  if (config.sheetUrl) {
    openSheetEl.href = config.sheetUrl;
    openSheetEl.classList.remove('hidden');
  } else {
    openSheetEl.classList.add('hidden');
  }

  if (!config.webAppUrl) {
    statusEl.textContent = 'Not configured yet. Click "Settings" to add your webhook URL.';
    return;
  }

  try {
    const data = await fetchRecentSubmissions(10);
    render(data);

    statusEl.textContent = `${data.total} total submission${data.total === 1 ? '' : 's'}`;

    // Mark these as seen so the background badge clears.
    await chrome.storage.sync.set({ [STORAGE_KEYS.lastSeenTotal]: data.total });
    chrome.action.setBadgeText({ text: '' });
  } catch (err) {
    statusEl.textContent = err.message;
    statusEl.classList.add('error');
  }
}

function render(data) {
  const thead = tableEl.querySelector('thead');
  const tbody = tableEl.querySelector('tbody');
  thead.innerHTML = '';
  tbody.innerHTML = '';

  if (!data.headers || data.headers.length === 0 || data.rows.length === 0) {
    tableEl.classList.add('hidden');
    return;
  }

  const headerRow = document.createElement('tr');
  data.headers.forEach((header) => {
    const th = document.createElement('th');
    th.textContent = header;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);

  data.rows.forEach((row) => {
    const tr = document.createElement('tr');
    data.headers.forEach((header) => {
      const td = document.createElement('td');
      const value = row[header];
      td.textContent = value === undefined || value === null ? '' : String(value);
      td.title = td.textContent;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  tableEl.classList.remove('hidden');
}

load();
