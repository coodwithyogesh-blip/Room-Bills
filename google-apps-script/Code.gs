/**
 * Room Bills — Google Sheets initializer and Web App health endpoint.
 * Run setupRoomBillsSheet() once to create the private workbook.
 * Deploy as a Web App only after reviewing access settings.
 */

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({
      ok: true,
      service: "Room Bills",
      message: "Apps Script endpoint is running. Spreadsheet setup and secure data API are separate steps."
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function setupRoomBillsSheet() {
  const ss = SpreadsheetApp.create("Room Bills - Data");
  ss.setSpreadsheetTimeZone("Asia/Kolkata");

  const data = {
    "Rooms": [
      "room_id", "tenant_name", "tenant_phone",
      "tenant_email", "active", "created_at"
    ],
    "Meter_Readings": [
      "reading_id", "room_id", "billing_month",
      "reading_date", "previous_reading",
      "current_reading", "units", "rate_per_unit",
      "created_at", "created_by"
    ],
    "Bills": [
      "bill_id", "room_id", "billing_month",
      "reading_id", "units", "rate_per_unit",
      "amount", "payment_status", "created_at",
      "approved_at", "approved_by"
    ],
    "Payments": [
      "payment_id", "bill_id", "room_id",
      "amount", "status", "approved_at",
      "approved_by", "notes"
    ],
    "Audit_Log": [
      "event_id", "entity_type", "entity_id",
      "action", "old_value_json", "new_value_json",
      "actor", "event_at"
    ]
  };

  Object.keys(data).forEach(function(name) {
    const sheet = ss.insertSheet(name);
    const headers = data[name];

    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers]);

    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold");

    sheet.autoResizeColumns(1, headers.length);
  });

  const defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet) {
    ss.deleteSheet(defaultSheet);
  }

  Logger.log("Spreadsheet URL: " + ss.getUrl());
  return ss.getUrl();
}
