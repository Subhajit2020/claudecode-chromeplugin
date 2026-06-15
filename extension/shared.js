// Shared helpers for reading/writing extension configuration and talking
// to the Apps Script Web App.

const STORAGE_KEYS = {
  webAppUrl: 'webAppUrl',
  sheetUrl: 'sheetUrl',
  secret: 'secret',
  lastSeenTotal: 'lastSeenTotal',
};

function getConfig() {
  return chrome.storage.sync.get([
    STORAGE_KEYS.webAppUrl,
    STORAGE_KEYS.sheetUrl,
    STORAGE_KEYS.secret,
  ]);
}

function setConfig(values) {
  return chrome.storage.sync.set(values);
}

function buildUrl(webAppUrl, params) {
  const url = new URL(webAppUrl);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
}

async function fetchRecentSubmissions(limit = 10) {
  const config = await getConfig();
  if (!config.webAppUrl) {
    throw new Error('No webhook URL configured. Open the extension options to set it up.');
  }

  const url = buildUrl(config.webAppUrl, {
    action: 'recent',
    limit,
    secret: config.secret,
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const data = await response.json();
  if (data.status === 'error') {
    throw new Error(data.message || 'Unknown error from webhook');
  }

  return data;
}
