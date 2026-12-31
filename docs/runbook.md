# Runbook: environments, deploys and rollback

## Phase 82 release checks

Use the Phase 77 sequence with shop cache 29 and no migration. Check [cross-tab and pricing fixtures](../scripts/shop-admin/reconciliation.mjs), [filter positions](../scripts/shop-admin/filter-layout.mjs) and [sector interactions](../scripts/sector-motion.mjs). The local suite checks the six layout profiles. For a full comparison pass five runs to checkFilterLayout against the isolated fixture worker. The performance report includes resultsTop samples. Keep price injections and delayed responses local. Verify the hosted history dialog uses bounded reads and real comparison totals agree. Keep release probes first-party and read-only.

## Phase 77 release checks

Use the Phase 72 sequence with shop cache 28 and no migration. Include the pinned Bootstrap prerelease, GSAP and Swiper. Run `npm run build:vendor` before verification and confirm reproducible output. Check the imports section of each outcome file for width, elapsed time, last completed step, failure class and aggregate same-origin response statuses. Keep initial results separate. Include the article and Bathroom category in accessibility checks, with and without JavaScript. The local shop suite intentionally injects an import failure before verifying recovery at the next width.

## Phase 72 release checks

Run `npm run audit:shop-cost` on Node 24 before hosted checks. Compare the [local measurements](phase-72.md). Check aggregate D1 usage from midnight UTC across both databases. Allow for normal visitor traffic and both test windows before starting. Recheck before production. Preserve the first attempt. Avoid repeated full probes during exhaustion.

Use the Phase 67 sequence, cache 27, no migration. Require lookup320, lookup390 and lookup1440 in addition to draft and resume results. Verify staging first and compare both live revision markers against the candidate. Record 5xx, fallback, sample coverage and reporting gaps separately.

## Phase 67 release checks

Follow the Phase 62 checks with shop cache 26 and no migration. Require drafts320, drafts390 and drafts1440 independently of resume. The local shop suite checks skip navigation, headings, landmarks and contrast. Review Worker shop-read categories including daily-read-limit and daily-write-limit against account-wide D1 usage. Pause repeated catalogue probes during confirmed exhaustion. Check availability again after recovery. Record first attempts separately and report only complete [Dubai periods](phase-47.md).

## Phase 62 release checks

Use the Phase 57 sequence. Check each width separately for enquiries, link repair, shared board import and Contact reload in the outcome JSON. [Selection journeys](../scripts/shop-admin/selection-release.mjs) use synthetic browser state and inspect generated links without contacting WhatsApp. Capacity and draft replacement fixtures run only locally. Do not submit a form on either hosted environment. Confirm the [pending studio history](editorial-review.md) remains unchanged.

## Phase 57 release checks

Use the Phase 52 deployment sequence without migrations. Run `node scripts/shop-admin/availability.mjs <sha> staging` and repeat with `production`. Six rounds of ten GETs distinguish invalid responses and fallback pages from server errors. Preserve first-attempt outcome JSON separately from diagnostics. Check Worker logs for `shop-read` by release, operation, category and outcome. Compare against HTTP 5xx and D1 query errors, region, rows read and batch duration over matching UTC windows. Do not export visitor URLs or raw exceptions.

Updated 20 December 2026. Read [shop administration](shop-admin.md) before any database or media change.

## Environments

|               | Production                               | Staging                                                     |
| ------------- | ---------------------------------------- | ----------------------------------------------------------- |
| Worker        | `tia` (`wrangler.json`)                  | `tia-staging` (`wrangler.staging.json`)                     |
| URL           | https://tiadecors.com                    | https://tia-staging.b2bijith.workers.dev                    |
| D1            | `tia-shop` (`SHOP_DB`)                   | `tia-shop-staging` (`SHOP_DB`)                              |
| R2            | `tia-shop-media` (`SHOP_MEDIA`, private) | `tia-shop-media-staging` (`SHOP_MEDIA`, private)            |
| KV            | `SESSION` (bound, unused)                | separate `SESSION` namespace (unused)                       |
| Secrets       | Contact, Turnstile, Access bindings       | none — forms return 503 and `/admin/` returns 403 by design |
| `workers.dev` | disabled (`workers_dev: false`)          | enabled                                                     |

