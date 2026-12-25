/**
 * Google Apps Script ĐỘC LẬP — Ghi dữ liệu ROWANTO Lì Xì vào tab "Thangnq-lc01"
 * Spreadsheet: https://docs.google.com/spreadsheets/d/18jrRLYGmE1sjCf634iYyrXo8EUnX0H4eNHaIqzUd6hg/edit?gid=2022909255#gid=2022909255
 *
 * KHUYÊN DÙNG (tránh đụng code với tệp "Manhnt" trong Sheet chung):
 * 1. Mở https://script.google.com -> bấm "Dự án mới" (New project)
 * 2. Xóa code mẫu, dán toàn bộ file này vào và nhấn Lưu (Ctrl + S)
 * 3. Nhấn "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" (New deployment)
 *    - Loại: "Ứng dụng web" (Web app)
 *    - Thực thi dưới tư cách (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *    - Nhấn "Triển khai" -> Cấp quyền -> Copy link /exec gửi lại để gắn vào app.js
 */

const LIXI_ROWANTO_SS_ID = '18jrRLYGmE1sjCf634iYyrXo8EUnX0H4eNHaIqzUd6hg';
const LIXI_ROWANTO_TAB_NAME = 'Thangnq-lc01';
const LIXI_ROWANTO_TAB_GID = 2022909255;

function getTargetLixiSheet_() {
  const ss = SpreadsheetApp.openById(LIXI_ROWANTO_SS_ID);

  // 1. Ưu tiên tìm đúng tên tab "Thangnq-lc01"
  let sheet = ss.getSheetByName(LIXI_ROWANTO_TAB_NAME);

  // 2. Dự phòng tìm theo GID nếu tab bị đổi tên nhẹ
  if (!sheet) {
    const allSheets = ss.getSheets();
    for (let i = 0; i < allSheets.length; i++) {
      if (allSheets[i].getSheetId() === LIXI_ROWANTO_TAB_GID) {
        sheet = allSheets[i];
        break;
      }
    }
  }

  // 3. Nếu vẫn chưa có thì tự tạo mới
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

    // Tự động tạo dòng tiêu đề nếu tab đang trống
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Thời gian',
        'Họ và tên',
        'Số điện thoại',
        'Giải thưởng ghi nhận',
        'Giá trị (VNĐ)',
        'Chốt ở lần',
        'Số bao',
        'Lần 1 đã bốc'
      ]);
      sheet.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#fce8b2');
      sheet.setFrozenRows(1);
    }

    const nowVN = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
    const safePhone = data.phone ? "'" + String(data.phone).trim() : '';

    sheet.appendRow([
      nowVN,
      String(data.name || '').trim(),
      safePhone,
      String(data.prizeLabel || '').trim(),
      Number(data.prizeValue || 0),
      data.drawOrder ? 'Lần ' + data.drawOrder : '',
      data.envelopeId ? 'Bao #' + String(data.envelopeId).padStart(2, '0') : '',
      String(data.firstDrawLabel || '').trim()
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', sheet: sheet.getName() }))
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
        service: 'ROWANTO Lì Xì Google Sheet Webhook',
        sheet: sheet.getName()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
