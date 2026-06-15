/**
 * Apps Script Web App that receives landing-page form submissions via
 * webhook (POST) and appends them as rows to the bound Google Sheet.
 * Also exposes a read-only GET endpoint used by the Chrome extension to
 * display recent submissions.
 *
 * Setup:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Replace the default Code.gs contents with this file.
 * 3. (Optional) Set a shared secret: Project Settings -> Script Properties
 *    -> add key "WEBHOOK_SECRET" with a value of your choice. If set, the
 *    landing page must send the same value as "secret" (query param or
 *    body field), otherwise requests are rejected.
 * 4. Deploy -> New deployment -> Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL - this is your webhook URL. Point your landing
 *    page form submission at this URL, and also paste it into the Chrome
 *    extension's options page.
 */

var SHEET_NAME = 'Submissions';

function doPost(e) {
  try {
    var data = parseRequestData(e);

    var secret = getSecret();
    if (secret && data.secret !== secret) {
      return jsonResponse({ status: 'error', message: 'Invalid secret' });
    }
    delete data.secret;

    var sheet = getOrCreateSheet();
    appendRow(sheet, data);

    return jsonResponse({ status: 'ok' });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message });
  }
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = params.action || 'ping';

  if (action === 'ping') {
    return jsonResponse({ status: 'ok' });
  }

  if (action === 'recent') {
    var secret = getSecret();
    if (secret && params.secret !== secret) {
      return jsonResponse({ status: 'error', message: 'Invalid secret' });
    }

    var limit = parseInt(params.limit, 10);
    if (isNaN(limit) || limit <= 0) limit = 10;

    var sheet = getOrCreateSheet();
    return jsonResponse(getRecentRows(sheet, limit));
  }

  return jsonResponse({ status: 'error', message: 'Unknown action' });
}

function getSecret() {
  return PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
}

function parseRequestData(e) {
  if (e.postData && e.postData.type === 'application/json' && e.postData.contents) {
    return JSON.parse(e.postData.contents);
  }

  // Fall back to form-encoded params (e.g. a standard HTML form POST).
  var data = {};
  var params = e.parameter || {};
  for (var key in params) {
    data[key] = params[key];
  }
  return data;
}

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  return sheet;
}

function appendRow(sheet, data) {
  var headers = getHeaders(sheet);
  var fields = Object.keys(data);

  // Add "Timestamp" as the first column if this is a brand new sheet.
  if (headers.length === 0) {
    headers = ['Timestamp'].concat(fields);
    sheet.appendRow(headers);
  } else {
    // Add any new fields as additional columns.
    var newFields = fields.filter(function (f) {
      return headers.indexOf(f) === -1;
    });
    if (newFields.length > 0) {
      headers = headers.concat(newFields);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }

  var row = headers.map(function (header) {
    if (header === 'Timestamp') return new Date();
    return Object.prototype.hasOwnProperty.call(data, header) ? data[header] : '';
  });

  sheet.appendRow(row);
}

function getHeaders(sheet) {
  var lastColumn = sheet.getLastColumn();
  if (lastColumn === 0) return [];
  return sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
}

function getRecentRows(sheet, limit) {
  var lastRow = sheet.getLastRow();
  var lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn === 0) {
    return { headers: getHeaders(sheet), rows: [], total: 0 };
  }

  var headers = getHeaders(sheet);
  var startRow = Math.max(2, lastRow - limit + 1);
  var numRows = lastRow - startRow + 1;
  var values = sheet.getRange(startRow, 1, numRows, lastColumn).getValues();

  values.reverse();

  var rows = values.map(function (rowValues) {
    var row = {};
    headers.forEach(function (header, i) {
      var value = rowValues[i];
      row[header] = (value instanceof Date) ? value.toISOString() : value;
    });
    return row;
  });

  return { headers: headers, rows: rows, total: lastRow - 1 };
}

function jsonResponse(obj) {
  var output = ContentService.createTextOutput(JSON.stringify(obj));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
