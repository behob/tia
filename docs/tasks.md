# Tasks and progress

## Production and next phases

[Live audit for Phases 78–82](audit-phase-77.md) · 30 December 2026 · owner approvals excluded.

- [x] 78 — Clear recent history across tabs and bound history-only reads.
- [x] 79 — Reconcile comparison prices and availability before handoff.
- [x] 80 — Stabilize the filtered shop during loading.
- [x] 81 — Preserve keyboard focus during cross-tab changes.
- [x] 82 — Respect reduced motion and improve sector readability.

### Phases 73–77

[Phase 77 production verification](phase-77.md) · f4f4fe2 · 30 December 2026.

The [Phases 73–77 release](runbook.md#phase-77-release-checks) includes Bootstrap 6.0.0-alpha.2, GSAP 3.15.1 and Swiper 14.5.0. The baseline is Phase 72 at `9ba0731`. See the [live audit and proposed Phases 73–77](audit-phase-72.md) for reproduction steps and acceptance criteria. Owner approvals are excluded.

- [x] 73 — Prevent saved designs being overwritten across tabs.
- [x] 74 — Retry a failed shared board or comparison in place.
- [x] 75 — Avoid repeated specification downloads and limit recently viewed lookups.
- [x] 76 — Fix heading levels on article and category templates.
- [x] 77 — Capture import checkpoints and test failure isolation.

### Phases 68–72

The [Phases 68–72 plan](plan-phases-68-72.md) excludes owner approval work. See [measurements and release evidence](phase-72.md).

- [x] 68 — Establish a repeatable database read baseline and check capacity before hosted audits.
- [x] 69 — Validate selected designs without downloading the full catalogue on Contact.
- [x] 70 — Reduce measured category and recommendation costs while preserving publication behavior.
- [x] 71 — Verify draft recovery through outages and failed submissions.
- [x] 72 — [Deployed and measured](phase-72.md) at `9ba0731`. No complete Dubai reporting period yet.
- The first production importBoard320 failure remains unexplained. Five release retries and four subsequent audit runs passed. Follow-up is tracked in Phase 77.

### Phases 63–67

Production matched Phase 62 at `84db012` on 28 December 2026. See the [live audit and proposed acceptance criteria](audit-phase-62.md).

- [x] 63 — Keep notes, appointment and project details together across quantity edits.
- [x] 64 — Add independent same-page draft checks at all three widths before release.
- [x] 65 — Correct heading structure and decorative lettering. Verify skip links in the shop suite.
- [ ] 66 — Skipped by request. Pricing and commercial terms remain unchanged.
- [x] 67 — [Release checks](runbook.md#phase-67-release-checks) passed on 29 December 2026. No complete Dubai comparison periods yet.

### Phase 67 release evidence

[Candidate verification](https://github.com/behob/tia/actions/runs/52479836176) and [main verification](https://github.com/behob/tia/actions/runs/52481303384) passed at `2780cf4bee8be91080423f7c186a1c53c0c4497d`. Production served Worker `d11fcb25-3812-4847-aa6f-42ef13930ed0` at 100% from 08:25:56 UTC. Both environments passed smoke, 32 outcome stages, 60 availability probes and 16 targeted accessibility checks each. The production sample covered 149 canonical pages and 1,543 sitemap paths. Median LCP ranged from 672 to 1,452 ms across six unthrottled mobile routes with zero median layout shift. No hosted form submission or staff acceptance test.

On 28 December, seven production 503 records coincided with two initialization and five item-read database errors. The two D1 databases recorded 5,957,985 rows read combined from 00:00 to 13:33 UTC. Both catalogues recovered before deployment. Daily limits are a possible cause, still unconfirmed. On 29 December, staging recorded 775,388 rows read from 08:19:30 to 08:23:30 UTC and production 758,734 from 08:26:30 to 08:30:20 UTC. The returned Worker samples contained 50 HTTP 200 events each. These totals include other activity. Watch account-wide read volume before repeating full audits.

## Phase 62 release

Phase 62 release candidate follows Phase 57 at `a957ea8` on 28 December 2026 (Dubai). Earlier notes describe individual implementation sessions. Phase 31 staff acceptance remains pending.

[Live audit, reproduction steps and acceptance criteria for Phases 58–62](audit-phase-57.md)

- [x] 58 — Validate shared design and quantity pairs before any handoff.
- [x] 59 — Explain import conflicts and preserve the active quote.
- [x] 60 — Preserve enquiry edits through repair and reload.
- [x] 61 — Centralize existing wording and expose stable counter values to assistive technology.
- [ ] 61 editorial — [Owner evidence](editorial-review.md) pending. Retain all existing wording by owner direction.
- [x] 62 — Add per-width quote checks to the [release gate](runbook.md#phase-62-release-checks). Verify the deployed revision in the release reports.

[Live findings, reproduction steps and acceptance criteria for Phases 53–57](audit-phase-52.md)

- [ ] 53 — Isolated concurrent initialization failures and instrumented public reads. Confirm the original cause from live events.
- [x] 54 — Recover failed searches and repair invalid selections.
- [x] 55 — Separate generated quote summaries from editable notes.
- [x] 56 — Isolate personal and shared full enquiry drafts.
- [x] 57 — Staging and production passed the release checks and 60 paced requests each. [Follow-up audit](audit-phase-57.md).

The incident window on 28 December 2026 from 00:56 to 01:04 UTC had 928 D1 reads and 484,764 rows read in WEUR. Mean batch time was 0.78 ms. All 1,023 query records had an empty error dimension. This does not explain the 16 HTTP 503s or rule out transport failures. A local injected cold probe rejection is isolated from a concurrent successful read. No automatic retries were added. Review full Dubai reporting on 28 January 2027.

[Live findings, reproduction steps and acceptance criteria for Phases 48–52](audit-phase-47.md)

- [x] 48 — Keep optional details and consultation times with the intended quote.
- [x] 49 — Preserve quantities from design selection through edited enquiries and staff records.
- [x] 50 — Resume WhatsApp drafts without silently replacing edits.
- [x] 51 — Distinguish project search links and include pricing and privacy pages.
- [x] 52 — Verify enquiry accuracy in isolated and read-only release checks.

### Phase 52 release verification

The [isolated tests](../scripts/shop-admin/enquiry-lines.mjs) exercised exact browser submissions, failure, retry, duplicate protection, email and D1 at three widths. [Read-only journeys](../scripts/shop-admin/enquiry-release.mjs) passed locally. Both environments restored on both sides of migration 0021. See [release evidence and outstanding production 503s](phase-52.md). No complete Dubai reporting period yet.

### Phases 50 and 51 implemented locally

[WhatsApp browser checks](../scripts/shop-admin/enquiry-lines.mjs) cover reopening after dismissal and reload, storage disabled, cancellation, replacement, focus return, outgoing text and quick quote privacy at 320 and 390 px. [Search checks](../scripts/audit-interactions.mjs) compare the three portfolio listings, distinguish ten repeated titles and check keyboard activation, pricing and privacy at 390 and 1440 px. No live messages or deployment.

### Phases 48 and 49 implemented locally

[Browser coverage](../scripts/shop-admin/enquiry-lines.mjs) checks draft isolation, quantity edits, retry and reset with and without session storage. [Form tests](../scripts/test-form-concurrency.mjs) verify published prices, matching email and saved lines, and duplicate protection. [Migration 0021 and Worker rollout](runbook.md#phase-49-rollout) remain pending.

### Earlier releases

[Live findings, reproduction steps and acceptance criteria for Phases 43–47](audit-phase-42.md)

- [x] 43 — Keep keyboard focus on visible homepage slides and project links.
- [x] 44 — Return from an unsent quote to the right board and retire dismissed share links.
- [x] 45 — Match common English plurals and Arabic room and furniture terms.
- [x] 46 — Offer relevant alternatives or a useful next step for empty searches.
- [x] 47 — Add release checks for all four journeys and define [reporting windows](phase-47.md).
- [ ] Review complete Dubai periods on 27–28 January and 26–27 February 2027, subject to coverage.

### Phase 47 · production verified

Local and production audits on 28 December passed all four journeys, 149 canonical checks, ten catalogue viewport checks, six search handoffs and performance sampling. All 1,543 baseline paths remained present. The Worker fixtures and synthetic browser checks provide no evidence of a conversion change.

### Phases 45 and 46 · local implementation

On 28 December 2026 [catalogue tests](../scripts/shop-admin/discovery.mjs) compared counts and first-page order for typed variants, direct links and site-search handoffs. Local examples returned 56 kitchens, 93 bathrooms, seven spa bathrooms, 232 bedrooms, three sofas and 13 lighting designs. Unknown input yielded zero suggestions. Recovery actions were visible at 320 and 390 px. [Recovery checks](../scripts/shop-admin/search-recovery.mjs) covered active constraints, stale responses, timeout and aggregate event privacy. Verification, built release checks and the isolated shop suite passed.

### Phases 43 and 44 · local implementation

On 28 December 2026 the [keyboard tests](../scripts/home-keyboard.mjs) reached all five project destinations at 320, 390 and 1440 px with both motion preferences, including previous and next wraparound and a resize to 800 px. The [shop tests](../scripts/shop-admin/quote-selection.mjs) cover quote cancellation, restoration of focus, quantities and draft edits, stale share fragments, invalid designs, reload, Back and successful submission with mocked delivery.

[Live audit and acceptance criteria for Phases 38–42](audit-phase-37.md)

- [x] 38 — Preserve the selected designs, quantities and edited quote when changing context.
- [x] 39 — Show required details before optional project questions in the quick quote.
- [x] 40 — Handle Arabic bathroom and kitchen queries, English variants and unsupported words in shop search.
- [x] 41 — Keep board actions visible and compare available details without repeated empty rows.
- [x] 42 - Distinguish portfolio cards, remove history self-links and extend editorial checks.
- [ ] Obtain [owner evidence](editorial-review.md#phase-42-evidence-gaps) for history, commercial terms and all 17 portfolio records.

[Live audit and acceptance criteria](audit-phase-32.md) · Phases 33–37 release

- [x] 33 — Show designs earlier on shop and category entry pages.
- [x] 34 — Carry site searches into the design catalogue.
- [x] 35 — Shorten enquiry paths and distinguish monthly plans from indicative design estimates.
- [ ] Confirm plan availability, billing currency, scope and differences with the studio before changing commercial terms.
- [x] 36 — Distinguish category titles and remove duplicate sitemap listings.
- [x] 37 — Implement [repeatable release measurements and evidence review](phase-37.md).
- [ ] Review the first complete reporting window on 26 January 2027 and two consecutive windows on 25 February 2027, subject to coverage.

## Phases 41 and 42

The isolated shop suite covers [comparison](../scripts/shop-admin/comparison.mjs) with missing, mixed and zero-price data and [portfolio navigation](../scripts/shop-admin/portfolio-labels.mjs) for 16 cards and all 17 destinations, including the legacy route.

## Phases 38–40

Implemented locally on 26 December 2026. [Quote selection tests](../scripts/shop-admin/quote-selection.mjs) retained AED 35,350 for quantities 3 and 1 after reopening at 320, 390 and 1440 px. Shared quantities stayed separate. The first required field began at 220 px for one design and 197 px for three or twelve at 390 × 844. A 320 × 420 viewport simulated reduced keyboard space. No physical device test.

[Discovery checks](../scripts/shop-admin/discovery.mjs) cover Arabic and mixed queries, references, spelling variants, punctuation and filtered sorting. Local حمام and مطبخ searches returned 93 and 56 records. Bathroom vanities, wall panels and gray returned 48, 15 and 5. Unknown words stayed unmatched.

Build, diagnostics, Wrangler dry run, lint, isolated shop suite, mocked forms, design search tests and local Phase 37 audit passed. No deployment or migration.

## Phases 35 and 36

Added opening actions to About, Pricing, all three portfolio overviews and Services. The existing monthly prices, billing labels and feature lists remain unchanged pending studio verification. The About introduction now links to Services instead of reloading About.

The local Worker matched all 1,543 distinct URLs in the 26 December production baseline. The static feed fell from 43 to 24 locations. Studio, shop and blog contributed 34, 1,460 and 25 respectively, with no overlap. All 149 sampled paths returned 200, retained self-canonicals and had distinct titles. Kids Bedroom and Staircase collections now use “collection” in the generated title. Repeat on production after deployment.

[Regression checks](../scripts/shop-admin/openings.mjs) exercise feed ownership, category titles, visible actions, keyboard activation and prefilled topics at 390 × 844 and 1440 × 900. No live enquiry, migration or deployment.

At 390 px wide the first action ended at 331 px on About, 356 px on Pricing, 421 px on Residential Portfolio and 478 px on Services. All four featured services and both plan links reached the expected destinations by keyboard. Build, lint, diagnostics, Wrangler dry run and the isolated shop suite passed, including publication and withdrawal checks.

## Phases 33 and 34

The shop and category templates share a compact banner. Featured collections and extended category guidance follow products. Shop cache version 16 invalidates old markup. Nonblank site searches offer a keyboard-accessible catalogue link that preserves the query on Back.

On 26 December 2026 the first decoded photo started at 545 / 516 px on the local shop, 487 / 434 px on Bathroom, 487 / 486 px on Walls and Bedroom, and 542 / 518 px on filtered Bathroom (390 × 844 / 1440 × 900). All met the 120 px visibility threshold. Following room links showed 221 px on mobile and at least 414 px on desktop. No document overflow at 320, 390, 768 or 1440 px.

[Discovery checks](../scripts/shop-admin/discovery.mjs) run in the isolated shop suite. They exercise the 54 collection pages without scripting, first-photo visibility, four viewport widths, the six audited queries, blank and unmatched searches, Unicode, punctuation and keyboard return. Build, lint, diagnostics, Wrangler dry run, shop suite and six-route local performance audit passed. Local R2 uses test fixtures. No migration or deployment.

## Phase 32

Implemented [direct inbox reference lookup](shop-admin.md#delivery-review) locally. The reconciliation link and receipt pagination focus the accepted forms panel. Exact lookup spans all dates and preserves lead filters. Linked or missing receipts offer no recovery action. The existing confirmation and duplicate protections remain. Local build, diagnostics, lint, form, studio and shop checks passed. No migration or deployment.

## Phase 31

The [follow-up rehearsal](phase-31.md) runs locally and is configured in the verification workflow. The 26 December 2026 local automated run passed all four scenarios, rejected duplicate recovery, recorded zero mail attempts and matched 15 measures across both Dubai periods after restore. All three quotation revisions survived. The observed session ended after the first timer stopped, before scoring. Staff acceptance remains pending by owner direction.

## Phases 29 and 30

Phase 29 implemented locally. Empty results offer individual filter removal. [Search quality](shop-admin.md#shop-search-quality) distinguishes empty submissions, later matches and alternative openings. Local tests cover constraints, repeated submissions, delayed, absent, stale and timed-out responses and explicit sorting. No migration. Shop cache version 15. Compare two fully covered Dubai periods after release before drawing conclusions.

Phase 30 implemented locally. The [editorial measurements](phase-30.md) cover 27 slots across nine pages and both viewport widths. A manifest restores the appropriate responsive crop when a bundled cover changes slots. Uploaded files retain their existing publication path. No storage changes.

## Phases 27 and 28

Phase 27 implemented locally. [Conversion and lead outcomes](shop-admin.md#conversion-and-lead-outcomes) compares the two most recent completed 30-day periods in Dubai. The eight sectors and 17 original projects have separate labels. Existing grouped history stays intact. No migration. Shop cache version 14. After deployment, record a baseline once 30 full dates have elapsed after the first detailed event.

Phase 28 implemented locally. The interaction audit passed 68 project and 32 sector cases across 320, 390, 768 and 1440 px, including Apartments through a project to Contact. The isolated shop suite followed the legacy project through Bathroom to a quantity-two quote and back. Mocked form and local D1 tests cover retained inputs and same-reference retries. Hosted CI duration and production verification remain open.

## Phase 26

Implemented the project shortcuts, design category links, approval checks and service referrals. [Owner worksheet](phase-26.md) covers all 17 records. All remain pending by owner direction. Await title, classification, delivery and rights decisions before publishing case studies. Local checks covered all 17 URLs at 320, 390, 768 and 1440 px. See the runbook for production revision verification.

## Phases 24 and 25

Both D1 environments verified through 0020. The scoped SVGO dependency update cleared the npm findings. [Release checks](runbook.md#phase-24-release-checks) cover the candidate and deployed revision. Application promotion remains separate.

All eight sector pages lead with scope, quote and a published portfolio link. Tests cover keyboard focus, touch, overflow and prefilled messages at 320, 390, 768 and 1440 px. Retail's local quote starts at 318 px on a 390 px screen and 517 px at 1440 px. Hotels starts at 285 and 517 px respectively. Phase 26 still needs owner review of project classifications and claims.

## Phase 23 follow-up

[Audit and recommended Phases 24–27](audit-phase-23.md). Corrected shared-image hero checks, teaser source matching, article headings and editorial title handling. Phase 24 resolved both pending ledgers.

## Phase 23 - Responsive blog teasers and AI Search hygiene

Completed locally: updated `HomeBlog.astro`, `BlogPostCard.astro`, `SectorArticleGrid.astro`, `SectorArticleCarousel.astro`, `SectorArticleList.astro` and `offices-workspaces-blog-section-11.astro` to render the top `getBlogPosts()` covers with explicit `width`, `height` and responsive `sizes`. Updated `src/worker.ts` to preserve matching compiled `/_astro/` `src`, `srcset`, `sizes` and `alt` instead of unconditionally falling back to full-size `/api/blog-media/seed-*.webp` hero files (~923 KiB source imagery across the top four posts). New or changed D1 blog covers still rewrite dynamically. Documented `DESIGN_SEARCH` point-in-time re-export hygiene in `runbook.md`. See the [live mobile baseline](audit-phase-23.md#live-baseline).

## Phase 22 - Security hardening, config hygiene and asset cleanup

Completed locally: removed the shared production `DESIGN_SEARCH` binding from `wrangler.staging.json` (`AI_SEARCH_MONTHLY_CAP: "0"`) and added an isolation assertion in `scripts/check-release.mjs`; added `index` to `assetsInlineLimit` in `astro.config.mjs` to keep `admin/index.astro` external under `script-src 'self'`; added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `Content-Security-Policy-Report-Only` to `public/_headers` (preserving current enforcing CSP and `Strict-Transport-Security: max-age=86400`); removed the unused 10.3 MB duplicate `antra-video-1.mp4` (`src/assets/images/video/` and `public/assets/img/video/`). Kept `coming-soon` and `error-page` pending owner disposition. Editor MFA enrolment, networked `npm audit`, subdomain HTTPS confirmation for HSTS, and live staging verification of the report-only CSP remain open.

## Phase 21 - Phase 20 fixes and schema formalization

Fixed locally: accepted/won/closed quotation expiry labels in Studio enquiries and the CRM board, HTTP `400` vs `409` on malformed customer exports, batched closed-reason query in `Leads.astro`, and Prettier formatting in `src/lib/shop/quotation.ts`. Added idempotent [migration 0020](../migrations/0020_outcomes_and_sales_desk.sql) covering `entry_counts`, `accepted_quotes`, `lead_plan`, `lead_history`, `history_by_lead`, `lead_stage_history` and `lead_quote_history`. Extended `restore.mjs` and `test-restore.mjs` to verify `0020` while keeping `0017`–`0019` backwards compatibility. See Phase 24 for remote migration status.

## Phase 20 - CRM and sales automation

Implemented in `ea0ed72`: lead ownership, expected close date and probability forecasting, retention review reminders, quotation expiry queues, customer activity history, lost-opportunity summaries and confirmed single-customer JSON export (excluding photos, quotations and sales-desk fields). Remote verification remains pending.

## Phase 19 - Catalogue discovery

Appearance filters, budget-aware alternatives, price proximity in related designs, mobile reset and [search quality](shop-admin.md#shop-search-quality). Visual cues need confirmation before quoting. The catalogue remains enquiry-only.

## Phase 18 - Dubai search coverage

[Intent map and reporting](local-search.md). Eight planning guides, 16 questions, two-way service links and structured data on existing routes. Search Console data and owner-approved project evidence remain outstanding.

## Phase 17 - Conversion reporting

The protected Sales activity view shows anonymous landing events separately from 30-day receipt outcomes by source, studio page and design. Staff record acceptance explicitly. See [metric definitions](shop-admin.md#conversion-and-lead-outcomes). Business targets and historical acceptance remain unknown.

## Phase 16 - Editorial review

[Register](content-review.md) and [five draft case studies](editorial-review.md) prepared. The review audit runs in verification. The 48 collection records and 23 supporting sources remain pending. No owner sign-off or photo releases were available. Approved publication is still open.

## Phase 15 - Reliability and recovery

Released to staging and production on 21 December 2026 with migration 0019. See the [release checks and remaining operator steps](runbook.md#phase-15-release). The dashboard now flags unconfirmed sends and pages unmatched receipts independently. D1 reserves AI search attempts before dispatch. Restore checks validate migration filenames through 0019.

Local validation passed for the dynamic Worker build, shop browser suite, restore rehearsal, form concurrency, reporting, design search, lint and check. The snapshot build passed but its prerendered shop cannot serve the D1 integration fixture. Use the dynamic build for that suite.

## Phase 14 — Studio follow-up

[Phase 14 production verification](ux-after-phase-9.md#phase-14-production-verification) passed at `7487695` on 21 December. Public production smoke passed. Direct report navigation, Dubai date headers, coverage notes, receipt exceptions, overdue ordering and return links are covered by [dashboard checks](ux-after-phase-9.md#phase-14-local-verification).

## Phase 13 — Studio work and service scope

Released at `1efe70c`. [Production measurements](ux-after-phase-9.md#phase-13-production-verification) cover home, Architectural Design and Luxury Skyline. Image approvals and project facts remain with the owner.

## Phase 12 — Product context and contact access

Released at `31bdaef`. Product details lead with the name, estimate and scope. Saved designs explain comparison and Contact links directly to the name input. Regression tests cover draft restoration, keyboard focus, two-design quantities and WhatsApp draft content. See [production verification](ux-after-phase-9.md#phase-12-production-verification).

## Phases 10 and 11 — responsive headings and filtered designs

Released at `e7dc1e8`. See [before and after measurements](ux-after-phase-9.md#local-implementation-measurements). The shared heading audit checks text bounds, the route checks cover exact Services aliases, and the shop suite requires decoded imagery in the initial viewport at desktop and phone sizes. Production matched the local measurements.

## Phase 9 reporting and release checks

Deployed to production at `01cd8ef` from the [audit](audit-a9e5a12.md). [Reconcile enquiries](shop-admin.md#reconcile-enquiries) compares existing daily activity, acceptance receipts and leads in two 30-day windows. Fixed-clock D1 coverage runs via `npm run test:reporting` in verify. Filters preserve report totals. [Mobile results](phase-8.md) and [release evidence](phase-5-verification.md) cover the deployed baseline and staging rehearsal.

Production aggregate checks on 21 December found the earliest form starts, leads and receipts on 20 December and source-tracked chat activity on 21 December. No receipts lacked leads at inspection. A complete comparison is premature. Proposed first full calendar review is January 2027 after month end, subject to coverage and staff confirmation. Qualification rule, target, experiment, owner and review date remain TBD.

## Phase 7 portfolio review

[Review sheet and owner decisions](portfolio-review.md) cover 16 listed projects and one standalone detail. CONTENT-001 remains open. Repeated names now use full dates on listing cards and ambiguous sector links lead to the portfolio overview. Keep all records pending until the studio confirms project identity, measurements, photo assignments and permissions.

Start with the [current audit and phase priorities](audit-12f0be4.md) and [Phase 5–6 recheck](phase-5-verification.md). The local concurrency stall is resolved. Both remote ledgers match migration 0018. Staff acceptance and owner decisions remain open.

See the [audit and proposed Phases 5–9](next-five-phases.md) for the next implementation sequence after Phase 4. Phase 5 is in progress. The [candidate checks and open release gates](phase-5-verification.md) include the Phase 6 regression that reproduced two mocked sends.

## Phase 6 enquiry reservations

Implemented locally. [Migration 0018 and the rollout procedure](runbook.md#retry-reconciliation) protect same-reference retries while D1 is available. The regression moved from two mocked sends to one, with a single receipt, lead and demand increment in ephemeral D1. CI runs it through `npm run verify` → `npm run test:forms`. Local verification, restore and shop integration passed on Node 24. The focused form suite also passed lost acknowledgement and failed status read cases. Staging migration and deployment passed at `c0b4b51`. Production backup, restore verification and migration 0018 passed. The main branch rollout was verified at a9e5a12.

## Conversion and content review

Phase 2 adds a mobile quote shortcut, separate homepage paths for quotes and designs, a quote action after comparison, and quantity-aware WhatsApp links. Service enquiries keep their source across all detail-page actions.

Phase 3 adds individual planning questions to the ten canonical service records, cross-links services and project groups, and updates the original project pages and metadata. The studio integration suite checks all 34 original URLs.

CONTENT-001 remains open. Confirm whether the six commercial and four hospitality entries named “Coastal Harmony Home” are distinct projects and confirm their names, dates, dimensions and image rights. Check the residential classification of “Titan Office Interior”. Preserve existing slugs and pending review status until the owner confirms corrections. Verify awards, counts and commercial terms separately.

## Contact email migration

Phase 1 changes in `534814c` guard the production mail destination, suppress repeat sends for recorded references and preserve pending edits. See [retry reconciliation](runbook.md#retry-reconciliation). No database migration required.

MAIL-002 completed on 21 December 2026 (Dubai). See the [contact verification](runbook.md#production-contact-verification) for live inbox and dashboard evidence. Failure and timeout tests used mocks.

## Studio reliability

Local work on top of `2a15893` follows the [five-hour plan](next-five-hours.md). No migration or release is required to run the tests.

1. Done locally. Staff can recover an inbox-matched receipt once. The isolated suite checks cancellation, denied and unknown requests, a failed save, duplicate protection, the original Dubai date and a single demand increment.
2. Done locally. Quotation edits warn before navigation. Chromium tested conflicting tabs, failed saves, row changes, saved print totals and PDF output.
3. Done locally. Release checks cover signed-out admin routes, studio sitemap entries, canonical URLs and attributed Contact links. Both environment fixtures and seven failures passed. The built Worker passed the read-only checks against isolated D1.
4. Done locally. `npm run test:restore` passed empty and populated SQL round trips and rejected simulated schema, receipt, quotation and image damage. Added the rehearsal to CI.
5. Done locally on 20 December 2026. `npm run verify` passed with zero Astro diagnostic errors, warnings or hints across 365 files. The build still logs the existing dynamic-route warnings. `npm run test:shop` passed with 2,790 verified original WebPs, all 34 studio routes and checks at 390px and 1440px. `npm run audit:release -- --built`, Prettier on changed source and scripts, and `git diff --check` passed.

The isolated browser could not resolve the live Turnstile script. Provider tests used mocks. No real messages, live edits, remote restore, deployment or authenticated staging checks were performed. See the [release gates](runbook.md#release-and-recovery-checks).

## Studio sales batch

Implemented on `codex/studio-sales`. [Release steps](runbook.md#studio-sales-rollout) and [editor instructions](shop-admin.md#new-studio-entries-and-photos) cover the four migrations. Merged into main after staging and production reached 0017.

1. `d20b23c` adds services and portfolio projects with reserved slugs, text copying, listing placement, draft and archive controls, search and sitemap discovery.
2. `5670700` adds shared studio photos, usage checks and recovery of one previous text revision.
3. `8f4fe28` adds responsive category listings, featured projects, before and after labels and a swipe and zoom gallery.
4. `bdee7a4` adds guided project briefs, tab storage, WhatsApp context, accepted-form reconciliation and aggregate starts and exits.
5. `7d9dc05` adds itemised and printable quotation revisions, expiry, follow-ups and pipeline reporting. It also corrects the WhatsApp field label flagged by the previous CI run.

Local checks passed with `npm run verify`, `npm run audit:release -- --built` and `npm run test:shop`. Astro diagnostics covered 362 files with zero errors, warnings or hints. The integration suite used isolated D1 and 2,790 verified WebPs. It exercised all 34 original routes, new entry publication and archival, photo reuse, guide persistence, receipt reconciliation and quotation PDF output. The integration follow-up fixed DOM type conflicts and a missing-receipt notice that intercepted sidebar clicks.

No live email or WhatsApp message was sent. See the [migration record](runbook.md#studio-sales-migration-record) for release checks. STUDIO-002, CONTENT-001, team and testimonial review, pricing indexation policy and MAIL-002 remain unchanged.

## Services and portfolio

### Split editor batch, 20 December 2026

- STUDIO-003 · done · Separate Services and Portfolio dashboards provide filters, thumbnail cards, listing pages and old-link redirects. Search metadata remains editable under Advanced settings.
- STUDIO-004 · done · Gallery uploads support captions, alternative text, ordering, replacement, removal and thumbnails. [Migration 0013](runbook.md#gallery-migration-record) was applied to staging and production.
- STUDIO-005 · done · Service details support scope, deliverables, numbered process, requirements, timing, materials and related projects.
- STUDIO-006 · done · Portfolio details support project specifications, case studies, a before/after pair, approved display names and related services.
- STUDIO-007 · done · Added a content preview, explicit publication confirmation, upload feedback and contextual quote and WhatsApp links. Kept unsaved-change and revision protection.

Local verification passed with `npm run verify`, `npm run audit:release -- --built`, `npm run test:shop` and 2,790 verified design images. All 34 public URLs passed route and metadata checks. All 34 protected forms passed validation, publish and reload against isolated D1. Browser checks used 390, 768 and 1440 pixels. An interrupted publication left staged photos private and retryable. Tests check actual WebP bytes, image decoding and CRM isolation. HTTP 400, 409 and simulated 503 responses were expected.

The migration rehearsal preserved existing overrides, images, revisions, CRM rows and activity. Branch tests used isolated storage. No public edits or live messages were part of verification. Duplicate project details remain under STUDIO-002.

### Previous release and review

- STUDIO-001 · done · Added [editing for 34 URLs](shop-admin.md#services-and-portfolio-editor), per-page metadata, service and project schema, updated search and a dedicated sitemap. Migration 0012 and release 607fe21 are live. All 34 public pages and authenticated editor forms passed production checks.
- STUDIO-002 · todo · Review repeated Coastal Harmony Home records with the owner for project-specific details and image permissions. Keep pending content visible until reviewed.

Updated 20 December 2026. Status vocabulary: `todo`, `in_progress`, `blocked`, `done`. IDs remain stable; mark work done only after its acceptance criteria are checked.

The December modernization and breadcrumb releases passed public checks. See [local verification](astro-modernization.md).

## Customer CRM, 20 December 2026

- SHOP-030 · in review · Natural-language shop search via Cloudflare AI Search (`POST /api/design-search`, `DESIGN_SEARCH` binding to instance `tia-designs-prototype` with all 1,404 published designs indexed 21 Dec 2026). Sentence-like queries merge AI-ranked designs ahead of tokenised matches; edge cache plus a monthly KV cap (900) keep usage inside the 1,000 included semantic queries, with silent fallback. Index is a point-in-time export; catalogue edits need re-export until a D1 data-source instance replaces it. WAF POST allowlist must include `/api/design-search` before deployment.
- SHOP-029 · done · [Private enquiry board](shop-admin.md#customer-crm) with customer details, design references, photos and shared statuses. Verified local creation, editing, drag and menu changes, mobile layout, photo access, stale writes and erasure. Migration 0011 and the CRM Worker are live in production. Staging remains on 0010.

## Shop discovery and sales follow-up, 20 December 2026

- SHOP-024 · done · Added thumbnail suggestions, five clearable recent searches, inclusive AED range filters, live mobile result counts and alternatives for empty results.
- SHOP-025 · done · Added two or three design comparisons, quantity-aware board estimates, shared comparison links and joint quote requests.
- SHOP-026 · done · Added guided WhatsApp drafts with five purposes, editable project details, preview and tab-level resume. Only an outbound action counts as a click.
- SHOP-027 · done · Added published room features, compact mobile controls, viewer feedback, customisation guidance and a portfolio link on product details.
- SHOP-028 · done · Added manual WhatsApp enquiries, source filtering, quotation tracking, estimated AED values, closed reasons and [monthly reporting](shop-admin.md#managing-the-sales-pipeline). [Migration 0010](runbook.md#pipeline-release-preparation) was applied to staging and production.

Local verification covered the full npm verification command, built release audit, isolated shop tests and 2,790 verified WebPs. Chromium checks used widths of 390, 768 and 1440 pixels. An additional populated SQLite migration check confirmed that existing form records, revision numbers and form-only demand counts survived. The visual route test now resolves the system temporary directory before comparing paths on macOS. Astro diagnostics were clean. The production build retained three existing dynamic blog snapshot warnings.

The [live performance comparison](performance-baseline.md#before-shop-024-through-shop-028) and read-only staging and production smoke checks describe the previously deployed versions. Staging smoke checks also passed after migration 0010. No live message was sent.

## First ten conversion commits, 20 December 2026

1. Show the WhatsApp alternative immediately on Contact, including without JavaScript.
2. Link both home slides to the enquiry form.
3. Use the same quote action in the header and FAQ, keeping Contact in navigation.
4. Prefill sector enquiries with the existing sector title.
5. Expand the optional project details on Contact and quick quotes.
6. Include optional project type in the studio email with the existing length and line-break checks. Keep AED options unchanged.
7. Use Dubai-specific home and service metadata and one home H1.
8. Keep /gallery-2/ reachable with noindex, follow and a canonical link to /gallery-1/. Only the primary gallery belongs in the sitemap.
9. Link article closers to the enquiry form without retagging posts.
10. Prefill the home process enquiry with Interior design.

Released through 7fdab09. All ten changes passed production checks at 390 and 1440 pixels. CONTENT-001 still awaits owner review of proof figures, experience claims and testimonials. Pending team pages and testimonials stay visible. Pricing stays indexed and unchanged. Keep /service-2/ and /portfolio-2/ stable. This release used mocked form tests. See MAIL-002 for subsequent live verification.

## Shop experience and sales, 20 December 2026

- SHOP-019 · done · Added room shortcuts, removable filters, a mobile filter drawer, sticky search and consistent card actions.
- SHOP-020 · done · Added a zoomable viewer, scope and pricing guidance, a recent design strip and related designs prioritised by type.
- SHOP-021 · done · Added contextual WhatsApp drafts for individual designs, quantities, boards and project details.
- SHOP-022 · done · Added the in-page quote form, optional brief, contact fallback and recovery after failed requests.
- SHOP-023 · done · Added [sales activity](shop-admin.md#quotes-and-sales-activity), source comparisons, product rankings and follow-up shortcuts.

Local verification passed with Node 24.14.0 using `npm run verify`, `npm run audit:release -- --built` and `npm run test:shop`. The shop suite used isolated D1 and R2 with 2,790 verified WebPs. Two expected HTTP 409 responses exercised stale writes. The tests covered focus return, filtering, image navigation, zoom, quantity, board drafts, mocked form failures, action validation and dashboard rankings. Visual checks used Chromium at 390 and 1440 pixels. The accessibility audit covered 114 routes. Astro diagnostics were clean. The production build retained three dynamic blog route warnings.

Read-only staging and production smoke checks passed on the existing deployments. See the [performance baseline](performance-baseline.md#follow-up-before-the-sales-release) for the live audits. Migration 0009 was subsequently applied and verified in staging and production. Both existing Workers passed post-migration checks. See the [sales release procedure](runbook.md#shop-sales-release). No customer email or WhatsApp message was sent during testing.

## Released shop and studio improvements, 20 December 2026

- SHOP-014 · done · Added reference, status and Dubai follow-up filters with retained pagination, mobile controls and status totals. The [dashboard guide](shop-admin.md#working-the-enquiry-list) explains the date boundaries.
- SHOP-015 · done · Added separate recent history, board selection controls, quick access to saved designs, empty-search reset, return position and larger mobile enquiry targets.
- SHOP-016 · done · Linked services and categories in both directions, added service breadcrumbs and Product data for the nine original pages, distinguished paginated category descriptions and reviewed service image alternatives.
- SHOP-017 · done · Shared the compact index, kept unchanged server cards, limited eager loading, shortened shop revalidation and removed unused directory assets. The directory skips four files totalling 55,852 uncompressed bytes.
- SHOP-018 · done · Compared enquiries received during consecutive 30-day periods by current won share and highlighted the three leading categories by sent requests.

Node 24.14.0 passed `npm run verify`, `npm run audit:release -- --built` and `npm run test:shop` with isolated D1/R2 and the full design fixture. The media check verified checksums, dimensions and decoding for 2,790 WebPs. The integration suite covers one shared catalogue request, directory asset exclusions, browser Back, reference and date filters, pagination, category ranking and period calculations. Astro diagnostics were clean. Production-mode builds still report ignored snapshot paths on three dynamic blog routes. The form tests used mocks.

Released in 57f9794. See the [verification run](https://github.com/behob/tia/actions/runs/50557328249) and [live performance measurements](performance-baseline.md#live-comparison-20-december-2026).

## Blog administration

- BLOG-ADMIN-001 · done · [Dashboard publishing](blog-admin.md) with D1, R2, migration of 15 articles and 33 images, and isolated publication tests.

## Shop administration

- SHOP-001 · in_progress · [Hosted shop administration](shop-admin.md). Remote D1 schema, migration ledger, deployed binding and public catalogue verified. Access sign-in and the private draft workflow verified in production. An approved live publication remains untested.
- SHOP-002 · done · Confirmed deletion of unused uploads, with draft, published, gallery and concurrent edit protection verified in isolated D1 and Chromium. Live upload and deletion verified.
- SHOP-003 · done · Shared themed confirmation for draft and image deletion verified locally in Chromium. Draft dialog verified live.
- SHOP-004 · done · Published 1,395 imported designs and nine original products with estimates, filtering and a design directory.
- SHOP-005 · done · Migrated design WebPs and new uploads to private R2. Added D1 product rows, image references, revision checks and admin pagination. See [shop administration](shop-admin.md).
- SHOP-006 · done · Shop optimisation batch 1: Designs links in nav/footer/mobile menu, homepage and sector design blocks; revision-ETag revalidation (`public, max-age=0, must-revalidate`) for catalogue/detail/directory/sitemap; enquiry prefill with reference, estimate and URL plus WhatsApp CTA; tokenised and `TIA-<ref>` search; Product brand schema; README/AGENTS shop pointers. Verified locally: `npm run verify` (with the CI Turnstile test key) and `npm run test:shop` pass; production recheck after deployment.
- SHOP-010 · done · Server-render the `/shop/` first page from D1 (12 cards in catalogue order, published total, pager, category counts; revision ETag `shop-page`) with the static nine-originals fallback when storage is unavailable or empty; the client enhancement and compact-index filtering are unchanged, and a guard keeps the pre-fetch render from overwriting the server-rendered default view. Snapshot builds prerender `/shop/` for offline audits. Verified locally: lint, `check`, `test:shop`, and full `verify`; production recheck after deployment. The related analytics follow-up (a `category` conversion event for category→enquiry attribution, migration 0005) was implemented the same day (SHOP-011).
- SHOP-011 · done · Category conversion event: landing-page views and in-shop category/group filtering beacon a `category` event against the category landing path; migration 0005 rebuilds `conversion_counts` with the widened CHECK (applied to production and staging, ledger clean) and the admin dashboard labels it “Category view”. Verified locally: `test:shop` including browser-level landing/filter beacon assertions and direct beacon acceptance; production code takes effect on the next deploy (the migration is backward-compatible with the currently deployed Worker).
- SHOP-012 · done · Blog→shop internal linking: server-rendered articles show a related-designs block (up to four published products plus category link) when the article's category/tags/title/section titles fully match a shop category or group name (all-words match with plural stemming; groups beat categories, larger collections win ties). Conservative by design: the current fifteen posts share a generic category/tags, so most show no block until retagged in the blog editor. Verified locally: `check` and `test:shop` (including a retagged-article block assertion); snapshot builds omit the block. Production recheck after deployment.
- SHOP-013 · done · Admin upload thumbnails: the dashboard generates a ≤480px WebP card thumbnail alongside each full upload and stores it as `uploads/<uuid>-sm.webp` in private R2 (server-derived key, validated WebP/dimensions/size, uploads only — seeded design thumbnails cannot be overwritten). Card/grid contexts serve the thumbnail with fallback to the full image for older uploads; detail views keep the full image. Thumbnails inherit the full upload's privacy (published-only public reads, `private, no-store`, Access-only admin previews) and are removed with the upload by the pending-delete cleanup. Thumbnail failure never fails the upload. Verified locally: `npm run verify` (with the CI Turnstile test key) and `npm run test:shop` pass; production recheck after deployment.
- SHOP-008 · done · First-party conversion counter: Cloudflare Web Analytics (automatic install, verified collecting pageviews) has no custom events, so `tia:conversion` events (enquiry, phone, email, WhatsApp) beacon event + pathname to `POST /api/conversion`, stored as daily Asia/Dubai aggregates in D1 `conversion_counts` (migration `0004_conversions.sql`, also created on first use) with totals and top converting pages in the Access-protected admin. No cookies or personal data; counts are directional because the beacon endpoint cannot use Turnstile. Verified locally: `npm run verify` (with the CI Turnstile test key) and `npm run test:shop` pass; production recheck after deployment.
- SHOP-007 · done · Category and subcategory landing pages at `/shop/category/[category]/` and `/shop/category/[category]/[subcategory]/`: stable slug map (`src/lib/shop/taxonomy.ts`), server-rendered cards with pagination, unique category copy, BreadcrumbList/ItemList schema, revision-ETag revalidation, thin pages (<6 designs) noindex and out of the sitemap, sidebar/homepage/sector/directory/detail links rewired to landing pages. Verified locally: `npm run verify` (with the CI Turnstile test key) and `npm run test:shop` pass; production recheck after deployment.

## Secure DNS paint measurements

- Added [standard and controlled mobile runs](performance-baseline.md#secure-dns-and-simulated-paint-timing-19-december-2026) for Home and Design. All 20 controlled scores reached 99–100. The standard target remains open with 12 of 20 visits at 99–100. Keep reporting both samples separately.

## Design archive LCP follow-up

- On 7060037 the live Design median simulated LCP rose 51 ms, while observed LCP improved. The header background was the LCP element in both batches. Routing differed between batches.
- On the same delayed local fixture described below, five runs per build gave median LCP 1,699 → 1,622 ms, Speed Index 1,253 → 1,227 ms, FCP 1,014 → 1,010 ms and TBT 3 → 0 ms. All updated scores were 100 with zero CLS. The phone header is 12,408 bytes instead of 21,324. Two updated runs reached 38 and 45 ms TBT. Full verification and the built release audit passed, including archive focus and image checks. The shared styles correct mobile menu and search focus on Home too. Confirm results on production after deployment.

## Mobile blocking time and archive rendering

- The Amsterdam production batch had one 98 on each page. Mobile Home now defers lightbox loading and skips closed panel layout. Archive pages preload the first phone thumbnail at low priority.
- Local verification and built release checks passed. Mobile Lighthouse used a 240 ms response delay and a further 240 ms after the first 14,500 compressed HTML bytes. Across three original and five updated runs per URL, median Home TBT fell from 50 to 25 ms and Design Speed Index from 1,356 to 1,270 ms. All ten updated scores were 100 with zero CLS. Design simulated LCP increased from 1,622 to 1,699 ms.
- After publication, check both pages again with live challenge scripts and record the Cloudflare edge, LCP and score range. Local tests exclude production network and bot protection overhead.

## Document latency and archive follow-up

- Production probes on 18 December returned 12 Cloudflare cache hits at the London edge. First connections took longer than repeat requests. Network RTT differed substantially between the two live Lighthouse batches. Keep HTML revalidation, security headers and challenge handling intact.
- Local verification passed for the compact styles and responsive archive images. Five mobile tests per updated route scored 99–100 with zero CLS. Design median Speed Index improved, but Home median Speed Index was 52 ms slower. FCP was essentially unchanged. One Home run had 145 ms TBT.
- After publication compare both pages from the same location, including observed connection timing and cache status. Live TTFB, FCP and score consistency remain open.

## Homepage and taxonomy performance

- The d05a33c production audit recorded one 98 each on Home and the Design tag archive. The local follow-up defers lower mobile carousels and decorative imagery, preloads the selected archive header, and inlines compact archive styles. The full verification suite and built release configuration passed.
- After publication, repeat mobile audits for Home and the Design archive. Compare run ranges and medians with the deployed baseline, keeping Cloudflare bot protection enabled. Local measurements exclude production challenge scripts.

## About and Spaces performance

- Completed locally on 18 December. All five phases passed `npm run verify` individually. The final built release audit passed. Local browser comparisons covered About and all eight sector layouts at 390, 767, 1024 and 1440px. See [delivery details](architecture.md#about-and-sector-delivery).
- After publication, repeat mobile Lighthouse on Restaurants, About, Villas and Renovation. Check the initial and median scores, LCP, FCP, Speed Index, TBT and CLS against the 126f7d1 baseline. Production performance remains unverified for this change.

## Astro 7.5.2

- Updated the framework, integrations and lockfile. Retained the Wrangler deployment workflow and disabled unused Astro sessions. See [architecture](architecture.md) for compatibility details.
- Dependabot alerts #1–#3 share one transitive dependency. An npm override scoped to SVGO pins `css-what` to 8.1.0 for SVGO 4.1.0 and its css-select 6 dependency. Both declare 7.x. Remove the override when both resolve a patched version on their own. Check with `npm ci`, `npm ls css-what`, `npm audit` and the verification suites.

## Breadcrumb and CSS follow-up

- Replaced the shared breadcrumb heading with a navigation landmark. Added checks for its accessible name, parent link, current page and heading structure.
- Reduced the Home and Privacy Bootstrap subset and isolated template-specific styles. The asset audits enforce size limits for both routes.

## Astro modernization

- Phases 1–3 cover lightweight asset selection, stable service records and homepage extraction.
- Phases 4–6 cover native controls, route CSS budgets and shared sector sections.
- Phases 7–8 cover responsive header imagery, card sizes, redirect fallback generation and documentation.
- Run `npm run verify` after each phase. The repository suite uses mocked forms and a Wrangler dry run. Check real-world performance separately after publication.

## December audit

- AUD-001 done locally. Repaired contact details, enquiry links, placeholder copy, product and service navigation, accessibility, sitemap and canonical URLs. Added regression checks to `npm run verify`.
- AUD-002 done locally. Reduced homepage styles, added responsive image options, privacy information, conversion events and static header rules. See the [audit follow-up](audit-2026-12-16.md).
- AUD-003 blocked on owner review. Confirm claims, imagery, commercial terms, data retention, unsubscribe operations and measurement provider. Headers, redirects, mobile performance and contact delivery were checked on release `9061870`.

- AUD-004 done locally. Reduced startup work on mobile, added mobile and desktop script budgets, and checked carousel, gallery and preview behavior. Release `3ac9db4` reached median mobile performance 99 and zero median blocking time across three production runs.
- AUD-005 blocked on Cloudflare. The managed JavaScript Detections script intermittently calls a deprecated storage API. The performance audit now records Chrome deprecation issues. Keep protection enabled and recheck after provider updates.

- AUD-006 live. Vector logos passed the production mobile resolution check in all three runs.
- AUD-007 done locally. Added mobile AVIF homepage slides and a first-slide preload. Recheck mobile Lighthouse on production after deployment.

## Open work

| ID          | Priority | Status      | Task                                                                                               | Dependencies / blocker                                        | Acceptance criteria                                                                                                                                                                                                                                              |
| ----------- | -------- | ----------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DOC-001     | P1       | done        | Establish the six development documents and future-session reading order.                          | —                                                             | Checked six source-backed files, 59 relative links/anchors and npm command references; Prettier and diff checks pass; application files unchanged. Full app suite not rerun for documentation.                                                                   |
| FORM-001    | P0       | done        | Restore visible newsletter/contact Turnstile and prevent tokenless submissions.                    | —                                                             | Release build and mocked browser token-body regression pass. Production widget visibly reaches Success and enables Subscribe. Worker version `96c4214d-773f-4de8-bb2b-f3b0f430e96d` deployed. No subscriber was created; provider subscription remains NEWS-002. |
| PERF-002    | P1       | done        | Reduce shared Font Awesome CSS/font transfer without changing icon appearance or accessible names. | PERF-001                                                      | Production transfer fell from 1,640 to 810 KiB on `/`, 1,085 to 271 KiB on an article and 1,119 to 289 KiB on `/contact`; all three retained zero CLS and blocking time in the repeatable mobile lab audit.                                                      |
| SEO-001     | P2       | done        | Replace legacy HTML refresh responses with HTTP redirects, preserving destinations.                | CORE-006                                                      | On 23 September, all 26 deployed legacy URL variants returned direct 301s to their exact configured destinations and every destination returned 200. Build, route, SEO and link checks also pass.                                                                |
| A11Y-001    | P2       | done        | Review contrast and keyboard/screen-reader flow on homepage, blog and contact.                     | CORE-004                                                      | The dated [accessibility review](accessibility-review.md) records the tested routes/viewports, confirmed keyboard behavior, three reproducible findings and review limitations.                                                                                  |
| A11Y-002    | P1       | done        | Correct verified text, badge and focus-indicator contrast failures.                                | A11Y-001                                                      | Focus measures 4.25:1 on white and 4.48:1 on the dark surface; affected blog text/badges measure 7.28:1–17.58:1. Production computed styles match at 390px and 1440px; build, lint, route and 95-route accessibility audits pass.                                |
| A11Y-003    | P1       | done        | Hide inactive carousel slides from assistive technology and keyboard focus.                        | A11Y-001                                                      | Production's four named homepage carousel regions expose 3/1/6/3 slides at 1440px and 1/1/2/1 at 390px; hidden slides are inert and unfocusable, and state follows navigation. The extended browser interaction audit passes.                                    |
| A11Y-004    | P2       | done        | Replace generic image alternatives with decorative or content-specific alternatives.               | A11Y-001                                                      | Production decorative homepage assets have empty alternatives; informative imagery has content-specific text and none of the original generic values remain. The strengthened audit passes all 95 routes.                                                        |
| DOC-002     | P2       | done        | Reconcile historical project descriptions without discarding migration history.                    | DOC-001                                                       | Date/correct obsolete MailChannels, global-script and teaser-only descriptions in older docs; retain migration facts and active guardrails; links remain valid.                                                                                                  |
| MAIL-001 | P1 | done | Configure contact delivery. | — | Production uses [Cloudflare Email Sending](runbook.md#contact-email-cutover) with Turnstile. Staging has no mail binding or form secrets. |
| MAIL-002 | P1 | done | Verify contact delivery and failure feedback. | MAIL-001 | Live [contact verification](runbook.md#production-contact-verification) passed. The test enquiry was closed. Mocked checks cover provider errors, timeouts and input retention after validation failure. |
| NEWS-001    | P1       | retired     | Owner retired website subscriptions. | Preserve existing data. |
| NEWS-002    | P1       | retired     | Replace signup forms with project enquiries. | Local candidate, pending release. |
| CONTENT-001 | P1       | blocked     | Obtain review of retained business claims and editorial content.                                   | Owner review pending; keep content visible                    | Owner supplies approvals/corrections for staff, projects, services, testimonials, awards/statistics and article copy; record which items were reviewed without storing private evidence.                                                                         |
| PRODUCT-001 | P2       | todo        | Resolve product scope questions.                                                                   | Owner decisions                                               | Record decisions for conversion targets, future publishing cadence, demo/shop/pricing pages and supported audiences/browsers; update PRD without inventing requirements.                                                                                         |

PERF-003 is in progress: the [latest post-commit PageSpeed report](performance-baseline.md#mobile-report-after-the-homepage-css-split-23-september-2026) scored 86 with 3.7 s LCP, 210 ms TBT and zero CLS. The smaller homepage CSS is live; its measured transfer/duration are 20.3 KiB/750 ms versus 32.2 KiB/1,350 ms for the prior layout CSS. A local follow-up inlines the existing homepage brand-font CSS to remove one 150 ms render-blocking request; build and interaction checks pass. Recheck live performance after publication; LCP remains above the 2.5 s target.

No remaining open task is marked done based only on an implementation proposal. Add smaller implementation tasks after measurement/review identifies concrete changes; wholesale script removal, a CMS and new service routing are not approved deliverables here.

## Completed implementation batch

| ID           | Status | Task / acceptance criteria checked                                                                                                                                                                                                      | Dependencies | Evidence limitations                                                                                              |
| ------------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------- |
| PERF-001     | done   | Captured three cold mobile production runs for Homepage, one article and Contact with URL/date/device/tool settings, LCP/CLS/blocking data and largest transfers; ranked follow-ups in [performance baseline](performance-baseline.md). | CORE-006     | Unthrottled lab data; no field INP or 75th-percentile Core Web Vitals. Baseline predates this batch's deployment. |
| BLOG-IMG-001 | done   | Replaced all 15 full-size post images with distinct high-resolution existing interior assets while preserving sidebar thumbnails and archive/single layouts.                                                                            | CORE-001     | Local generated image and visual checks passed; editorial image choices remain owner-reviewable.                  |
| MOTION-001   | done   | Homepage at 767px and below skips SplitType/GSAP reveal initialization and renders targets visible; desktop motion remains.                                                                                                             | PERF-001     | Built interaction assertion and 390px visual scroll check passed; production recheck awaits deployment.           |
| OPS-001      | done   | Phase 1 release safety: non-production Builds run `versions upload`; staging Worker with separate D1/R2/KV serving verified routes; `Protect main` ruleset requires `verify`, blocks force-push/deletion (admin bypass); min TLS 1.2; production `workers.dev` disabled; rollback rehearsed on staging. See [runbook](runbook.md). | —            | Live dashboard probes passed. Residual: Access is email-OTP only with MFA off (enrolment decision pending); admin direct pushes bypass the ruleset and deploy; staging has no secrets, so its forms/admin stay disabled; `workers_dev: false` takes effect on the next production deploy. |

## Verified baseline

| ID       | Status | Task / acceptance criteria checked                                                                                                | Dependencies | Evidence and limitations                                                                                                                                                                     |
| -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CORE-001 | done   | Consolidate 15 blog records; shared single layout, one Blog menu link, view toggle, matching article URLs and uniform List cards. | —            | Source inspected; prior desktop/mobile blog audit passed. Editorial approval is separate.                                                                                                    |
| CORE-002 | done   | Weekly original dates; newest-first nine-post pagination with generated routes and boundary tests.                                | CORE-001     | 15 dates checked in source; prior tests cover 9/10/18/19 boundaries; 20 Sep live checks show 9 + 6 in all three views. Future publication still requires a build.                            |
| CORE-003 | done   | Render footer social icons with accessible labels and remove Behance.                                                             | —            | Site data/footer inspected; prior audit records the change. External account ownership is not certified.                                                                                     |
| CORE-004 | done   | Add search/taxonomy navigation, focus-aware controls and responsive image generation.                                             | CORE-001     | Prior interaction/image audits passed; limited tested routes/viewports, not a complete accessibility or performance audit.                                                                   |
| CORE-005 | done   | Schema-validate collections, compose sector routes, implement form handlers and add CI/release checks.                            | —            | Source confirms 71 records/five collections; prior full verification and release build passed. Forms use mocked providers; activation is not included.                                       |
| CORE-006 | done   | Authenticate Cloudflare and verify the existing production site and bindings.                                                     | CORE-002     | 20 Sep read-only check: expected Worker/domain/KV, main routes/15 articles/archives 200, missing page 404. No new deployment; no form secrets. Legacy HTML redirects are tracked in SEO-001. |

Evidence: [implementation report](website-audit-implementation.md), [launch readiness](launch-readiness.md), and ignored local `.astro/verify-launch.log` / `.astro/cloudflare-live-verification.json`. Reports/logs describe dated checks, not continuous monitoring; ignored artifacts may be absent in another checkout. Revalidate affected behavior after changes. Session context is in [memory](memory.md).

## December 2026 release

Implemented staging smoke tests, design reporting, responsive header assets, persistent category URLs, blog recommendations, recovery verification, activity reporting and the enquiry workflow. Release checks and remaining owner decisions are in the runbook. Git publication remains manual.
