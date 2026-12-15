/**
 * Create/repair the Room Bills spreadsheet and save its ID in Script Properties.
 * Safe to run more than once: existing rows are not cleared.
 */
function setupRoomBillsSheet() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty("SPREADSHEET_ID");
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create("Room Bills - Data");
    id = ss.getId();
    props.setProperty("SPREADSHEET_ID", id);
  }

  const definitions = {
    Rooms: ["room_id", "tenant_name", "tenant_phone", "tenant_pin_hash", "active", "created_at"],
    Meter_Readings: ["reading_id", "room_id", "billing_month", "reading_date", "previous_reading", "current_reading", "units", "rate_per_unit", "created_at", "created_by"],
    Bills: ["bill_id", "room_id", "billing_month", "reading_id", "units", "rate_per_unit", "amount", "payment_status", "created_at", "approved_at", "approved_by"],
    Payments: ["payment_id", "bill_id", "room_id", "amount", "status", "approved_at", "approved_by", "note"],
    Audit_Log: ["audit_id", "entity_type", "entity_id", "action", "old_value", "new_value", "actor", "created_at"]
  };

  Object.keys(definitions).forEach(function(name) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, definitions[name].length).setValues([definitions[name]]);
      sheet.setFrozenRows(1);
    }
  });

  return { ok: true, spreadsheetId: id, spreadsheetUrl: ss.getUrl() };
}

/**
 * Room Bills — Google Sheets backed owner portal.
 * Configure Script Properties before deploying:
 * SPREADSHEET_ID, OWNER_ID, OWNER_PASSWORD_SETUP (one-time password).
 */

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("Room Bills")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function initializeOwnerPassword() {
  const props = PropertiesService.getScriptProperties();
  const temporaryPassword = props.getProperty("OWNER_PASSWORD_SETUP");
  if (!temporaryPassword || temporaryPassword.length < 12) {
    throw new Error("Set OWNER_PASSWORD_SETUP to a new password of at least 12 characters in Project Settings > Script properties.");
  }
  const salt = Utilities.getUuid();
  const digest = hashPassword_(salt + temporaryPassword);
  props.setProperties({
    OWNER_ID: props.getProperty("OWNER_ID") || "Devendra",
    OWNER_PASSWORD_SALT: salt,
    OWNER_PASSWORD_HASH: digest
  });
  props.deleteProperty("OWNER_PASSWORD_SETUP");
  return "Owner password initialized. Temporary setup password deleted.";
}

function loginOwner(ownerId, password) {
  const props = PropertiesService.getScriptProperties();
  const id = String(ownerId || "").trim();
  const attemptKey = "LOGIN_ATTEMPTS";
  const cache = CacheService.getScriptCache();
  const attempts = Number(cache.get(attemptKey) || 0);
  if (attempts >= 8) throw new Error("Too many attempts. Wait 15 minutes and try again.");

  const savedId = props.getProperty("OWNER_ID");
  const salt = props.getProperty("OWNER_PASSWORD_SALT");
  const savedHash = props.getProperty("OWNER_PASSWORD_HASH");
  if (!savedId || !salt || !savedHash) throw new Error("Owner login is not configured yet.");
  const candidate = hashPassword_(salt + String(password || ""));
  if (id !== savedId || candidate !== savedHash) {
    cache.put(attemptKey, String(attempts + 1), 900);
    throw new Error("Login ID or password is incorrect.");
  }
  cache.remove(attemptKey);
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put("SESSION_" + token, id, 21600);
  return { token: token, ownerId: id };
}

function logoutOwner(token) {
  CacheService.getScriptCache().remove("SESSION_" + String(token || ""));
  return true;
}

function getDashboard(token) {
  const owner = requireOwner_(token);
  const ss = getBook_();
  const rooms = readRows_(ss.getSheetByName("Rooms"));
  const bills = readRows_(ss.getSheetByName("Bills"));
  const pending = bills.filter(function(b) {
    return String(b.payment_status).toUpperCase() !== "PAID";
  });
  const total = pending.reduce(function(sum, b) { return sum + Number(b.amount || 0); }, 0);
  pending.sort(function(a, b) {
    return String(b.billing_month).localeCompare(String(a.billing_month));
  });
  return {
    ownerId: owner,
    roomCount: rooms.filter(function(r) { return String(r.active).toLowerCase() !== "false"; }).length,
    pendingCount: pending.length,
    pendingTotal: total,
    pendingBills: pending,
    rooms: rooms
  };
}

