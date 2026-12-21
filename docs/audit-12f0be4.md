# Tiadecors improvement plan

Repository review of `12f0be4` on 21 December 2026. This updates the sequence in the [earlier plan](next-five-phases.md). Estimates are proposed engineering days for one developer, excluding owner review and observation time.

## Phase 5 and 6 closeout · first priority · 1–2 days

The [release evidence](phase-5-verification.md) covers an older candidate. [Memory](memory.md) records migration 0018 and a staging deployment but also retains older environment notes. A migration ledger alone cannot confirm which Worker handles requests.

1. Pin a candidate and capture clean Node 24 [CI](../.github/workflows/verify.yml) results. Give the [concurrency test](../scripts/test-form-concurrency.mjs) a bounded wait and diagnostics for migration setup, provider entry and teardown if the stall reproduces. Require one mocked send, receipt and lead on overlapping retries.
2. Compare deployed versions and migration names against the candidate. Verify the receipt trigger, signed-out denial, staff quotation conflict and print flow, and disabled staging mail. Rehearse rollback and media recovery on disposable data. Record environment, SHA, date and outstanding approvals in one release record.
3. Keep the existing [reservation](../src/lib/formReservations.ts). The [handler](../src/lib/formHandlers.ts) continues to send if D1 cannot establish prior state. Test that outage separately and have the studio confirm the availability tradeoff and rehearse [inbox reconciliation](runbook.md#retry-reconciliation). Never automatically replay uncertain sends.

**Exit** when the pinned suites pass and operational evidence is recorded. Keep unverified environments explicitly open.

## Phase 7 · portfolio accuracy · 2–3 days

Start owner review alongside closeout. Ten source records share “Coastal Harmony Home”. Compare the published editor values with those records before changing anything. Resolve project identity, image permissions and the Titan Office category with the studio. Keep unresolved claims pending and preserve URLs.

**Exit** when each flagged record has a documented decision or named outstanding reviewer. Verify approved changes across all 34 original routes, listings, search, metadata and structured data. Keep publication approval separate from technical checks.

## Phase 8 · mobile discovery and quotes · 3–5 days

The [performance audit](../scripts/audit-performance.mjs) samples home, article and contact. It misses catalogue browsing and the handoff to a quote. Add a filtered catalogue, priced detail and gallery-heavy project to the sample. Record three comparable mobile runs per route, median LCP, CLS, transferred bytes and the slowest resource. Fix the largest repeatable delay first.

**Exit** with before and after results against the existing 2.5 s LCP goal. Verify back navigation, quantity, contact context, keyboard focus and reduced motion at 390 and 1440 px. Keep lab and field results separate.

## Phase 9 · reporting accuracy · 2–3 days plus one reporting window

Build a synthetic Dubai month-end fixture covering a retry, missing lead recovery, WhatsApp click without conversation, logged conversation and revised won quote. Compare dashboard totals with independently calculated counts and AED values before and after filtering.

**Exit** when retries and recoveries count once, clicks stay separate from leads and revisions do not inflate revenue. Agree a qualified enquiry definition with staff and baseline one full window before choosing a conversion experiment.

## Phase 10 · restore compatibility · 1 day before migration 0019

The [restore verifier](../scripts/shop-admin/restore.mjs) accepts versions above 0018 but checks ledger continuity only through 0018. A future snapshot could pass without checks for its newer schema. Derive required migration names from the tracked files and report unsupported newer versions explicitly.

**Exit** when valid 0017 and 0018 fixtures pass, missing or renamed migrations and unsupported future versions fail clearly, and CI requires a restore fixture for each new schema.

## Local evidence

The [subsequent Phase 5–6 recheck](phase-5-verification.md) supersedes the original test status below.

Node 24.21.0 with installed dependencies. Lint, design search, release fixtures, synthetic restore and source SEO (48 routes) passed. Mocked form cases reported success. The combined form suite did not return a confirmed concurrency result during review. Wrangler also reported a local log permission error on the first run.

No full build, complete verification, shop integration, browser measurements, remote inspection, deployment or real email delivery in this review.
