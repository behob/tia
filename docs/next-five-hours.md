# Five-hour engineering plan

Reviewed main at `2a15893`. See the [execution record](tasks.md#studio-reliability) for results. The goal is to protect enquiries and staff work, then verify the studio sales release locally. One engineer, 270 minutes of planned work including tests, 30 minutes of contingency. These are elapsed-time estimates. Model usage quotas may run out earlier.

Start with Node 24, installed dependencies, Chromium and a clean baseline. Check these in the first five minutes. Use isolated data and mocked delivery throughout. Record whether the shop suite used original WebPs or placeholders. No new dependencies, production writes, migrations or live messages are planned.

## 1. Recover missing form leads · 00:00–01:10

[Mail capture](../src/pages/api/mail.ts) saves an accepted reference and Dubai date independently. [Studio enquiries](../src/components/sections/Leads.astro) lists up to 25 unmatched receipts. The existing manual creation paths record WhatsApp or CRM activity. Neither restores a form lead with its original attribution.

- Add a confirmed staff action after inbox review using the existing protected [admin API](../src/pages/admin/api.ts) and [pipeline](../src/lib/shop/pipeline.ts). Insert from the matching accepted receipt only, preserving its reference, date and form source. Leave unknown design IDs empty and optional fields unset. Explain that missing details must be checked in the inbox.
- Use a single conditional insert with conflict handling. Never resend mail or copy message text. Refresh the list after success. Leave the warning visible on failure.
- Pass when an isolated receipt produces one lead and one demand increment on the original day, disappears from the warning and survives a repeated click or late capture without duplication. Test unknown references, existing records and denied requests. Document the procedure in the [shop guide](shop-admin.md). A total D1 outage without a receipt still needs manual inbox review.

## 2. Protect unsaved quotation edits · 01:10–02:00

The [quotation editor](../src/pages/admin/quote.astro) asks staff to reload after a revision conflict. That discards their line items. Printing also uses the saved revision while edits may be pending.

- Track edits including added and removed rows. Warn before leaving with changes, clear the warning after a successful save and label the saved revision used for printing. On conflict, offer to open the latest revision separately while keeping the current inputs available to copy. Keep unsaved data in memory.
- Pass when two tabs editing one enquiry cannot overwrite each other, the losing tab retains its lines, failed saves preserve edits, and successful saves reload without a warning. Verify printed totals still match the saved revision. Skip automatic merging and draft persistence.

## 3. Detect an outdated Worker · 02:00–02:40

The [migration record](runbook.md#studio-sales-migration-record) reports both databases at 0017 and staging returning 404 for the studio admin route. [Release smoke checks](../scripts/check-release.mjs) already detect that 404. A sign-in redirect alone cannot prove the new application is running.

- Extend the read-only smoke suite to CRM, quotations and the split editors. Check one original service and one project from the studio sitemap for a matching canonical and a stable marker of the current enquiry flow. Avoid assertions on editable copy.
- Test saved or synthetic responses locally. Accept expected Access redirects or denial, fail on unexpected public access, missing routes or old public markup, and identify the failing route. Preserve the offline no-target mode. Record live status as unknown until an authorized release checks the deployed commit.

## 4. Rehearse studio data recovery · 02:40–03:30

[Restore verification](../scripts/shop-admin/recovery.mjs) checks SQLite integrity, foreign keys and media files. Those checks can pass on an older internally consistent database. The latest [recovery record](runbook.md#studio-sales-migration-record) used bookmarks and media copies without a SQL export.

- Add an offline check for the 0017 schema and a synthetic SQLite export and reload test using existing migration fixtures. Check an accepted receipt, two quote revisions, a private CRM photo and a studio photo against expected counts and byte hashes. Keep older snapshots identifiable by version. Do not require real customer rows in empty databases.
- Pass when an intact fixture restores, an older schema is identified, and missing revisions or altered photo bytes fail the fixture comparison. Report only aggregate results. This covers the local SQL path. Cloudflare bookmark recovery requires a separate rehearsal.

## 5. Verify and hand off · 03:30–04:30

- Freeze feature work. Run the new focused tests, `npm run verify`, `npm run test:shop`, `npm run audit:release -- --built` and `git diff --check`. Use the documented local release configuration. Record any missing prerequisites or skipped checks. Verify both workflows at 390px and desktop in the isolated browser suite.
- Update [tasks](tasks.md) and the [runbook](runbook.md) with evidence, commit under test and remaining release gates. Keep the staging deployment, authenticated smoke checks and production release separate. Confirm the Worker version independently of the database ledger before calling any environment current.

## Contingency · 04:30–05:00

Use the reserve for setup, failing checks and reruns. If earlier work overruns, defer phase 4 first and preserve the verification window. At five hours, record remaining failures and stop. Never mark an unverified phase complete. Owner approvals for claims, duplicate projects and live delivery remain separate under [open work](tasks.md#open-work).
