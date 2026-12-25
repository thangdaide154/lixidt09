/**
 * Google Apps Script — Nhận dữ liệu khách bốc thăm lì xì ROWANTO và lưu vào Google Sheet
 *
 * HƯỚNG DẪN CÀI ĐẶT (3 bước):
 * 1. Mở Google Sheet của bạn -> menu "Tiện ích mở rộng" (Extensions) -> "Apps Script"
 * 2. Xóa code mẫu, dán toàn bộ file này vào và nhấn Lưu (Ctrl + S)
 * 3. Nhấn "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" (New deployment)
 *    - Chọn loại: "Ứng dụng web" (Web app)
 *    - Thực thi dưới tư cách (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *    - Nhấn "Triển khai" -> cấp quyền -> copy đường dẫn Web App (https://script.google.com/macros/s/.../exec)
 *    - Dán đường dẫn đó vào biến GOOGLE_SHEET_WEBAPP_URL trong file app.js
 */

const SHEET_NAME = 'LichSuLiXi';

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    // Tự động tạo dòng tiêu đề nếu sheet đang trống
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
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ready', service: 'ROWANTO Lì Xì Google Sheet Webhook' }))
    .setMimeType(ContentService.MimeType.JSON);
}
