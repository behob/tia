# Live audit after Phase 77 and proposed Phases 78–82

30 December 2026 · 00:19–00:24 UTC · [Tiadecors](https://tiadecors.com/) · [f4f4fe2](https://github.com/behob/tia/commit/f4f4fe2cf1c55d764a38ae255d2ee7b1580a6452)

**Start with history clearing and comparison accuracy.** A second open tab can still display designs after history is cleared. A separate simulated price change exposed two different estimates in one comparison. The next three phases address shop layout movement, keyboard focus and reduced motion. All five are proposed engineering work. Owner sign-off, commercial decisions, new paid services and staff workflows are excluded.

## Evidence and limits

Each audit batch checked the live revision before and after. Disposable Chromium contexts allowed only same-origin GETs, blocked service workers and used reduced motion except for the comparison of motion preferences. No forms were submitted, messages sent, admin pages accessed or hosted data changed. Price, 404 and network interruptions below were browser-only tests. No actual price change or production outage was observed.

All 26 baseline visits returned HTTP 200 with one H1, no horizontal document overflow, no observed first-party HTTP errors and no uncaught page errors. Automated axe checks used WCAG 2 A/AA, 2.1 AA and 2.2 AA tags. One initial contrast finding appeared on desktop Villas. Additional scrolled checks found another issue. Automated checks do not establish full accessibility.

| Live page                                                                                   | 320 px LCP (ms) | 1440 px LCP (ms) |
| ------------------------------------------------------------------------------------------- | --------------: | ---------------: |
| [Home](https://tiadecors.com/)                                                              |             272 |              308 |
| [About](https://tiadecors.com/about/)                                                       |             152 |              200 |
| [Services](https://tiadecors.com/service/)                                                  |             332 |              324 |
| [Portfolio](https://tiadecors.com/portfolio/)                                               |             296 |              360 |
| [Luxury Skyline](https://tiadecors.com/portfolio/luxury-skyline-residential/)               |             264 |              296 |
| [Villas](https://tiadecors.com/spaces/villas/)                                              |             788 |              328 |
| [Transforming Spaces](https://tiadecors.com/blog/transforming-spaces-into-dream-dwellings/) |             848 |              484 |
| [FAQ](https://tiadecors.com/faq/)                                                           |             176 |              180 |
| [Pricing](https://tiadecors.com/pricing/)                                                   |             176 |              188 |
| [Contact](https://tiadecors.com/contact/)                                                   |             176 |              248 |
| [Bathroom category](https://tiadecors.com/shop/category/bathroom/)                          |             532 |              592 |
| [Pebble](https://tiadecors.com/shop/p/design-pebble-bathroom-vanity-01001/)                 |             296 |              276 |
| [Filtered shop](https://tiadecors.com/shop/?category=Bathroom)                              |             440 |              336 |

Single unthrottled lab observations at 900 px height, sampled 850 ms after load and font readiness. LCP is the latest observed candidate. Layout-shift values below sum entries without recent input in the short observation window. No field vitals, INP, full DevTools trace, third-party behavior or complete Dubai reporting period were available. Raw probe logs are local under `.astro/live77-*`. See [Phase 77 verification](phase-77.md) for the separate release results.

### What still works

At 320 and 1440 px simultaneous saves plus a third save survived reload. After one blocked catalogue request, retry received focus, Contact stayed hidden and keyboard retry restored the [shared comparison](https://tiadecors.com/shop/#compare=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2) with quantities 3 and 2. Changing the first quantity to 4, 5 and 6 made zero extra catalogue requests and produced AED 70,700 with the real prices. The comparison and quote dialogs fit their viewports. The article and Bathroom category passed the sampled heading checks.

## 78 · Clear recently viewed designs across tabs · High

**Observed.** Visit Pebble then [Forest](https://tiadecors.com/shop/p/design-forest-powder-room-02001/) in tab A and scroll to the recent rail. Open Bathroom in tab B and clear history there. At both widths the storage entry was gone, yet A still showed the rail and history button. Opening that button displayed both designs. The rail fetched 139 decoded bytes for one tile. The stale dialog fetched a 383,801-byte card index.

**Change.** Reconcile the recent list on storage changes, tab restoration and before opening it. Invalidate in-flight responses, clear the rail and dismiss only the affected history dialog. Preserve saved membership, filters and open shared requests. Inspect [board handling](../src/lib/shop/board.ts), [recent tiles](../src/components/sections/RecentDesigns.astro) and [card loading](../src/lib/shop/cards.ts). Reuse an existing index or a bounded published-card lookup for a valid history dialog, which can contain 12 designs including the current one. Keep the rail limit of 11 and the independent quote lookup.

**Pass when** clearing in either tab removes stale links and controls from both, including after Back and a delayed response. No history-only full index request on a detail page. Test storage denial, a fresh view after clearing, withdrawal, ordering, preserved saves and focus return. Measure payload and D1 reads for 1 and 12 entries.

## 79 · Reconcile comparison prices and availability · High

**Injected scenario.** At 390 and 1440 px the live grid priced Pebble at AED 6,950. Substituting AED 100 only in its item response made the comparison show AED 300 + AED 29,000 while the board still displayed AED 49,850. At quantity 6 it showed AED 600 + AED 29,000 against AED 70,700. Returning an item 404 instead left quote, chat, Contact, copy and import controls available. No handoff was sent. This establishes a client consistency risk, not an incorrect submitted quote.

**Change.** [Comparison rows](../src/lib/shop/compare.ts) use item responses while [totals and handoffs](../src/lib/shop/board.ts) use older cards. Reconcile the selected IDs, price and publication state before presenting a total. Distinguish missing specifications from unverified or withdrawn products. On conflict, use a fresh bounded availability check, explain changes and offer retry or explicit repair. Preserve quantities, exclusions and drafts. Keep [enquiry validation](../src/lib/shop/enquiry.ts) independent.

**Pass when** the fixture produces AED 29,300 then AED 29,600 consistently or suppresses the estimate pending verification. A confirmed withdrawal cannot be handed off as available. Exercise 404, 503, null and zero prices, reordered responses, rapid edits and closing during refresh. Retain zero item requests for quantity-only edits and test both quote paths without sending.

## 80 · Stabilize the filtered shop during loading · High

**Observed.** Three fresh visits per width to the Bathroom filter produced median shift sums of 0.614 at 320 px, 0.623 at 390 px and 0.204 at 1440 px in resized desktop Chromium. At 1440 px the browsing section moved from y=399 to 474. At 390 × 844 the results moved from y=1,587 to 407 to 498 in both desktop and mobile emulation. Three mobile-emulated runs per motion setting reported zero shift despite that measured movement. Resized desktop medians were 0.600 for both motion settings. The initial 320 px visit recorded only 0.062, illustrating the timing sensitivity.

**Change.** [Shop markup](../src/pages/shop.astro) initially places the filter sidebar above results. [Storefront setup](../src/lib/shop/storefront.ts) moves it into the drawer at narrow widths and later reveals more controls. Reserve the intended toolbar space and establish the responsive shell before the first enhanced paint. Preserve useful server-rendered results and accessible filters without scripts.

**Pass when** five cold runs per profile have median shift sum at or below 0.10 and the results area moves at most 16 px between its first visible frame and filter readiness without user input. These are proposed project budgets. Record frame positions alongside [existing performance measurements](../scripts/audit-performance.mjs). Test 320, 390, 850, 851 and 1440 px, mobile emulation, delayed and failed fetches, Back and no JavaScript. Keep the first results visible and correct.

## 81 · Keep keyboard focus through board changes · Medium

**Observed.** With two saved designs, open the personal board in A and focus a quantity selector set to 5. Save a third design in B. At 320 and 1440 px the value survived, but focus moved from the select to the document body. [The board](../src/lib/shop/board.ts) replaces all rows during reconciliation.

**Change.** Update rows by stable design ID or restore the same control after rendering. If it disappears, choose the next or previous row, then a visible dialog control. Announce the changed count without stealing focus. Preserve scroll position, exclusions, comparison state and the active shared or stacked quote dialog.

**Pass when** keyboard tests at 320, 390 and 1440 px retain the same design and control through an unrelated addition or removal. Remove the focused item and the last item, then verify predictable focus, Tab, Shift+Tab and Escape. Repeat with a delayed write lock and navigation using [the existing two-tab suite](../scripts/shop-admin/board-changes.mjs).

## 82 · Respect reduced motion and improve sector readability · Medium

**Observed.** On Villas with reduced motion, the visible article carousel advanced from index 0 to 1 to 2 over 7.4 seconds at 320 and 390 px. All slides lacked inert or aria-hidden state and the carousel had no buttons. At 1440 px all three cards fit and the carousel was locked. The [article wrapper](../src/components/sections/sectors/shared/SectorArticleList.astro) misses the selectors used by [the autoplay stop handler](../public/assets/js/carousels.js). After scrolling, axe measured 2.41:1 for the 12 px progress text on white at all three widths. The desktop [TIA wordmark](../src/components/sections/sectors/shared/SectorSkills.astro) measured 1.1:1. Review its decorative role separately.

**Change.** Configure motion at initialization and on preference changes. Keep every article reachable without swiping, prevent focus on offscreen content and provide pause or manual controls when needed. Improve the visible [scroll indicator](../src/components/ui/SiteControls.astro) while retaining its accessible button name. Treat purely decorative lettering consistently in markup and visual review.

**Pass when** the visible carousel remains stationary for ten seconds with reduced motion, including after a live preference change. Verify keyboard access to all three articles, touch navigation, desktop fit, progress text contrast of at least 4.5:1 and scrolled axe checks. Cover the eight sector pages at 320, 390 and 1440 px.

## Delivery order and release evidence

Start 78 and 79 with separate failing fixtures. Reuse the cross-tab setup for 81. Phase 80 can proceed independently. Finish with 82 and repeat the complete baseline on the same candidate. Follow the [release runbook](runbook.md#phase-77-release-checks), compare D1 usage before both hosted windows, retain first attempts and pin staging and production to the same revision. Keep injected failures local and historical release results separate from new evidence. No migration or service purchase is proposed.
