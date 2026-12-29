# Live audit after Phase 72 · Proposed Phases 73–77

29 December 2026, Dubai · [Tiadecors](https://tiadecors.com/) · production revision `9ba0731f5107bbc0af45f217edc5ce652a640465`

**Start with lost saves across tabs.** Two open tabs can each report a different board. A later save in one tab silently removes the other tab’s design from the next visit. A separate interrupted lookup can lose a shared request. Neither finding establishes the cause of the earlier 320 px import failure.

## Live checks

Chromium used disposable browser contexts, same-origin GETs, blocked service workers and reduced motion. The two-tab test shared one context per width. Revision checks matched before and after the probes. No hosted form submission, external chat, staff access, content edits or billing changes occurred.

At 16:29 UTC, D1 analytics reported 2,570,005 production and 1,236,843 staging rows read since midnight UTC. To limit additional load, this audit used targeted checks and the [existing Phase 72 release evidence](phase-72.md). It did not repeat the full release suite.

All 12 page visits below returned 200 with one H1 and no horizontal document overflow. Times are single unthrottled browser observations of the latest largest contentful paint candidate, in milliseconds. They do not measure field performance. Third-party loading, INP and full performance traces were outside this sample.

| Page                                                                                        | 320 px | 1440 px | Automated axe findings at both widths |
| ------------------------------------------------------------------------------------------- | -----: | ------: | ------------------------------------- |
| [Home](https://tiadecors.com/)                                                              |    648 |     648 | None                                  |
| [Services](https://tiadecors.com/service/)                                                  |    500 |     648 | None                                  |
| [Luxury Skyline](https://tiadecors.com/portfolio/luxury-skyline-residential/)               |    416 |     396 | None                                  |
| [Transforming Spaces](https://tiadecors.com/blog/transforming-spaces-into-dream-dwellings/) |    440 |     608 | Heading order                         |
| [Contact](https://tiadecors.com/contact/)                                                   |    524 |     620 | None                                  |
| [Bathroom](https://tiadecors.com/shop/category/bathroom/)                                   |    472 |     612 | Heading order                         |

## 73 · Preserve saved designs across tabs · High

Open Bathroom in two tabs before saving anything. Save Pebble in A, then Forest in B. A shows only Pebble and B only Forest. Reload A. Only Forest remains. Reproduced at 320 and 1440 px. [Board persistence](../src/lib/shop/board.ts) writes a whole list from page memory. Its page restoration handler does not reconcile concurrent edits.

- Apply each save, removal or import to the latest board. Handle genuinely simultaneous writes and notify other open tabs. Preserve the distinction between device-wide membership and tab-specific quantities and exclusions. Never replace an active shared quote because another tab changed.
- **Pass** when both designs survive reload in either order, deletion stays deleted, and competing imports cannot exceed 12 or silently drop items. Test two pages in one context, simultaneous edits, Back, tab-local exclusions and unavailable storage. Verify outcomes in a third fresh tab in the same context.

## 74 · Recover a shared board without losing the link · High

At 390 px, block the cards request in the test browser and open [this selection](https://tiadecors.com/shop/#board=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2). The dialog tells the visitor to close and retry. Restore networking, close the dialog and reopen the board. The fragment has been cleared and the empty personal board appears. This was an injected network interruption, not a production outage.

- Add an in-place retry to [openBoard](../src/lib/shop/board.ts). Keep the original selection, comparison mode, quantities and unrelated filters while retrying. Keep intentional dismissal and history cleanup. Distinguish temporary errors from confirmed withdrawal.
- **Pass** when timeout, 503, malformed response and offline recovery restore Pebble × 3 and Forest × 2 without reopening the original link. Disable unverified handoffs, announce progress, preserve focus and ignore late responses after cancel or replacement. Exercise both board and comparison at 320, 390 and 1440 px.

## 75 · Reduce repeated product downloads · Medium

At 320 px, [compare Pebble and Forest](https://tiadecors.com/shop/#compare=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2). Changing Pebble from 3 to 4, 5 and 6 triggered six additional successful item responses, two per edit. The final total was correct at AED 70,700. [Board updates](../src/lib/shop/board.ts) restart [specification loading](../src/lib/shop/compare.ts) even when only counts change.

At 390 px visit [Pebble](https://tiadecors.com/shop/p/design-pebble-bathroom-vanity-01001/) then [Forest](https://tiadecors.com/shop/p/design-forest-powder-room-02001/) and scroll to the description. [Recently viewed](../src/components/sections/RecentDesigns.astro) fetched a 383,801-byte decoded catalogue in 285 ms to display one previous design. The first detail visit made no such request.

- Recalculate quantity-only totals from the current comparison. Refresh specifications on relevant selection or publication changes. For recent designs, use a bounded published-card lookup for at most 11 prior IDs when no grid index is available. Keep the Phase 72 quote payload small.
- **Pass** with zero extra item requests for the three quantity edits and no full catalogue download solely for the recent rail. Measure bytes, D1 reads and requests against the same journeys. Check order, history clearing, withdrawal, repricing, unknown prices and rapid edits. Quote validation must remain independent.

## 76 · Restore the article and category heading hierarchy · Medium

The article goes from H1 to an H3 for “Turn a wish list into a design brief”. Bathroom goes from H1 directly to H3 product titles. The [existing browser check](../scripts/shop-admin/page-structure.mjs) visits a filtered shop page but misses the category template and individual articles.

- Review [article sections and conclusion](../src/layouts/BlogSingleLayout.astro) and [product cards](../src/components/cards/ProductCard.astro) in context. Use H2 for top-level sections or a meaningful intermediate list heading. Preserve the appearance and correct nesting where cards already sit under H2.
- **Pass** when both routes pass heading-order checks at 320 and 1440 px, with and without JavaScript. Check the rendered heading outline, shared card contexts, keyboard navigation, overflow and visual regressions. Keep all wording and commercial claims unchanged.

## 77 · Diagnose intermittent imports and verify release

The Phase 72 production import failed once at 320 px. Five targeted repeats then passed. This audit added four successful runs at 320, 390, 1440 and 320 px, including mobile touch emulation at 320 px. They took 5.16–5.50 seconds each with no same-origin HTTP errors observed. Each recorded three full card responses, two item responses and two selection responses. The first failure remains unexplained.

- Add named checkpoints to [the import journey](../scripts/shop-admin/selection-release.mjs) before implementing 73. Record width, elapsed time, failure class, response status counts and last completed step. Exclude IDs, URLs, user text and raw browser exceptions. Prove with local injected faults that each failed step is identifiable and the next width still runs.
- Run 73 and 74 first. Exercise 75 with the same recovery scenarios. Phase 76 can proceed independently. Before promotion follow the [release checks](runbook.md#phase-72-release-checks), including D1 capacity, pinned staging and production revisions, CI, smoke, accessibility, outcome and availability checks. Preserve first-attempt reports and separate any focused retries. Compare equivalent windows and keep incomplete Dubai reporting periods out of conversion conclusions.

Owner approval work, pricing changes, new paid services and staff acceptance are excluded.
