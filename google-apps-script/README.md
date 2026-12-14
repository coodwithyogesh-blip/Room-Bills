# Room Bills — Google Sheets setup

This folder contains an initializer for an empty Google Sheets workbook.

## Create the spreadsheet

1. Sign in to the Google account where you want the Room Bills data to live.
2. Open https://script.google.com/
3. Create a new Apps Script project.
4. Replace the editor contents with the code from [Code.gs](./Code.gs).
5. Save, select `setupRoomBillsSheet`, and click **Run**.
6. Review the requested Google permissions and authorize the script.
7. Open **Execution log** to get the newly created spreadsheet URL.

The script creates these tabs: Rooms, Meter_Readings, Bills, Payments, and Audit_Log.

## Important status

- This creates an empty spreadsheet template only. It does **not** connect the website yet.
- Do not paste passwords, API keys, tenant details, or real meter records into this public repository.
- The repository is public. Keep the spreadsheet private and share it only with trusted people.
- A secure server-side integration is still required before the public website can read or write billing records.
- The owner password previously shared in chat should be changed before production use; never store it in this repository or in browser JavaScript.
