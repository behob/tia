# Live audit after Phase 57

28 December 2026, Dubai · [Tiadecors](https://tiadecors.com/) · [a957ea8](https://github.com/behob/tia/commit/a957ea8f03d991afe84415e40b5ef64369b4f619) · [GitHub verification](https://github.com/behob/tia/actions/runs/52205918667)

**Prioritize quote accuracy.** At 320, 390 and 1440 px, a malformed shared board changed the second design from two units to seven. A valid board can also change quantities during import. Both changes reached the generated Contact and WhatsApp destinations. No request was sent. The tests used synthetic values, fresh Chromium contexts and same-origin GETs. No evidence establishes how often customers encounter these cases.

## 58 — Keep each quantity with its design · Highest

[Reproduce the duplicate](https://tiadecors.com/shop/#board=design-pebble-bathroom-vanity-01001,design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,7,2). The board, full enquiry link and WhatsApp target all show 3 and 7. [Board parsing](../src/lib/shop/board.ts) removes duplicates and invalid IDs before assigning quantities by position. With [two IDs and one quantity](https://tiadecors.com/shop/#board=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3), the board supplies 1 for Forest. [Contact](../src/components/sections/ContactForm.astro) instead flags an invalid selection but shows only the first line, leaving the visitor unable to identify the omitted design.

- Parse ordered ID and quantity pairs together before filtering, deduplication or limits. Share validation across board, comparison and Contact. Continue accepting legacy links that omit the quantity list entirely.
- Show which positions need correction. Require explicit repair or removal before copying, saving, quoting or opening WhatsApp. Preserve unrelated valid pairs, notes and the personal board. Keep server-side publication and quantity checks.
- Pass when Forest stays at 2 in the duplicate case and no conflicting Pebble quantity is chosen silently. Exercise missing, extra, repeated and malformed values, unknown IDs, 0, 1, 100, 101, and the 3-design comparison and 12-design board boundaries. Verify repaired links round-trip.

## 59 — Make board imports predictable · High

Save Pebble from [Bathroom](https://tiadecors.com/shop/category/bathroom/) and set its personal count to 5. Open [this shared selection](https://tiadecors.com/shop/#board=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2) in the same tab. Import it. At all three widths, quantities in both destinations changed from 3,2 to 5,2. The confirmation only said “Saved to your board.” Keeping an existing personal count is intended. Switching the active request without explaining the change is the problem.

- Preserve personal quantities and exclusions by default. Show conflicting counts and distinguish saving designs from changing the current quote. Offer a deliberate switch to the merged board with its updated selection and estimate.
- Test matching counts, partial and full overlap, deselected items, a full board, repeated import, cancellation, Back and unavailable storage. No partial save on overflow. A visitor staying with the shared request must still see 3,2 in the comparison, quick form, full form and both chat previews.

## 60 — Preserve enquiry edits through repair and reload · High

On [a selection with an absent design](https://tiadecors.com/contact/?designs=design-pebble-bathroom-vanity-01001,missing-item&qty=3,2), enter a note and project location, then remove unavailable designs. The note and quantity 3 survive. The location disappears from the field and Contact WhatsApp target. Separately, change [a personal enquiry](https://tiadecors.com/contact/?designs=design-pebble-bathroom-vanity-01001&qty=3&source=personal) to 4, enter a location and reload. The count returns to 3 and the location is absent. Both results repeated at all three widths.

- In [enquiry handling](../src/lib/shop/enquiry.ts), distinguish an explicit repair of the current request from opening another draft. Preserve the current brief during repair. If a matching draft already exists, let the visitor choose before replacing it. Keep intentionally separate quantity drafts isolated.
- Restore the edited selection on reload using only validated IDs, quantities and source in navigation state. Leave the saved board unchanged. Keep notes and appointments page-only. Prevent personal, recent, shared and legacy details crossing between drafts.
- Test repair, reload, Back, disabled storage, successful clearing and a failed submission. Compare the visible and collapsed fields, estimates and outgoing targets. Confirm the correct location and quantities in isolated mock delivery.

## 61 — Reconcile studio experience claims and improve counter accessibility · Medium

[Home](https://tiadecors.com/) describes 22 years. [About](https://tiadecors.com/about/) lists a 1991 start, over 26 years in its description and a 2025 retrospective celebrating 15 years. The scope of each figure is unclear. The [existing review](editorial-review.md) still requires dated evidence. Desktop axe also flagged the large “tia” backdrop in [HomeCounters](../src/components/sections/home/HomeCounters.astro) at 1.1 to 1 contrast.

- Inventory dated claims across Home, About, sector pages, metadata and structured data. Ask the owner to distinguish studio age, team experience and milestones. Keep unapproved claims pending and preserve existing copy until approved. Do not infer a founding year from a counter.
- Use one reviewed source per fact. For the backdrop, confirm whether it is decorative. If so, render it as decoration and exclude it from the accessibility tree. Otherwise make it readable. Check counters with a screen reader, reduced motion and scripts off.
- Close editorial work only with recorded evidence and owner approval. Verify generated copy and metadata agree for each approved fact. Track technical fixes separately if evidence is delayed.

## 62 — Verify the complete quote journey and release · Release gate

The current green checks allow the quantity regressions above. Extend [release journeys](../scripts/shop-admin/enquiry-release.mjs) to start with real save, share and import controls. Test both directions using actual generated links and independent expected ID–quantity pairs. Record each width and journey separately in [outcome reports](../scripts/audit-outcomes.mjs). A failure at one width should leave results for the others. Keep revision checks, first-attempt failures and privacy safeguards.

- Locally inject slow, offline and 503 lookups, malformed links and withdrawn designs. Verify priced and unpriced lines, optional notes, retries, duplicate protection and the exact mock email and D1 snapshot. No remote submissions or external chat.
- Require all new cases at 320, 390 and 1440 px, six search handoffs, feeds, sampled canonicals, keyboard focus, image visibility, signed-out protection, media, 304s and three mobile runs per route. Run the [release sequence](runbook.md#phase-57-release-checks) on staging and production, including 60 paced requests per environment. Record 5xx and fallback counts separately.
- Run technical checks for Phase 61 even if editorial approval is pending. Keep staff acceptance and the 28 January 2027 Dubai reporting review separate from release evidence.

## Passing checks and limits

The production audit started at 02:06 UTC and finished on the same revision. Four feeds contained 1,543 distinct paths. All 149 sampled canonicals, ten photo checks, three enquiry widths, six search handoffs and keyboard journeys passed. In a separate browser-only simulation, blocking the card index with a 503 showed a retry. Keyboard activation restored Bathroom and Bathroom Vanity filters at all three widths.

| Route | Median mobile LCP |
| --- | ---: |
| Home | 252 ms |
| Article | 880 ms |
| Contact | 168 ms |
| Filtered Shop | 336 ms |
| Pebble vanity | 296 ms |
| Luxury Skyline | 260 ms |

Three fresh, unthrottled Chromium runs per route at 390 × 844. Median layout shift and long-task blocking were zero throughout. Bathroom filters were ready at a median 643 ms. A separate axe scan of Home, Services, Portfolio, Pricing, Contact, filtered Shop, Pebble and Blog Grid at 320 and 1440 px found no horizontal document overflow and flagged the desktop counter backdrop. This is targeted lab coverage.

Cloudflare Worker telemetry from 02:06:00 to 02:07:40 UTC showed no HTTP 5xx or logged shop-read failures. It included 69 status-zero records, excluded from successful HTTP counts. The sample includes synthetic visits and covers only part of the audit. The original Phase 53 incident remains unexplained. No conversion, delivery or field performance conclusion follows.
