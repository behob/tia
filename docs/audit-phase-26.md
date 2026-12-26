# Tiadecors audit and proposed Phases 27–31

26 December 2026 · Reviewed commit `4fe7c7c` · Planning only

Subsequent work is tracked in [Phases 27 and 28](tasks.md#phases-27-and-28) and [Phases 29 and 30](tasks.md#phases-29-and-30). The findings below describe the original audit.

**Start with reporting and regression coverage.** The sector and project links are live. The studio can now ask which sectors generate enquiries, but the current report groups all eight together. Fix that limitation before choosing a sector to redesign. Run the owner review independently.

## Evidence

| Check            | Result                                                                                                                                                                                                                   | Implication                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Public revision  | The full SHA from [production](https://tiadecors.com/revision.txt) matched local HEAD.                                                                                                                                   | Confirms the served revision at inspection time. CI status and staging parity were outside this check.      |
| Public HTML      | Home, eight sectors and 17 project URLs each returned one H1 and at least one topic-based Contact link. Every project contained both outcome and design-ideas anchors.                                                   | Preserve the existing paths. These checks cover markup only.                                                |
| Project identity | 17 distinct HTML titles, meta descriptions and canonical URLs, but eight distinct H1s. Six commercial and four hospitality pages say “Coastal Harmony Home”.                                                             | Visitors opening several projects may struggle to tell them apart. Separate assignments remain unconfirmed. |
| Article images   | All 27 article thumbnails on Home and sectors included responsive source sets. The [Worker](../src/worker.ts) removes the source set and sizes when the editorial cover differs from its compiled slot.                  | The current sample looks healthy. Measure replacement and reordering before investing in image processing.  |
| Local checks     | Passed `npm run` targets `audit:review`, `audit:seo:source`, `test:design-search`, `test:visual-routes`, `test:release` and `lint`. Source SEO covered 48 routes. The review register has 71 entries and zero approvals. | The visual test checks file resolution. It does not render pages.                                           |

No fresh build, full verification, browser walkthrough, performance runs, private reports, staff trials or live submissions were part of this audit. Traffic volumes, conversion improvements and mobile speed remain unmeasured here.

## Phase 27 — Establish a reliable discovery baseline

**First deliverable.** Give the studio a report for the last 30 completed Dubai dates and the preceding 30. Retain the current live view. The [report](../src/components/sections/ConversionReport.astro) includes today, and [entry classification](../src/lib/entryPages.ts) folds sectors into `/spaces/*` and projects into `/portfolio/*`. The legacy project path falls into Other.

- Use the eight known sector paths and the original project paths as explicit aggregate keys. Keep unknown paths grouped. Retain previous wildcard totals separately and mark the first date of detailed coverage. Never backfill by guessing.
- Show visits, starts, exits, confirmations and WhatsApp clicks with raw counts. Keep staff conversations, confirmed or won leads and quoted values in their own report. Landing-page events cannot establish which button caused a sale.
- Test [report calculations](../src/lib/shop/outcomes.ts) at Dubai midnight, month boundaries and partial coverage. Verify that unknown paths, query text and visitor identifiers never become report keys. Distinguish missing data from observed zero.

**Exit when** fixed-clock fixtures reconcile each period to its daily rows, exclude today and retain historical totals. Record the first complete baseline when available. Continue technical work while data accumulates.

## Phase 28 — Protect the enquiry journey

The [interaction suite](../scripts/audit-interactions.mjs) calls [project checks](../scripts/project-check.mjs) with defaults of 390 and 1440 px. [Sector checks](../scripts/sector-check.mjs) include 320 and 768 px too. The four-width Phase 26 project check is only partly repeated in CI.

- Run all 17 projects at all four widths. Check the eight sector openings too. Follow a sector → project → Contact journey and a project → category → design → quote journey. Verify the expected source at each handoff, including the legacy route.
- Exercise keyboard, touch, long titles, back navigation and retained input after mocked provider failure. Check that retrying the same reference cannot send twice with healthy D1.

**Exit when** all 68 project and 32 sector viewport cases pass with no horizontal overflow, actionable links and correct prefills. Keep the [CI job](../.github/workflows/verify.yml) within its 20-minute limit or split browser work into parallel jobs. No real mail.

## Phase 29 — Improve recovery from empty searches

The [storefront](../src/lib/shop/storefront.ts) counts results at submission or opening a design. Suggestions can arrive afterwards. [Same-tab confirmation tracking](../src/components/ui/SiteControls.astro) also includes general enquiries. The existing ratio cannot tell the studio how often visitors remained stuck.

- Preserve the existing measure. Add separate aggregate counts for initially empty submissions, later matches under unchanged filters and openings from alternatives. Ignore stale responses and avoid double counting on rerender. Keep search text out of reporting.
- Test a delayed match, no match, timeout, changed query, explicit sort and combined AED, category and appearance constraints. Offer a clear way to remove one restrictive filter while retaining the others.

**Exit when** each fixture produces the expected counts and no suggestion violates active constraints. Compare completed periods using empty submissions as the recovery denominator. Report sample sizes and defer a rollout judgment if evidence is sparse.

## Phase 30 — Measure editorial image changes

Use a local editorial fixture to replace a cover and reorder posts across Home and every sector layout. Capture requested image bytes, decoded dimensions, crop, alt text and destination at 390 and 1440 px. Repeat the six-route [mobile audit](../scripts/audit-performance.mjs) three times per route on the same revision and network profile.

**Exit when** the unchanged 27 thumbnails still use responsive sources and edited cards show the correct article. If reordering increases transfer, first reuse compiled variants by exact source across slots with appropriate sizes. Only add uploaded-image variants if measured savings justify the storage and publication work. Record before and after medians or close with evidence that no change is warranted.

## Phase 31 — Validate studio follow-up

Use synthetic leads in an isolated environment. Have staff reconcile a missing lead, resolve a stale quotation edit, log a WhatsApp conversation and find overdue work. Record completion, time, errors and any help needed. Rehearse recovery from a synthetic backup using the [runbook](runbook.md).

**Exit when** staff can finish each task unaided, recovery creates one lead without resending, saved quote revisions survive and restored reports reconcile. Keep staff acceptance open until observed.

## Owner review can start now

Keep all 17 projects visible and pending. Use the [worksheet](phase-26.md) to group C1–C6 and H1–H4 by real assignment, verify R4's classification and confirm R2's photo. Obtain evidence and rights before changing public claims. Preserve URLs even if several pages represent one job. No engineering phase depends on approving a case study.
