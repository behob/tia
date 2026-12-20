# Tiadecors audit and implementation plan

Repository baseline `6bf3e74`. Proposed Phases 5–9 continue the Phase 4 commit. This review covers source, recent changes, recorded operations and selected local tests. Deployment state, staff usability and live performance remain unverified in this review.

## What the audit established

- The [last documented live enquiry](runbook.md#production-contact-verification) used `6120c36`. Later commits changed retries, mobile quote paths, discovery, CRM and restoration. The [0017 rollout](runbook.md#studio-sales-migration-record) records a staging Worker older than its database. Check actual versions before assuming parity.
- Phase 4 extracted product display and image handling and extended CRM and restore checks. The commit checklist alone cannot establish staff acceptance, editor enrolment or an operational rollback rehearsal.
- On Node 24.24.0, `npm run test:forms` passed with mocks, `npm run audit:seo:source` passed for 48 routes, `npm run test:release` passed both environment fixtures and seven failure cases, and `npm run test:restore` passed synthetic D1 checks. Use standalone Node 24 for native modules. Full verification, shop integration, browser measurements and remote checks were outside this audit.

## Phase 5 — Establish a reproducible release candidate

**First engineering task.** Pin the candidate SHA and run the [CI sequence](../.github/workflows/verify.yml) with Node 24, Chromium and isolated data. Record results for verify, restore and shop against that SHA. Compare deployed Worker versions, migration ledgers and media inventories with the candidate before any authorized staging update.

- Exercise signed-out protection and staff sign-in, CRM edits, conflicting quote saves, print and studio publishing with synthetic records. Keep staging mail disabled and verify the expected 503 after checking bindings.
- Rehearse Worker rollback and forward recovery separately from a disposable D1 and media restore. Compare media checksums, receipt references and quote revisions. Pause edits during rollback.
- Record owner decisions on MFA enrolment, recovery access, main-branch bypass and private backup retention. Review the [current headers](../public/_headers) against staging form, image and admin flows before proposing header changes.

**Exit when** the candidate passes all three suites, staging matches the recorded candidate, staff confirm the workflows and the recovery log identifies a working rollback version. Assign unresolved policy decisions to the owner with explicit release impact. No automatic production rollout.

## Phase 6 — Prevent simultaneous duplicate enquiries

The [handler](../src/lib/formHandlers.ts) checks for a receipt before sending. The [API](../src/pages/api/mail.ts) writes it after acceptance. Two requests with the same reference can both pass the check. A provider timeout can also precede late acceptance.

1. First add a failing concurrency test with two valid requests, distinct mocked verification tokens and a delayed mail provider.
2. Propose an atomic D1 reservation after validation using only reference, state and timestamps. Preserve existing receipts and the recorded duplicate response. Distinguish in-flight, accepted, definite rejection and uncertain delivery.
3. Keep uncertain sends out of automatic retries. Document manual reconciliation, stale reservation handling and the availability tradeoff during D1 outages. Preserve current outage behavior unless the owner approves a change.

**Exit when** concurrent requests with healthy D1 make one provider call and produce one receipt, lead and demand increment on success. Test late acceptance, rejection, missing writes, outage and edits during submission. Preserve input and avoid false success. Use mocks only. This cannot guarantee exactly-once delivery across outages or different references.

## Phase 7 — Resolve portfolio evidence and publication gaps

Ten [portfolio fixtures](../src/content/portfolio) share “Coastal Harmony Home”. The [review backlog](tasks.md#conversion-and-content-review) also flags Titan Office Interior. A fixture match does not establish duplication on the live site.

- Start owner review during Phase 5. Compare the 34 original service and project routes against current published overrides. Record slug, disputed field, decision and review date without private evidence.
- Verify project identity, category, dimensions, dates, client permissions and photo rights. Track staff, testimonials, awards and commercial claims separately. Apply only approved corrections through the appropriate editor. Preserve pending visibility, URLs and indexing decisions.

**Exit when** every flagged item has a recorded disposition, unresolved approvals stay open, and approved edits agree across listing, detail, search, metadata, structured data and sitemap. Check all original URLs, draft exclusion and contextual Contact links.

## Phase 8 — Measure the mobile journey and fix the largest delay

The [performance history](performance-baseline.md) spans different builds. The existing performance command samples Home, an article and Contact. It does not establish current catalogue or comparison performance.

- Extend repeatable measurements to catalogue, design detail and a populated comparison. Record three comparable cold runs per route with the same data, device profile and build. Capture median LCP, its element, transfer, layout shift and blocking time.
- Fix the largest reproducible delay first. Separate connection time from image loading and script execution. Preserve actual image dimensions, crops, filters, back navigation and quantity handoff.

**Exit when** a repeat comparison demonstrates improvement without layout or interaction regressions at 390px and 1440px. Check keyboard, reduced motion and the mobile quote shortcut. Report the gap to the existing 2.5 s LCP goal separately from field results. If no repeatable bottleneck appears, retain the baseline and defer speculative changes.

## Phase 9 — Validate enquiry reporting and prioritize the next improvement

[Product targets](prd.md#success-measures-and-product-decisions) remain undecided. Existing aggregate activity and staff-entered outcomes measure different things.

- Reconcile guide starts, WhatsApp exits, accepted forms, recovered leads, manually logged conversations and won quotations against a synthetic Dubai-month dataset. Include a month boundary, a duplicate retry and a missing lead. Verify list filters leave summary totals intact.
- Agree with the studio on a qualified enquiry definition, reporting window and target. Use existing aggregates first. Keep clicks separate from conversations and label unmatched totals. Avoid inferred visitor-level funnels, personal data and new trackers.
- Review one complete reporting window with staff. Select one measurable change based on the largest supported gap and define its comparison period before implementation.

**Exit when** fixture totals match by source and date, the studio can reproduce the baseline and the next experiment has an owner, metric and review date. Leave targets TBD until agreed.

## Delivery order

Start release verification and editorial evidence gathering together. Develop the concurrency test locally while staging decisions are pending. Reapply Phase 5 checks to each subsequent release candidate. Stabilize reference counting before interpreting conversion changes. Keep live sends, deployments, Access changes and real-data restores separately authorized.
