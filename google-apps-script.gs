/**
 * Google Apps Script — Ghi 4 cột: Thời gian | Họ tên | SĐT | Giải thưởng
 * vào tab "Thangnq-lc01" của Google Sheet ROWANTO.
 */

const LIXI_ROWANTO_SS_ID = '18jrRLYGmE1sjCf634iYyrXo8EUnX0H4eNHaIqzUd6hg';
const LIXI_ROWANTO_TAB_NAME = 'Thangnq-lc01';
const LIXI_ROWANTO_TAB_GID = 2022909255;

function getTargetLixiSheet_() {
  const ss = SpreadsheetApp.openById(LIXI_ROWANTO_SS_ID);
  let sheet = ss.getSheetByName(LIXI_ROWANTO_TAB_NAME);
  if (!sheet) {
    const allSheets = ss.getSheets();
    for (let i = 0; i < allSheets.length; i++) {
      if (allSheets[i].getSheetId() === LIXI_ROWANTO_TAB_GID) {
        sheet = allSheets[i];
        break;
      }
    }
  }
  if (!sheet) {
    sheet = ss.insertSheet(LIXI_ROWANTO_TAB_NAME);
  }
  return sheet;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const sheet = getTargetLixiSheet_();

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Thời gian', 'Họ tên', 'SĐT', 'Giải thưởng']);
      sheet.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#fce8b2');
      sheet.setFrozenRows(1);
    }

    const nowVN = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
    const safePhone = data.phone ? "'" + String(data.phone).trim() : '';

    sheet.appendRow([
      nowVN,
      String(data.name || '').trim(),
      safePhone,
      String(data.prizeLabel || '').trim()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', columns: 4, sheet: sheet.getName() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  try {
    const sheet = getTargetLixiSheet_();
    return ContentService
      .createTextOutput(JSON.stringify({
        status: 'ready',
        columns: 4,
        sheet: sheet.getName()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