The Astro adapter drops named-environment overrides from the generated Worker config, so staging uses the
standalone committed file `wrangler.staging.json`. Do **not** deploy staging with `wrangler deploy --env staging`:
the generated config would bind the production D1, R2 and KV. Always use `-c wrangler.staging.json`.

## Deploys

- **Production:** Cloudflare Workers Builds on `main` runs `npm run build:release`, then `npx wrangler deploy`.
  Non-production branches run the version command `npx wrangler versions upload` (fixed 20 December 2026;
  it previously ran `npx wrangler deploy`). Version previews are disabled. Use the separate staging Worker for smoke checks.
- **Staging:** `npm run deploy:staging` (Astro build, then `wrangler deploy -c wrangler.staging.json`).
- **Migrations:** production `npx wrangler d1 migrations apply SHOP_DB --remote`;
  staging `npx wrangler d1 migrations apply SHOP_DB -c wrangler.staging.json --remote`.
  Back up D1 and R2 before production migrations (see [shop administration](shop-admin.md)).

GitHub Actions (`verify.yml`) verifies every push/pull request but does not gate Workers Builds.
The `Protect main` ruleset (below) gates merges and blocks force-pushes/deletions; repository admins bypass it,
so an admin direct push to `main` still deploys. Treat admin pushes to `main` as production releases.

## Rollback

Worker code rollback does not revert D1 or R2. Pause editing, export current data, and reconcile newer edits first.

```bash
# List versions and deployments (add -c wrangler.staging.json for staging)
npx wrangler versions list
npx wrangler deployments list

# Promote an uploaded version, or roll back to a previous one
npx wrangler versions deploy <version-id>@100

# Upload only. Version-specific public URLs are disabled.
npx wrangler versions upload
```

Rehearsed on staging 20 December 2026: uploaded `5b37f2d5`, promoted it at 100%, then redeployed `3f945107`
at 100% (rollback). Staging returned 200 throughout. The same commands apply to production with the default config.

To suspend shop/blog editing without touching data, revoke the Cloudflare Access allow policy for `/admin/*`.

## Access and MFA (current state, 20 December 2026)

- One Access application, `TIA Shop Admin`, covering `tiadecors.com/admin` and children; policy `TIA Shop Admin editor`
  allows `tiadecors@gmail.com`.
- The only identity provider is Cloudflare One-time PIN (email). No external IdP is configured.
- The policy's MFA override is Off; editor authentication is therefore email-OTP only.
- **Decision pending:** enabling MFA requires the editor to enrol a second factor at next sign-in.
  Do not toggle it without an enrolment plan for that identity.

## Zone settings (current state)

- Minimum TLS version 1.2 (raised from 1.0 on 20 December 2026; TLS 1.0/1.1 probes confirmed rejected).
- Production `workers.dev` URL disabled in the dashboard and in `wrangler.json` (`workers_dev: false`, effective on the next production deploy); version preview URLs are disabled.
- HSTS is still `max-age=86400` and the CSP is minimal — tracked in [tasks](tasks.md) Phase 5.

## Release and recovery checks

After the normal Worker build, run `npm run test:studio` for the [Phase 31 rehearsal](phase-31.md). It checks the dashboard against the restored synthetic export for both Dubai periods. Keep the automated result separate from observed staff acceptance. The test creates no remote resources and requires no production backup.

