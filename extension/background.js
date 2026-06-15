importScripts('shared.js');

const ALARM_NAME = 'check-submissions';
const CHECK_INTERVAL_MINUTES = 5;

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL_MINUTES });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    checkForNewSubmissions();
  }
});

async function checkForNewSubmissions() {
  try {
    const config = await getConfig();
    if (!config.webAppUrl) return;

    const data = await fetchRecentSubmissions(1);
    const stored = await chrome.storage.sync.get([STORAGE_KEYS.lastSeenTotal]);

    if (stored[STORAGE_KEYS.lastSeenTotal] === undefined) {
      // First run: record the current total without notifying, so we only
      // alert on submissions that arrive after the extension is installed.
      await chrome.storage.sync.set({ [STORAGE_KEYS.lastSeenTotal]: data.total });
      return;
    }

    const lastSeenTotal = stored[STORAGE_KEYS.lastSeenTotal];

    if (data.total > lastSeenTotal) {
      const newCount = data.total - lastSeenTotal;
      chrome.action.setBadgeText({ text: String(newCount) });
      chrome.action.setBadgeBackgroundColor({ color: '#1a73e8' });

      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'New form submission',
        message: `${newCount} new submission${newCount === 1 ? '' : 's'} received.`,
      });
    }
  } catch (err) {
    // Silently ignore; the popup will surface configuration/connection errors.
  }
}
