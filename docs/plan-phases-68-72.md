# Phases 68–72 · Catalogue reliability and enquiry recovery

Proposal for 29 December 2026, based on [Phase 67 release evidence](tasks.md#phase-67-release-evidence) and source review at `2780cf4`. No new hosted audit was run for this plan.

## Why start here

Seven production 503 responses on 28 December coincided with database errors. Both catalogues recovered before deployment. The cause remains unconfirmed. During the next release, staging and production together recorded **1,534,122 D1 rows read** across their respective test windows. Those windows include unrelated activity. They cannot establish the cost of one audit.

Phase 67 passed all 32 release stages and 60 availability requests in each environment. Preserve that coverage while making routine checks cheaper and keeping visitors' work safe when the catalogue is unavailable. Pricing, editorial approvals, paid plan changes and staff acceptance are outside this batch.

## 68 · Measure database use before changing queries

**First engineering task.** Use the existing [isolated shop fixtures](../scripts/shop-admin/test.mjs) to measure rows read, SQL duration, response bytes and request counts for a fixed set of journeys. Include shop entry, category pagination, an article with automatic recommendations, product detail, directory, sitemap and Contact with 1, 3 and 12 designs. Run each cold and with a matching ETag where supported. Record fixture size, revision and three-run medians.

- Separate local measurements from hosted D1 analytics. Distinguish staging and production, then sum account usage for the same UTC day. Record unavailable measurements explicitly.
- Before another full hosted run, check remaining capacity against the verified account allowance and expected test demand. If unknown or tight, run local checks first and report outstanding live coverage. Preserve first failures and avoid automatic full reruns.
- **Exit** when the baseline identifies the top three read costs, a repeatable command reproduces the comparison, and simulated daily limits, timeouts and generic database failures appear separately without private values.

## 69 · Fetch only the designs needed for a quote

[Enquiry validation](../src/lib/shop/enquiry.ts) calls [loadCards](../src/lib/shop/cards.ts), which requests the entire published index. On a fresh Contact page, use one bounded lookup for the selected IDs. Preserve full catalogue search and reuse already loaded data when appropriate. Keep quantities and personal fields out of lookup requests.

- Validate up to 12 unique IDs on the server. Return only published card fields, preserve request order and distinguish missing designs from failed lookups. Retain independent server validation at submission.
- **Exit** when fresh Contact requests for 1, 3 and 12 designs avoid the full index and each reads fewer rows and transfers fewer bytes than its Phase 68 baseline. Verify mixed availability, stale responses, repricing, zero and unknown prices, reload, repair and both WhatsApp destinations at 320, 390 and 1440 px. No private fields in logs or shared links.

## 70 · Reduce repeated category and related-design reads

[Category pages](../src/lib/shop/category-page.ts) resolve taxonomy and landing records before checking the ETag. [Automatic article recommendations](../src/lib/shop/related-designs.ts) also call the grouped [taxonomy query](../src/lib/shop/public-rows.ts). Start with the larger measured cost. Compare query plans and existing indexes before proposing new storage.

- Reuse public derived data only when its revision covers every relevant change. Verify edits to aliases and landing metadata as well as product publication, price, category and order. Keep canonical redirects, missing pages and invalid pagination ahead of any inappropriate 304 response.
- **Exit** when the chosen path measurably reduces repeat reads, cold performance stays within baseline variability and publication tests prove that withdrawn items disappear immediately. Compare counts, price ranges, recommendations and sitemap URLs. Defer any migration until a measured benefit and rollback plan exist.

## 71 · Protect the enquiry during an outage

Build on the existing retry and repair controls. Inject a timeout, 503, malformed response and recovery in isolated browser tests. Verify that visitors can distinguish a temporary failure from a design that has been withdrawn. Offer a general studio contact route without implying that a quote was received.

- Preserve the active draft through retries. Keep unverified quote actions disabled. Announce progress and recovery, keep keyboard focus predictable and prevent older responses from overwriting a newer selection.
- **Exit** when both forms pass offline-to-online recovery, a quantity change during lookup, disabled storage, failed mock delivery and retry. Verify one accepted request, accurate lines and no leaked notes or appointment. Keep the existing page-only privacy boundary.

## 72 · Release and compare

Run 68 first. Work on 69 and 70 independently against the baseline, then exercise both in 71. Use the [release sequence](runbook.md#phase-67-release-checks) for a pinned candidate. Compare the same fixtures before and after, including the cost of the checks themselves.

- Require successful candidate CI, staging smoke, all existing outcome stages plus new journeys, accessibility checks and 60 valid availability responses before promotion. Repeat on production and verify main CI and the public revision. Stop promotion on a failed check. Keep prior Worker and revision details for rollback.
- Record rows read, bytes, latency, fallback responses and 5xx separately. Retain original evidence if a retry succeeds. Report incomplete coverage explicitly. Do not infer a resolved incident from a clean run.
- Review [Dubai reporting periods](phase-47.md) separately. For Phase 67, if continuous coverage began on 30 December, review 30 December–28 January on 29 January 2027 and compare with 29 January–27 February on 28 February. Document intervening releases and missing days. Keep chat clicks separate from accepted requests.
