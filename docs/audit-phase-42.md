# Tiadecors live audit and plan for Phases 43–47

28 December 2026, Dubai time. [Production](https://tiadecors.com/) served [0e9f5a4](https://github.com/behob/tia/commit/0e9f5a4f83a6c4d06e4cf7965c38e800871b8c6c) before and after the audit. Start with keyboard access and shared selections. Both affected a visitor trying to reach or resume a specific action. Search improvements can follow independently.

## 43 — Homepage keyboard navigation · High

On the [homepage](https://tiadecors.com/), focus the opening quote link and press Tab twice. At 390 × 844 and 1440 × 844 with reduced motion, the second Browse Designs link took focus while its slide had opacity zero. After Portfolio, focus reached project links starting at x = −348 and −1375 respectively. The invisible hero stop also reproduced at 390 with ordinary motion. The offscreen project sequence varied with motion.

[Slide tracking](../public/assets/js/carousels.js) checks horizontal bounds. Overlapping fade slides share bounds, and the visible project in the mobile sample was marked hidden while an offscreen duplicate remained reachable.

- Use active state for fades and actual visible slides for multi-card layouts. Synchronize after initialization, loop changes, transitions and resizing. Respect reduced motion and pause movement while a visitor uses the carousel.
- Test Tab and Shift+Tab from the first call to action through projects into services at 320, 390 and 1440 pixels with both motion settings. Every focused control must be visible, unobscured and operable. Inactive copies must stay out of the accessibility tree and tab order. Verify all five project destinations remain reachable using the keyboard.

## 44 — Resume a shared quote without restoring a dismissed board · High

Save the first three bathroom cards, then open [this shared comparison](https://tiadecors.com/shop/#compare=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2). The shared estimate was AED 49,850 for quantities 3 and 2. Open the quote and press Escape. Both dialogs closed. Mood board opened the three personal items at AED 52,950. Searching for kitchen kept the old comparison fragment. Reloading opened the bathroom comparison over the kitchen results.

- Coordinate [board](../src/lib/shop/board.ts), [quote](../src/components/sections/QuoteDrawer.astro) and [shop URL](../src/lib/shop/storefront.ts) state. On cancel, return to the originating board and restore focus, checked rows, quantities, comparison and in-page edits. Standalone quotes should return to their own trigger. Keep personal, recent and shared selections separate.
- On explicit board dismissal remove only the consumed board or comparison fragment and its quantities. Preserve filters, other navigation targets and history state. Reload and Back must not resurrect dismissed selections. A fresh shared link must still work. Test Escape, close buttons, invalid IDs and successful submission locally with mocked delivery. Never put typed notes or contact details into URLs or persistent storage.

## 45 — Search vocabulary · Medium

The [shop](https://tiadecors.com/shop/) returned these counts in the same browser session. These are diagnostic examples, not fixed inventory targets.

| Query | Matches | Comparison | Matches |
|---|---:|---|---:|
| kitchens | 0 | kitchen | 56 |
| bathrooms | 7 | bathroom | 93 |
| غرفة نوم or غرف نوم | 0 | bedroom | 232 |
| كنب | 0 | sofas | 3 |
| إضاءة | 0 | lighting | 13 |

Extend the [shared tokenizer](../src/lib/shop/catalogue.ts) with explicit variants and whole phrases. Avoid stripping every final s or discarding unmatched words. Keep narrow terms like spa bathrooms useful. Test equivalent result IDs and ranking through direct shop URLs, typing and [site search](https://tiadecors.com/search/?q=kitchens) handoff. Preserve active filters, Arabic digits, exact 01001 lookup, multiword constraints and zero results for unsupported input. Keep حمام and مطبخ working. Validate vocabulary with the studio before broader translation.

## 46 — Empty search recovery · Medium

At 390 pixels, kitchens, غرفة نوم and an invented word all showed the same three bathroom suggestions, starting with Pebble vanity. The caption described general alternatives. [Ranking](../src/lib/shop/facets.ts) fills three slots even when every score is zero. The first suggestion began at y = 750. A query combining green and an unknown word did return green designs.

- In [search recovery](../src/lib/shop/discovery.ts), offer partial matches only when a term matched. For no overlap, show relevant active filter choices or category browsing, a clear-query action and a separate reset-all action. Preserve the typed query until the visitor chooses a change. On site search distinguish zero editorial matches from catalogue availability and retain the search handoff.
- Test unknown words, partial matches, conflicting price bounds and category restrictions. Never list unrelated filler as a match or silently relax a filter. At 320 and 390 pixels make a keyboard-accessible recovery action visible without scrolling past suggested cards. Announce result changes once.

## 47 — Release checks and outcome review · Medium

Add a regression case with each fix, then extend the [production audit](../scripts/audit-outcomes.mjs) to check visible keyboard focus, comparison dismissal and reload, equivalent search results and zero-match recovery. Use fresh contexts and synthetic examples. Block writes, avoid real enquiries and keep diagnostic output free of customer content. Fail on drift in the deployed revision. Run against the release candidate and repeat on production.

Review [reporting coverage](phase-37.md) on 27 January and 26 February 2027 for the Phase 38–42 rollout, subject to complete Dubai days. Compare aggregate searches without matches, quote starts and confirmed enquiries where available. Record deployments within each period, missing data and denominators. For later fixes start a separate window on the first full day after release. Do not attribute changes to a specific fix from these totals alone.

## Baseline and limits

`npm run audit:outcomes -- 0e9f5a4f83a6c4d06e4cf7965c38e800871b8c6c` passed. All 1,543 distinct sitemap URLs remained present. The 149 sampled pages passed canonical and title checks. The other 1,394 detail pages were not individually crawled. Ten shop viewport checks and six search handoffs passed. Both reference searches found 01001.

Three fresh Chromium contexts per route, 390 × 844 touch emulation, no CPU or network throttling. Median largest contentful paint was 260 ms on Home, 816 ms on the article, 168 ms on Contact, 288 ms on filtered Shop, 312 ms on Pebble vanity and 272 ms on Luxury Skyline. Each median layout shift and long-task blocking time was zero. Cloudflare challenge scripts reported deprecated APIs. Monitor these separately. No field interaction metric or DevTools trace was available. These samples give no reason to prioritize a broad performance rewrite.

Additional browser checks allowed only same-origin GET requests. External challenges, email delivery, WhatsApp sending and physical devices were outside this test. [Owner evidence](editorial-review.md#phase-42-evidence-gaps) and the [staff session](phase-31.md) remain open. No production changes were made.
