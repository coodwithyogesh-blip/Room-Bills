# Room Bills — Google Apps Script setup

This Apps Script backend uses a **private Google Sheet** for real room, meter, bill, and payment records. The GitHub repository contains public website source code only. Never store tenant details, PINs, bills, or payment records in this public repository.

## 1. Create the Apps Script project

1. Open https://script.google.com/ and create a new project.
2. Open `google-apps-script/Code.gs` in this repository and copy its complete contents into the Apps Script editor's `Code.gs`.
3. In Apps Script, click **+** → **HTML**, name the file exactly `Index` (not `Index.html`).
4. Copy the complete contents of `google-apps-script/Index.html` into that HTML file and save.

## 2. Create the private data spreadsheet

1. Your existing `Room Bills - Data` spreadsheet was already created and its five tabs were verified. **Do not create a second spreadsheet.**
2. In **Project Settings** → **Script properties**, check whether `SPREADSHEET_ID` is already set to that existing spreadsheet's ID. If it is set, leave it unchanged.
3. If it is missing, copy the ID from the existing spreadsheet URL (the text between `/d/` and `/edit`) and add it as `SPREADSHEET_ID` before running anything. Do not run the initializer while this property is missing, because it would create a new spreadsheet.
4. Keep this spreadsheet private; share it only with the owner account.

The setup function creates these tabs if missing: `Rooms`, `Meter_Readings`, `Bills`, `Payments`, and `Audit_Log`. It does not erase existing rows.

## 3. Set the owner password

1. In Apps Script open **Project Settings** → **Script properties**.
2. Add `OWNER_ID` = `Devendra`.
3. Add `OWNER_PASSWORD_SETUP` = a new, unique password of at least 12 characters.
4. Save, return to the editor, select `initializeOwnerPassword`, and click **Run** once.
5. The setup password is deleted after the salted password hash is stored. Do not put the password in GitHub or the website code.

## 4. Deploy / update the web app

1. Click **Deploy** → **New deployment**.
2. Select type **Web app**.
3. Set **Execute as** = **Me**.
4. Set access to the narrowest option that works for your intended users. The current included page is the owner portal and requires the owner login.
5. Click **Deploy**, authorize if asked, and copy the Web app URL ending in `/exec`.
6. Whenever you change Apps Script code or its HTML file, use **Deploy** → **Manage deployments** → pencil icon → **New version** → **Deploy**.

## Current implementation status

- Owner login, session expiry, room creation, meter reading save, bill creation, pending-only totals, payment approval, and audit logging are in `Code.gs`.
- The included Apps Script `Index.html` is an owner portal.
- The separate root `index.html` is currently a visual prototype and is not yet connected to the Apps Script backend.
- Tenant PIN login / tenant-only bill history and the public website-to-backend connection are not yet implemented. Do not enter real tenant data until those access controls are completed and tested.
- The repository is public; keep all actual records in the private Google Sheet.
