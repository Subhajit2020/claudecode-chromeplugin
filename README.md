# Form to Sheet Webhook

Sends landing page form submissions to a Google Sheet, with a Chrome
extension dashboard to view recent submissions and get notified of new
ones.

## How it works

1. A Google Apps Script Web App (`apps-script/Code.gs`), bound to your
   Google Sheet, acts as the webhook endpoint. Your landing page form
   POSTs to this URL, and the script appends each submission as a new row.
2. The Chrome extension (`extension/`) connects to that same Web App to
   show recent submissions, link to the Sheet, and notify you when new
   submissions arrive.

## Setup

### 1. Google Sheet + Apps Script

1. Create (or open) a Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Delete the default code and paste in the contents of
   `apps-script/Code.gs`.
4. (Optional but recommended) Add a shared secret:
   - **Project Settings > Script Properties > Add script property**
   - Key: `WEBHOOK_SECRET`, Value: any random string.
5. **Deploy > New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Copy the deployment URL (ends in `/exec`). This is your webhook URL.

### 2. Landing page

Point your form's webhook/submission action at the Apps Script URL from
step 6. Submissions can be sent as:

- `application/json` POST body, e.g. `{ "name": "...", "email": "...", "secret": "..." }`
- or a standard form-encoded POST (`application/x-www-form-urlencoded`)

If you set `WEBHOOK_SECRET`, include a `secret` field with the matching
value in every submission.

The first submission creates a header row automatically based on the
field names you send, plus a `Timestamp` column.

### 3. Chrome extension

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the extension icon, then **Settings**:
   - Paste the Apps Script Web App URL.
   - (Optional) Enter the same `WEBHOOK_SECRET` value.
   - (Optional) Paste your Google Sheet URL for the "Open Google Sheet" link.
5. Click **Test connection** to verify it can reach your webhook.

The extension checks for new submissions every 5 minutes and shows a
badge/notification when new rows are added.
