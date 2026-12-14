# Room Bills

Mobile-friendly electricity meter and room billing website prototype.

## Current status

This repository is public. It currently contains a **UI prototype only**:
- Owner dashboard with pending-bill summary and unpaid-bill table (sample data only).
- Meter-reading form with units and bill calculation preview.
- Tenant-view placeholder for future secure sign-in.
- Responsive layout for phones and desktops.

The preview button does not save readings or create official bills. The sample amounts are illustrative only.

## Important security boundary

Do not commit real tenant names, phone numbers, room PINs, meter readings, payment records, or bills to this public repository. Do not put GitHub tokens, API keys, or passwords in browser JavaScript.

Before real billing is enabled, add a secured server-side API with owner authentication and tenant-scoped access. Store secrets only as server-side environment secrets. Tenant access must verify a private credential (not just a name or room number). Only the owner may approve payments. Every month must retain its reading/bill history, and pending totals must include unpaid bills only.

## Planned production features

- Owner-managed rooms and tenant accounts.
- Automatic previous reading from the prior saved month.
- Units = current reading - previous reading.
- Bill = units × configured per-unit rate.
- Current month plus previous three months of tenant history.
- Owner approval for payment status; approval timestamp and audit history.
- Pending totals exclude paid bills.
- WhatsApp share link with a prefilled bill summary (user confirms sending).
- PDF bill export.

## Next implementation requirement

Choose a secure backend/data store before entering real household billing data. A public GitHub repository can host the frontend source, but it must not host private billing records.