Local reliability verification on 20 December 2026 used the working tree based on `2a15893`. The [execution record](tasks.md#studio-reliability) covers the local checks. That batch required 0017. The later [form reservation change](#retry-reconciliation) requires 0018. Before releasing, verify the candidate commit on staging, run the targeted smoke suite and check both staff workflows with authorized test data. Confirm the production Worker version separately after release and repeat the signed-out checks. The database ledger alone does not confirm either deployment.

Run npm run verify, npm run test:shop with the complete design fixtures, then npm run audit:release -- --built. Use npm run smoke:release -- staging after deploying with the isolated config. After the owner pushes, verify the actual production version, then run npm run smoke:release -- production. CI verification and the Workers build are independent. Wait for both, including when an administrator can bypass branch checks.

Before schema changes, pause editorial writes and run npm run backup:studio with an authenticated Wrangler account. Optionally point SHOP_DESIGN_DIR at the verified original WebPs to avoid downloading matching bytes. A timestamped private .wrangler/backups folder contains D1 SQL, WebPs and a hash manifest. Protect this directory, keep an encrypted copy outside the working tree and exclude it from Git. Repeat before each migration and schedule daily on a protected authenticated host. Backups are separate reads, so repeat if media changed during export.

Run npm run restore:check -- SNAPSHOT_NAME with the folder name to verify SQL in fresh in-memory SQLite, foreign keys, media hashes, image decoding and the design manifest. For disaster recovery import verified SQL into empty isolated storage first and copy verified objects at their original keys to a private recovery bucket. Run release checks and verify editor access before any cutover. Do not restore over production. The 20 December rehearsal verified 1,404 products, 15 articles and 2,823 WebPs locally.

### Staging evidence on 20 December 2026

Candidate staging Worker 355aec70-ee59-400d-8d94-089d4d454cd8 replaced the verified 76e4b39e-370e-4c05-acea-665d14a5d5eb build. The staging bucket now has 2,790 verified public design files. Both environments have migrations 0001–0008, 1,404 products and 15 articles at release preparation. Both passed public rendering, validators, media and signed-out protection smoke checks. The staging board and consultation controls passed at 390 and 1440 pixels. No customer mail was sent. Production subsequently moved to 57f9794 (Worker fe1ede24-f866-4ab4-9d8b-20942a445397). Keep additive migrations on rollback.

## Shop sales release

Migration 0009_shop_actions.sql was applied to staging and then production on 20 December 2026. Both databases showed the new table, ledger entry, 1,404 products and 15 posts. Both existing Workers passed smoke checks. Recovery used Cloudflare Time Travel bookmarks and a local media copy verified against the two R2 inventories. No database export was downloaded.

For release verification check the active Worker version, public rendering, protected routes, mobile filters, image preview, quote drawer and WhatsApp drafts. Check Sales activity in an authenticated production session. Staging denies admin access by design. Avoid sending messages during verification. If rolling back the Worker, retain shop_actions and its data. Earlier builds ignore it.

### Pipeline release preparation

Migration 0010_sales_pipeline.sql was applied through the Cloudflare D1 API on 20 December 2026, first to staging and then production. Each database recorded the migration alongside the schema changes. Both retained 1,404 products, 15 posts and zero enquiries. Staging passed the public and signed-out checks. Wrangler was signed out, so recovery followed the 0009 procedure. Time Travel bookmarks are stored in the ignored sales-0010 backup folder. The verified sales-0009 media copy matched the staging inventory of 2,790 objects and production inventory of 2,823 objects by key and ETag. No SQL export or remote restore was performed.

Migration 0010 extends the sales pipeline. It adds source, quotation, value and closed-reason columns, an index, a manual activity trigger and a form-only demand trigger. Before deployment use the backup and restore verification steps above and check the pending migration list for each database. Apply 0010 to staging first with the isolated staging config. Verify existing form counts, the new columns, public pages and signed-out protection. Staging denies dashboard access by design. Confirm authenticated workflows in the isolated integration tests.

Apply 0010 before publishing the new production Worker. After deployment check the release version, public smoke tests, comparison links, WhatsApp preview and [private pipeline](shop-admin.md#managing-the-sales-pipeline). Keep the columns and triggers during Worker rollback. Older dashboards cannot distinguish manually entered leads from forms, so use the source field when reconciling reports.

## Owner decisions

Keep the current Access policy until the editor enrols a second factor and tests recovery in another session. Keep recovery codes offline and verify the recovery contact. Review CSP reports against forms, Access, analytics, fonts and video before enforcement. Confirm all subdomains support HTTPS before changing HSTS scope. Continue dependency reviews with npm audit and test upgrades on staging. The [SVGO override](tasks.md#astro-752) cleared the December CSS selector findings in the local npm audit. Recheck the dependency tree on Astro upgrades.

Enquiry details are for studio follow-up only. Preserve historical contacts and suppression records. Retire obsolete provider credentials separately after rollout and rollback review.

## CRM production release

On 20 December 2026 production D1 was exported to the ignored local .astro/crm-release folder and restored in memory for a migration rehearsal. Migration 0011 preserved 1,404 products, 15 posts, zero enquiries and 332 demand rows. The production foreign-key check returned no violations. Staging was unchanged.

Worker d1052105-43f5-4d67-a534-51a86494df40 replaced 51655dec-b5bb-4b90-b2ca-8bdf904838ea at 100% traffic. Production smoke checks passed, the privacy update was visible and both CRM endpoints redirected signed-out requests to Access. Authenticated edits were tested locally only. Keep the migration during a Worker rollback. The prior dashboard cannot distinguish CRM records reliably.

## Studio pages release

Back up D1 and apply 0012_studio_pages.sql before deploying the editor. No content import is required. Test /admin/studio/ under Access, a service and portfolio item, their listings, search and /studio-sitemap.xml. Use isolated storage for publishing tests. A Worker rollback leaves overrides and images in D1, but older Workers will show the bundled pages. Retain the tables and restore the new Worker to resume editing.

On 20 December 2026, [workflow 81](https://github.com/behob/tia/actions/runs/50619298133) passed for 607fe21. Production D1 was backed up and migration 0012 rehearsed before application. The foreign-key check passed, with 1,404 products, 15 blog posts and zero enquiries preserved. Worker 0f78dd32-4b13-477c-9e3a-54ffd570a5cf replaced 3b2c8d32-eb08-4ab8-b469-e66cec3fc78d at 100% traffic. Staging was unchanged.

All 34 public pages, 47 image URLs, the studio sitemap, robots reference, canonical links, structured data and signed-out protection passed. The signed-in dashboard listed all 34 pages. Every editor form loaded with valid fields, the matching metadata preview and live link. Page filtering and unsaved preview updates worked. All 34 publish and reload checks used isolated local storage. No test content was published in production.

## Studio gallery rollout

Migration [0013_studio_gallery.sql](../migrations/0013_studio_gallery.sql) is additive. It is required before the split editor release. No remote migration is included in branch verification. Existing overrides and fixed studio images need no import.

1. Check both migration ledgers. The last recorded staging state was 0010 and production was 0012. Use the isolated staging config. Protect backups containing private CRM records and images. Follow the backup and restore checks above.
2. Rehearse pending migrations on staging in order. Confirm gallery storage, preserved overrides and image counts, and a clean foreign-key check. Check signed-out protection. Staging has no dashboard credentials, so exercise publishing with isolated local Access keys.
3. Apply 0013 on production before releasing the new Worker on main. Confirm its ledger entry, schema and preserved data. Verify the Worker version and GitHub checks, both dashboard routes, redirects from old editor links, all 34 URLs and the studio sitemap. Check that uploaded thumbnails and full images actually decode. Leave authenticated production content unchanged during smoke tests.
4. For rollback, retain the new table and pause studio editing. The 0012 editor lacks gallery controls and could discard the new fields when publishing. Restore the updated Worker before resuming edits.

### Gallery migration record

On 20 December 2026 staging applied 0011, 0012 and 0013 in order. Production applied 0013. Both ledgers, gallery tables and indexes were verified. Foreign-key checks were clean. Both databases retained 1,404 products, 15 posts and zero enquiries. Production retained 332 demand rows and four activity records. There were no existing page overrides, studio photos or CRM records.

Recovery used Cloudflare Time Travel bookmarks in the ignored `.wrangler/backups/studio-0013/` directory. The verified local media copy matched all 2,790 staging and 2,823 production R2 objects. No D1 export was downloaded. Staging Worker 355aec70 predates the studio routes. Its existing smoke checks passed, while the current suite reported 404 for `/admin/studio/` on that Worker.

## Studio sales rollout

Run `npm run test:restore` for a disposable local D1 rehearsal with synthetic data. CI runs this separately. It exports empty and populated databases and reloads the SQL into SQLite. It checks receipts, revisions, photo hashes and deliberately damaged fixture copies. `npm run restore:check -- SNAPSHOT_NAME` also requires a migration ledger at 0017 or later and the studio schema. Treat older or unversioned backups as historical and use their matching code for recovery. Compare real counts against a separately recorded inventory before cutover. Neither check rehearses Cloudflare Time Travel.

Use `npm run smoke:release` without a target for offline configuration isolation. With a staging or production target the read-only suite also checks signed-out CRM, quotation, media and editor routes, the studio sitemap and two original detail pages. The detail checks require production canonicals and Contact links carrying the originating studio path. A successful Access redirect alone cannot verify the Worker. Compare the deployed version and build commit separately. The write-only studio API is exercised only in isolated local tests.

The branch requires [0014](../migrations/0014_studio_entries.sql), [0015](../migrations/0015_studio_library.sql), [0016](../migrations/0016_project_guide.sql) and [0017](../migrations/0017_quotations.sql) in sequence after 0013. The migration record below covers both remote databases.

1. Confirm the target D1 identity and ledger, capture recovery points and verify backups per the [shop guide](shop-admin.md). Record counts for studio pages, images, enquiries and conversion totals by event. Keep private exports out of Git.
2. Apply to staging first. Check migration history, foreign keys and preserved counts, especially the rebuilt conversion table. Confirm the new views, triggers and tables. Run the staged Worker with its original Access protections. Never deploy the test public key.
3. Test draft isolation, reused photo protection, category and search discovery, enquiry attribution and a sample quote revision in staging. Use mocked delivery. Keep the previous Worker version and avoid concurrent editor writes during cutover.
4. After release approval repeat the migration checks on production before deploying the branch. Verify the deployed commit, existing and new public URLs, sitemap and unauthenticated admin denial. Do not send an enquiry during smoke checks.
5. If rollout fails, pause edits and preserve post-cutover data. The older Worker lacks state and library checks. Do not roll back to it with new draft or shared media rows in place. Rehearse recovery on a separate database, reconcile newer enquiries and revisions and verify private media access before switching traffic.

### Studio sales migration record

On 20 December 2026, staging and then production applied 0014 through 0017 via the Cloudflare D1 API. Both ledgers, tables, views, indexes and triggers were checked. Both quick checks returned OK and foreign-key checks found no violations. Both databases retained 1,404 products, 15 posts and zero enquiries, overrides or studio photos. Production retained all 83 category conversions and staging had no conversion rows.

Recovery uses Cloudflare Time Travel bookmarks in the ignored `.wrangler/backups/studio-0017/` directory. No SQL export was downloaded. The verified backup matched all 2,790 staging and 2,823 production R2 objects. The staging Worker still predates studio routes. Its matching smoke suite passed and the newer suite returned 404 on `/admin/studio/`. Authenticated edits and quotation creation were tested locally only.

## Contact email cutover

Production uses Cloudflare Email Sending on `notify.tiadecors.com` since PR #8. Keep `CONTACT_SENDER_EMAIL=enquiries@notify.tiadecors.com` and `CONTACT_EMAIL=info@tiadecors.com`. Verify the live `CONTACT_MAIL` binding restricts delivery to that recipient. Preserve the matching Turnstile site key and secret. Keep staging free of email sending bindings and form secrets. Verify the live bindings before testing for a 503 response.

The website no longer uses Resend or accepts newsletter signups. No marketing credentials are required. Preserve historical records. Use mocks for automated tests. With explicit authorization, verify a controlled enquiry in the inbox and dashboard, including the reply address and reference. Monitor 502 and 503 responses and missing leads.

### Production contact verification

On 21 December 2026 (Dubai), one authorized test enquiry passed Turnstile on the live `/contact/` form at commit `6120c36` (Worker `565e3e25`). The form showed success. Cloudflare Email Sending delivered the message through Email Routing to the studio Gmail inbox. The received `Reply-To` header matched the address entered on the form.

The email reference matched one accepted receipt and one enquiry in production D1. The same reference appeared under **All enquiries** in the admin dashboard with source **Form** and status **new**. Only that test enquiry was marked **closed**. The dashboard confirmed the saved status.

Staging had no mail binding or form secrets and returned HTTP 503. Provider rejection and timeout checks used mocks. No production configuration changes were needed.

### Retry reconciliation

**Staging verified on 21 December 2026 Dubai time.** Commit `c0b4b5106dbac4700e070adfc1ca55586b019302` replaced staging Worker `f554bf3d-e0f4-4fa4-9e21-5af6600cadc6` with `48c59c60-0411-4a53-add2-51d3bf37bbab` at 100%. The pre-migration staging D1 export restored in memory. All 2,790 original media files passed SHA-256 and image checks and matched staging keys and ETags. The ignored backup directory is `.wrangler/backups/staging-0018-c0b4b51/`.

Staging applied [0018](../migrations/0018_form_reservations.sql) with no pending migrations. The trigger was present, 1,404 products remained and lead, receipt and reservation counts were zero. Staging and production smoke checks passed. The staging mail endpoint returned 503. No production migration or deployment took place.

**Production migration, 21 December 2026 Dubai time.** The private snapshot `2026-12-21T03-00-40.678Z` contains the pre-0018 SQL export and 2,823 WebPs. After an inventory timeout, verified original files completed the backup. Every key and ETag matched production R2. The restore check verified the media, 1,404 products and 15 posts. Migration 0018 applied to `tia-shop` with no migrations pending. Existing lead and receipt counts were unchanged, the reservation table was empty and the receipt trigger was present. The pre-release Worker was `3a38a62a-9fd7-41c7-b870-28b6e423f6be` at commit `6bf3e74`. The release uses the main branch production build. Verify the ledger, table and trigger in each environment. Keep staging mail disabled. Run `npm run test:forms` with local D1 and mocked providers. Leave the additive migration in place on rollback. Older Workers ignore reservations, so monitor for duplicates while versions overlap.

The browser keeps one reference until input changes or submission succeeds. Pending edits remain in the form. After validation and Turnstile the Worker reserves that reference in D1. With storage available only the winner attempts delivery. Existing receipts, form leads, in-flight requests and unconfirmed attempts return 409 without another send, lead or conversion. The response distinguishes prior acceptance from processing and uncertain delivery. A matching reference does not prove matching contents.

Missing configuration returns 503 before reservation. A send exception, missing message ID or 15-second timeout returns 502 and retains the guard. A stale pending row is treated as uncertain after 15 seconds, even if the status update failed. There is no automatic expiry or replay. A message ID confirms provider acceptance only. A saved receipt replaces the reservation atomically. A dashboard failure after acceptance still returns success.

Compare the reference against the inbox and failure logs before acting. Use dashboard recovery only for inbox-matched receipts missing a lead. If the receipt is missing, reconcile manually. An uncertain row alone is never evidence of delivery. Do not clear it to retry. If non-delivery is confirmed, arrange a fresh submission with a new reference. No email body or contact details are stored in the reservation.

If D1 cannot reserve or establish a prior attempt, the Worker logs the reference and keeps mail available. During an outage, before migration or with different references, duplicates remain possible. Monitor reservation failures and reconcile inbox copies before follow-up.

## Phase 15 release

Released directly via Wrangler on 21 December 2026. The private local 17:58 UTC snapshot passed two restore checks covering 1,404 products, 15 posts and 2,823 WebPs. Migration 0019 passed an in-memory integrity rehearsal before staging and production. Both remote ledgers now contain 19 entries and the search_budget table.

| Environment | Active Worker at release (100%) | Previous Worker |
| --- | --- | --- |
| Staging | fd6d7445-3fb9-4d18-ace8-0d20f6e3555e | 48c59c60-0411-4a53-add2-51d3bf37bbab |
| Production | 814344df-557f-49c0-bff7-0d570672cb7e | 7280d060-113c-4c5e-97cb-d794566ef3d8 |

Staging initially returned mixed v9 and v12 catalogue tags. Full smoke passed on retry and a fresh URL returned v12 with three consecutive 304 responses. Production smoke passed and one live design search returned 24 hits with December usage at 3. Editor MFA and authenticated live UI review remain outstanding.

### Pre-release baseline and checklist

On 21 December 2026, Cloudflare reported a successful production build of `7487695` at 17:07 UTC and a deployment at 17:08 UTC. Public smoke passed with 1,404 products, revalidation, media and private-route checks. Authenticated dashboard behaviour was tested locally only. Staging and production both reported 18 migrations through 0018.

The live homepage returned CSP restrictions on base URI, objects, framing and form submissions, HSTS for one year including subdomains, and nosniff. No report-only policy appeared on that response. Review script and connection sources with Turnstile and analytics in staging before expanding enforcement. The checked-in static HSTS setting differs from the live response. Preserve edge settings.

1. Complete editor MFA enrolment and a second-session recovery test with the editor before requiring MFA. See [Access MFA](#access-mfa-current-state-20-december-2026).
2. Pause editorial writes and verify a fresh private backup using the recovery steps above. The newest local December 19 snapshot was schema 0005 and cannot validate today's studio. Synthetic restore tests cover 0017 through 0019.
3. Apply `0019_search_budget.sql` to staging first. Verify receipt pagination, unresolved delivery alerts, and token search fallback. After backup verification, apply to production before publishing the new Worker. Use a fresh release build. Leave the additive table in place on code rollback.
4. Check search_budget.used against the previous monthly KV count after the first uncached request. The starting number is approximate. Avoid overlapping old and new writers. A provider failure consumes its reservation. Missing accounting or invalid configuration disables uncached AI calls. A cap of zero disables new calls. Cache hits remain available.
5. Run production smoke and check the protected dashboard. One unconfirmed send triggers review and three trigger urgent review. Inspect Worker errors if the dashboard reports unavailable delivery checks.

## Phase 21 rollout

Migration [`0020_outcomes_and_sales_desk.sql`](../migrations/0020_outcomes_and_sales_desk.sql) is idempotent (`IF NOT EXISTS`) and safe on databases that already created `entry_counts`, `accepted_quotes`, `lead_plan` or `lead_history` lazily at runtime. Both remote ledgers were reconciled in Phase 24.

1. Back up production D1 and verify the snapshot before applying `0020`.
2. Apply `0020_outcomes_and_sales_desk.sql` to staging first (`wrangler d1 migrations apply SHOP_DB -c wrangler.staging.json --remote`), verify ledger entry `0020` and clean foreign-key check.
3. Apply `0020` to production (`wrangler d1 migrations apply SHOP_DB --remote`) before publishing the Phase 21 Worker. Keep the additive tables and triggers during any Worker rollback.
4. Run `npm run restore:check -- <SNAPSHOT_NAME>` on a fresh `0020` export to confirm table, index and trigger verification.

## Phase 52 release checks

Run `npm run test:shop` for browser-to-email and D1 checks. For private backups use `npm run backup:studio -- --staging` on staging and `npm run backup:studio` on production. Both support `SHOP_DESIGN_DIR` for verified local design copies. Follow the migration order below.

For staging, set `WORKERS_CI_COMMIT_SHA` to the clean candidate commit for the build. Run `npm run deploy:staging`, then `npm run audit:outcomes -- <sha> --staging`. Production uses `npm run smoke:release -- production` and `npm run audit:outcomes -- <sha>` after promotion. Both audits expect production canonical URLs. Check all three enquiry viewports passed. Keep reports private. See [reporting periods](phase-47.md) for the separate staff review.

## Phase 49 rollout

Apply [0021_requested_lines.sql](../migrations/0021_requested_lines.sql) before publishing the new Worker. Both enquiry capture and CRM reads require the column.

1. Back up each environment privately and verify the 0020 snapshot with `npm run restore:check -- <SNAPSHOT_NAME>`. Check the migration ledger and confirm only 0021 is pending.
2. Apply staging with `npx wrangler d1 migrations apply SHOP_DB -c wrangler.staging.json --remote`. Verify 0021 in the ledger, nullable `enquiries.requested_lines` via `PRAGMA table_info(enquiries)` and no rows from `PRAGMA foreign_key_check`. Restore-check a fresh export and confirm older enquiries remain readable.
3. Repeat backup and checks for production with `npx wrangler d1 migrations apply SHOP_DB --remote` before publishing there. Keep the additive column during Worker rollback. Older Workers leave it null.

## Phase 24 release checks

Private D1 exports were restored before and after 0020 on 24 December 2026. Staging had zero objects and production had seven matching definitions. Both final ledgers had no pending migrations. Use `node scripts/shop-admin/check-0020.mjs /private/path/export.sql applied` for a trusted D1-only SQL export. For a 0019 export use `pending` to rehearse in memory. The check compares all seven definitions and exercises synthetic lead planning, stage history and quotation history in memory. Keep exports out of Git. The separate full media recovery drill still uses `restore:check`.

1. Push a candidate branch and wait for the Verify website push workflow. Use `node scripts/release-revision.mjs <full-sha>` to check the successful run and fast-forward eligibility. GitHub main requires the verify check.
2. Only for an authorized release, run the same command with `--promote` from a clean checkout of that exact SHA. This pushes to main and starts production deployment.
3. After the main workflow and Workers Build finish, run the command with `--live`. It compares main, its successful workflow and the public revision marker generated using [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) `WORKERS_CI_COMMIT_SHA`. Missing values yield `local` and fail confirmation. Older deployments lack this marker. Continue the normal production smoke checks.

## Phase 22 hardening notes

- `wrangler.staging.json` no longer binds `DESIGN_SEARCH` and sets `AI_SEARCH_MONTHLY_CAP` to `"0"`, so staging `/api/design-search` returns `503` without consuming production AI Search quota. `scripts/check-release.mjs` rejects any staging `ai_search` binding that shares a production `instance_name`.
- `public/_headers` now ships `Content-Security-Policy-Report-Only`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on static assets. Check staging browser console reports across Turnstile, Cloudflare Web Analytics, fonts and VenoBox before promoting directives to the enforcing CSP. `Strict-Transport-Security` stays at `max-age=86400` in the repo until subdomain HTTPS is confirmed (preserving the live edge setting).
- Remaining operator gates: enrol editor MFA (with recovery test), run `npm audit` on a networked host, and confirm disposition of `/coming-soon/` and `/error-page/`.

## AI Search index hygiene

- Production `DESIGN_SEARCH` targets the point-in-time AI Search instance `tia-designs-prototype` (1,404 published designs indexed 21 Dec 2026). New, unpublished or renamed designs do not sync automatically; stale IDs are dropped client-side.
- After significant catalogue batches, re-export published design metadata and re-index `tia-designs-prototype` (or plan migration to a D1/R2-backed data source). Staging deliberately omits `DESIGN_SEARCH` and sets `AI_SEARCH_MONTHLY_CAP` to `"0"`.
- Periodically review D1 `search_budget` (`SELECT month, used FROM search_budget ORDER BY month DESC LIMIT 6;`) against `AI_SEARCH_MONTHLY_CAP` (`900`) and the 1,000 included monthly semantic queries.

## Phase 23 blog teaser image notes

- `HomeBlog.astro` and the four sector article components now render the actual top `getBlogPosts()` covers with responsive WebP `srcset`/`sizes` matching `src/worker.ts`'s `ORDER BY published_on DESC, order, slug LIMIT 4`.
- `src/worker.ts` compares the full build-time `data-cover` path with the published cover via `src/lib/blog/originals.json`, then removes the marker. Matching covers retain responsive candidates. Title-based alt text follows editorial changes. Only changed or newly uploaded covers trigger dynamic rewriting to `/api/blog-media/...`.
- After deploying, run `npm run audit:performance` on a networked machine with Chromium to capture a fresh mobile baseline against the 2.5 s LCP target.


## 31 December audit follow-up

Cloudflare Worker script settings now redact request query strings in logs and traces in staging and production. Existing log collection and trace settings were preserved. The source configuration sets the same value to prevent deployment drift. The admin application is configured for independent TOTP MFA with a 24-hour session; confirm a fresh authorized sign-in and recovery before changing that policy. The owner confirmed existing business claims should remain pending evidence. Current and historical D1 Time Travel bookmarks were available, but this does not replace restoration of a current private D1/R2 snapshot on an isolated host.

Recovery drill completed on 31 December: a private production D1 export was retained separately from production, downloaded, byte-compared and restored in isolation. All 2,823 R2 media objects (145,997,716 bytes) match a private recovery copy by ETag and size; missing and mismatched objects: zero. Temporary copy compute resources were removed. This is a same-account backup, not off-account disaster recovery. Full independent media-decoding verification and an encrypted off-account copy remain follow-up.

Git-connected staging now deploys the permanent `staging` branch using the staging Wrangler configuration and read-only smoke tests. Main deploys production and runs the production smoke test afterward. The existing geographic managed challenge on admin paths outside the UAE remains enabled. Smoke tests recognize only a Cloudflare-identified challenge; a generic forbidden response remains a failure. When challenged, the Access redirect remains an independent browser check (verified on the deployed 31 December audit release); an authenticated sign-in and recovery test still requires an authorized administrator.
