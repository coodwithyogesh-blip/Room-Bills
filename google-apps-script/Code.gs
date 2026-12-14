/**
 * Room Bills — Google Sheets initializer
 * Run setupRoomBillsSheet() once from script.google.com.
 * The spreadsheet is created in the Google account that authorizes this script.
 * This creates an empty template only; it does not connect the website yet.
 */
function setupRoomBillsSheet() {
  const ss = SpreadsheetApp.create('Room Bills - Data');
  ss.setSpreadsheetTimeZone('Asia/Kolkata');

  const definitions = [
    ['Rooms', ['room_id', 'tenant_name', 'tenant_phone', 'tenant_email', 'active', 'created_at']],
    ['Meter_Readings', ['reading_id', 'room_id', 'billing_month', 'reading_date', 'previous_reading', 'current_reading', 'units', 'rate_per_unit', 'created_at', 'created_by']],
    ['Bills', ['bill_id', 'room_id', 'billing_month', 'reading_id', 'units', 'rate_per_unit', 'amount', 'payment_status', 'created_at', 'approved_at', 'approved_by']],
    ['Payments', ['payment_id', 'bill_id', 'room_id', 'amount', 'status', 'approved_at', 'approved_by', 'notes']],
    ['Audit_Log', ['event_id', 'entity_type', 'entity_id', 'action', 'old_value_json', 'new_value_json', 'actor', 'event_at']]
  ];

  definitions.forEach(([name, headers]) => {
    const sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.autoResizeColumns(1, headers.length);
  });

  const first = ss.getSheetByName('Sheet1');
  if (first) ss.deleteSheet(first);

  Logger.log('Room Bills spreadsheet created: ' + ss.getUrl());
  return ss.getUrl();
}