function addRoom(token, roomId, tenantName, tenantPhone) {
  const owner = requireOwner_(token);
  const id = clean_(roomId, 40);
  const name = clean_(tenantName, 80);
  const phone = clean_(tenantPhone, 20);
  if (!id || !name) throw new Error("Room ID and tenant name are required.");
  const ss = getBook_();
  const sheet = ss.getSheetByName("Rooms");
  const rows = readRows_(sheet);
  if (rows.some(function(r) { return String(r.room_id).toLowerCase() === id.toLowerCase(); })) {
    throw new Error("This Room ID already exists.");
  }
  const now = new Date();
  sheet.appendRow([id, name, phone, "", true, now]);
  audit_(ss, "Room", id, "CREATE", "", JSON.stringify({room_id:id, tenant_name:name}), owner);
  return { ok: true };
}

function saveReading(token, roomId, billingMonth, readingDate, currentReading, ratePerUnit) {
  const owner = requireOwner_(token);
  const id = clean_(roomId, 40);
  const month = String(billingMonth || "");
  const current = Number(currentReading);
  const rate = Number(ratePerUnit);
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Select a valid billing month.");
  if (!isFinite(current) || current < 0 || !isFinite(rate) || rate <= 0) throw new Error("Enter valid meter reading and per-unit rate.");
  const ss = getBook_();
  const roomRows = readRows_(ss.getSheetByName("Rooms"));
  const room = roomRows.find(function(r) { return String(r.room_id) === id && String(r.active).toLowerCase() !== "false"; });
  if (!room) throw new Error("Room not found or inactive.");
  const readingsSheet = ss.getSheetByName("Meter_Readings");
  const readings = readRows_(readingsSheet);
  if (readings.some(function(r) { return String(r.room_id) === id && String(r.billing_month) === month; })) {
    throw new Error("A reading for this room and month already exists. Use correction workflow rather than creating a duplicate.");
  }
  const previousRows = readings.filter(function(r) { return String(r.room_id) === id; });
  previousRows.sort(function(a,b) { return String(b.billing_month).localeCompare(String(a.billing_month)); });
  const previous = previousRows.length ? Number(previousRows[0].current_reading) : 0;
  if (current < previous) throw new Error("Current reading cannot be less than the previous saved reading (" + previous + ").");
  const units = current - previous;
  const amount = Math.round(units * rate * 100) / 100;
  const now = new Date();
  const readingId = Utilities.getUuid();
  const billId = Utilities.getUuid();
  readingsSheet.appendRow([readingId, id, month, readingDate || now, previous, current, units, rate, now, owner]);
  ss.getSheetByName("Bills").appendRow([billId, id, month, readingId, units, rate, amount, "UNPAID", now, "", ""]);
  audit_(ss, "Reading", readingId, "CREATE", "", JSON.stringify({room_id:id, month:month, previous:previous, current:current, units:units, amount:amount}), owner);
  return { ok:true, previous:previous, units:units, amount:amount, billId:billId };
}

function approvePayment(token, billId) {
  const owner = requireOwner_(token);
  const ss = getBook_();
  const sheet = ss.getSheetByName("Bills");
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) throw new Error("No bills found.");
  const headers = values[0];
  const idCol = headers.indexOf("bill_id");
  const statusCol = headers.indexOf("payment_status");
  const approvedAtCol = headers.indexOf("approved_at");
  const approvedByCol = headers.indexOf("approved_by");
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idCol]) === String(billId)) {
      if (String(values[i][statusCol]).toUpperCase() === "PAID") throw new Error("This bill is already marked Paid.");
      const now = new Date();
      sheet.getRange(i + 1, statusCol + 1).setValue("PAID");
      sheet.getRange(i + 1, approvedAtCol + 1).setValue(now);
      sheet.getRange(i + 1, approvedByCol + 1).setValue(owner);
      ss.getSheetByName("Payments").appendRow([Utilities.getUuid(), billId, values[i][1], values[i][6], "PAID", now, owner, "Owner approved"]);
      audit_(ss, "Bill", billId, "PAYMENT_APPROVED", "UNPAID", "PAID", owner);
      return {ok:true};
    }
  }
  throw new Error("Bill not found.");
}

function requireOwner_(token) {
  const id = CacheService.getScriptCache().get("SESSION_" + String(token || ""));
  if (!id) throw new Error("Session expired. Please log in again.");
  return id;
}

function getBook_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("Set SPREADSHEET_ID in Project Settings > Script properties.");
  return SpreadsheetApp.openById(id);
}

function readRows_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).filter(function(row) { return row.some(function(v) { return v !== ""; }); }).map(function(row) {
    const item = {};
    headers.forEach(function(h, i) {
      const v = row[i];
      item[h] = v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss") : v;
    });
    return item;
  });
}

function audit_(ss, type, id, action, oldValue, newValue, actor) {
  ss.getSheetByName("Audit_Log").appendRow([Utilities.getUuid(), type, id, action, oldValue, newValue, actor, new Date()]);
}

function hashPassword_(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8);
  return bytes.map(function(b) { var n = (b + 256) % 256; return ("0" + n.toString(16)).slice(-2); }).join("");
}

function clean_(value, max) {
  return String(value || "").trim().replace(/[<>]/g, "").slice(0, max);
}
