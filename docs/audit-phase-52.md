# Live audit after Phase 52

28 December 2026, Dubai. [Production](https://tiadecors.com/) served [6d58498](https://github.com/behob/tia/commit/6d584983ddec91557a990636717489e2337008a3) at both revision checks. [Release evidence](phase-52.md) covers the earlier deployment. This audit used same-origin GETs, isolated browser sessions and aggregate Cloudflare telemetry. No enquiry, external chat or data change was made.

**Priorities.** Investigate shop availability first. The enquiry fixes can proceed in parallel. A visitor can currently see contradictory prices or unknowingly reuse project details. Keep the existing publication checks and retry protections intact.

## 53 — Identify and reduce shop failures · Highest

The unmodified release audit stopped on HTTP 503 at [Bathroom vanity](https://tiadecors.com/shop/category/bathroom/bathroom-vanity/). In a separate sample from Dubai, six rounds across ten public routes, at least 1.4 seconds between requests, 59 of 60 returned 200. The [Bathroom category](https://tiadecors.com/shop/category/bathroom/) returned the application's temporary unavailability message once. The vanity subcategory succeeded six times. A 200 alone cannot establish that every listing was complete.

Cloudflare Worker telemetry for `tia`, 00:55–01:09 UTC, grouped by response status and then by route family, recorded 23 HTTP 503s.

| Route family | 503 responses |
| --- | ---: |
| Shop category and subcategory pages | 11 |
| Catalogue API | 8 |
| Product detail | 2 |
| Shop sitemap | 2 |

The narrower 00:56–01:04 interval contained 16 of these responses. All 16 had Worker outcome `ok`, so exception counts alone miss this failure. No 503s appeared during 00:00–00:53, a much lighter window. These samples include automated traffic and differ in route mix. They cannot establish affected visitor counts, rollout causality or a D1 outage.

- Instrument the catch paths in [category loading](../src/lib/shop/category-page.ts), [detail](../src/pages/shop/p/[id].astro), [catalogue](../src/pages/api/shop/[file].ts), [shop](../src/pages/shop.astro) and [sitemap](../src/pages/shop-sitemap.xml.ts). Record route family, operation, duration, release and a bounded error category. Count 200 responses that used fallback data separately. Exclude URLs, IDs, query values, request bodies, raw exceptions and customer data.
- Compare operation failures with D1 errors, duration and rows read by time and region. Reproduce with local fault injection and staging. Check [shared database reads](../src/lib/shop/public-rows.ts), initialization and mapping independently. Choose the fix from observed failures. Restrict any retry to a confirmed transient, idempotent read with a time limit. Keep writes and email delivery outside this policy.
- Accept when injected faults identify the failing operation, unpublished designs stay private, the next healthy read works and conditional requests still return 304. Repeat the paced sample and unchanged release audit without harness retries. Track ongoing production 5xx and fallback counts separately.

## 54 — Give visitors a recovery path · High

Four of six site-to-shop searches completed in fresh mobile sessions. Two 503s occurred during the six journeys. One of three filtered shop performance visits reported unavailable filters. In a separate controlled test at 320 px, blocking only the card index on [a filtered search](https://tiadecors.com/shop/?q=pebble+bathroom+vanity) left the query visible and a status message, with no inline retry. [Storefront recovery](../src/lib/shop/storefront.ts) currently directs visitors to reload.

- Offer a keyboard-accessible retry that preserves URL, search, filters, sort, saved quantities and focus. Distinguish the initial server grid from verified matches. Announce pending, failed and restored states. Provide a contact route on unavailable category and detail pages while retaining HTTP 503 and no-store. Keep genuine missing items at 404.
- In [Contact](../src/components/sections/ContactForm.astro), mismatched design and quantity lists set a permanent validation error with no repair action in the selection panel. A syntactically valid absent design showed a warning but stayed in the WhatsApp target. Provide remove, return to board and start over actions. Preserve valid lines and typed notes. Distinguish a failed lookup from confirmed removal.
- Test offline, slow, 503, recovery, invalid links and withdrawn designs. Prevent duplicate controls, stale matches and unconfirmed lines in outbound requests. Do not silently discard selections.

## 55 — Keep one authoritative quote summary · High

**Reproduce at 390 and 1440 px.** In the full enquiry for the [two-design comparison](https://tiadecors.com/shop/#compare=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2), append a note to the prefilled message. Change the second quantity from two to four. Structured quantities update to 3 and 4 and the visible estimate changes. The message still says two and AED 49,850. [The mail handler](../src/lib/formHandlers.ts) includes both the verified lines and the message. Earlier tests replaced the entire message and missed this case.

- Separate generated references, quantities, prices and board links from editable notes in [both forms](../src/lib/shop/enquiry.ts). Preserve useful context for general, studio and single-design requests. Make optional notes explicit for structured selections. Keep meaningful validation for general enquiries. Never rewrite the visitor's own prose.
- Test appending, prepending, replacing and clearing notes before quantity changes. Include unpriced items and returns to the original quantities. Verify the visible summary, preview, mock email and stored lines agree. No obsolete system-generated count, estimate or link should survive. Retain duplicate protection.

## 56 — Separate personal and shared full enquiries · High

**Reproduce at 390 and 1440 px.** Save a design, copy the board link and open Full enquiry form. Supply an optional project location. In the same tab open the shared link with identical IDs and quantities, then open Full enquiry form again. The earlier location returns and is included in the Contact WhatsApp target. This is same-tab reuse. The shared link itself contained no location and no cross-user exposure was observed.

- [Board handoff](../src/lib/shop/board.ts) sends the same full-form destination for both origins. [Contact](../src/components/sections/ContactForm.astro) treats both as `contact-board`. Carry a validated, non-sensitive source distinction for personal, shared and recent selections into the draft key. Treat older links as a separate neutral source. Keep private details, appointment and notes out of URLs. Never use the source flag for authorization.
- Test personal → shared → personal and the reverse with identical selection and counts, including reload, Back and disabled storage. Only the matching draft should resume. Check collapsed details, actual form fields and both WhatsApp targets. Preserve the board when clearing a draft. Update the privacy page to describe stored quantities and price snapshots.

## 57 — Make release evidence survive partial failures · Release gate

The [current audit](../scripts/audit-outcomes.mjs) stopped at the first failed canonical fetch, skipping browser checks and the final report. Independent checks still found both regressions above.

- Save an aggregate result per stage with pass, fail or skipped, and verify the revision at the end even on error. Stop comparisons if the revision changes. Run independent checks after a route failure. Preserve a failing exit code and separate diagnostic retries from the first attempt.
- Add the Phase 53–56 scenarios to isolated tests as each change lands. Repeat safe journeys at 320, 390 and 1440 px with fresh contexts, same-origin GETs and no external chat. Test actual submission and retry only with isolated D1 and mock delivery. Include an injected 503 that must fail the gate while unrelated checks still report.
- Confirm feeds, canonicals, keyboard focus, filter readiness, media, signed-out protection and three mobile samples per route on staging and production. Require all six handoffs and all three enquiry widths on one revision. Keep [staff acceptance](phase-31.md) and [completed Dubai reporting periods](phase-47.md) separate. First review for this release is 28 January 2027.

## Passing checks and limits

All four sitemap feeds separately returned 200 and contained 1,543 distinct paths matching staging. The full canonical sample did not finish. Existing enquiry checks passed at all three widths. Homepage keyboard checks passed with both motion settings at each width. This is targeted accessibility coverage.

Three fresh Chromium runs per route at 390 × 844, unthrottled, gave median LCP of 252 ms on Home, 776 ms on the article, 200 ms on Contact, 268 ms on filtered Shop, 288 ms on the vanity and 380 ms on Luxury Skyline. Median CLS and long-task blocking were zero. The performance suite failed because filters were unavailable once. A fast paint does not establish a usable shop. No field latency, conversion lift, staff handling or actual delivery was measured.
