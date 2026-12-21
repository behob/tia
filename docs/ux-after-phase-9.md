# Interface and experience audit after Phase 9

Production 01cd8ef, 21 December 2026. Proposed work, preserving the [studio design direction](design.md). No live changes. Effort ranges assume one developer and exclude content approvals.

## Evidence and scope

Chromium at 390 × 844 and 1440 × 900, first views and selected scroll positions. Compared Home, Bathroom results, Pebble vanity 01001, Contact, residential portfolio, Luxury Skyline, Architectural Design and the missing /services/ path. Also checked the real /service/ listing at 390. Positions are approximate CSS pixels from page top on unanchored visits. Auditing blocked non-GET requests. The admin findings use the signed-in Phase 9 check and current source. This was a walkthrough, without user sessions, field analytics or a comprehensive accessibility review.

## Phase 10 — Fix visible defects and navigation recovery (1–2 days)

- On [Architectural Design](https://tiadecors.com/services/architectural-design/) the heading reached x=468 at 390 px. The right edge was cut off even though document width was 390. Adjust the shared PageHeader type scale, wrapping and padding. Include long studio-authored titles. Test text bounds against clipping ancestors in the interaction audit. Checking document width alone misses this defect.
- [The plural services path](https://tiadecors.com/services/) returned 404 with a large grey 670X320 placeholder and white navigation on a pale background. The actual [Services listing](https://tiadecors.com/service/) returned 200. Redirect only the exact plural listing variants to the canonical listing. Preserve detail routes. Remove the placeholder in src/pages/404.astro, use a legible header and offer Home, Designs and Contact.
- Exit when headings are complete at 320, 375, 390, 768 and 1440 px and 200% text zoom. Check keyboard focus and contrast on a genuine missing URL, which must retain 404 and noindex.

## Phase 11 — Bring matching designs into view (2–3 days)

[Bathroom](https://tiadecors.com/shop/?category=Bathroom) had a 950 ms median readiness mark at release. The first card started at y=945 on phone and 1,073 on desktop. Shop banner, Design library intro, photo shortcuts and category chips consume the opening screen. Both widths hide the results people requested.

Keep the visual room browser for unfiltered exploration. On filtered arrivals show one active category heading with count, compact search and sorting, removable filters and one accessible change-room control. Collapse extra shortcuts and explanatory copy. Avoid adding another fixed bar. Keep mood board access and existing category landing links.

Exit when a matching image has at least 120 px visible on both tested screens without scrolling. Assert viewport intersection alongside readiness. Retest empty results, index failure, back navigation, filter removal, no-JS category links and focus return. Compare with the same three-run lab profile, without claiming conversion gains.

## Phase 12 — Give buyers context before they request a quote (2–3 days)

On [Pebble vanity](https://tiadecors.com/shop/p/design-pebble-bathroom-vanity-01001/) the mobile sticky actions appear before the product heading at y=1,032. The generic Design library banner duplicates the breadcrumb. Replace it with a compact back link, product title, AED estimate and a short scope disclosure above the uncropped gallery. Keep the existing sticky actions. On cards and in the saved board use consistent wording for saving and comparing. Show how to compare once two designs are selected.

On [Contact](https://tiadecors.com/contact/) the first name input starts at y=2,369, after a large banner, information and image. Existing direct quote links already use #enquiry. For ordinary visits add an immediate jump to the form beside phone and WhatsApp, move decorative imagery below contact options and give the first field a clear focus destination.

Exit when name and estimate are visible on first phone view, one action reaches the form, and a two-design quote retains both references, quantities and source. Check editing after failure, keyboard dismissal, no-JS fallback, zoom and draft review without sending messages.

## Phase 13 — Lead with studio work and service scope (3–5 days)

Home measured about 18,727 px on mobile. Preserve its quote action and add a persistent secondary Browse designs link on the first slide. Move a small selection of approved project photography near the top. Merge repetitive service previews only after auditing their destination links.

On Architectural Design, Other Services begins at y=561 while What the service covers starts at y=2,358. Put the short scope and project action ahead of sibling navigation on phones. On [Luxury Skyline](https://tiadecors.com/portfolio/luxury-skyline-residential/) the first project photograph begins at y=998. Replace the repeated banner with project photography and a compact fact summary. Correct the confusing Architect / Project Type alignment. Preserve project slugs and pending status. Use the [owner review sheet](portfolio-review.md) before changing claims or assigning new images.

Exit when visitors can reach designs and quotes from the first slide, see the selected service before alternatives and see project imagery in the first phone screen. Retest all 34 original routes and preserve enquiry attribution.

## Phase 14 — Simplify studio follow-up (2–3 days)

The signed-in overview stacks products, conversions, demand, sales, leads and activity. Reconciliation is a closed disclosure. Filtering to new correctly changed two leads to one without changing any reconciliation measure. Preserve that behavior.

Add a direct Reconcile enquiries navigation item that opens and focuses the disclosure. Group sales and follow-up shortcuts together. Put missing receipts and overdue work first. Use table headers for reporting periods, show exact Dubai date ranges and distinguish incomplete coverage from zero activity. Keep staff-entered conversations separate from clicks. Show a concise explanation of why starts, exits and submissions do not constitute a funnel.

Exit when staff can open reconciliation directly, identify unmatched records, filter leads and return without losing the reporting context. Verify keyboard navigation, 390 px layout and Access protection using synthetic records. Include a nonzero missing-receipt case.

## Validation and decisions

Run focused browser regressions per phase, then verify and shop integration before release. Observe visitors finding a vanity, comparing two options and preparing a quote, plus a staff member locating an unmatched receipt. Record task completion, wrong turns and time without customer details. The current live observations include test activity and partial reporting periods. They cannot establish abandonment rates or revenue effects.

## Local implementation measurements

Phases 10 and 11, before deployment. The local snapshot used the public cards response and WebPs in Chromium. Heights are measured from the top of the viewport at initial scroll position. These are layout comparisons, not speed measurements.

| Bathroom results | Production baseline | Local first image | Improvement |
| --- | ---: | ---: | ---: |
| 390 × 844 | 945 px | 570 px | 375 px higher |
| 1440 × 900 | 1,073 px | 533 px | 540 px higher |

The selected category showed 92 designs. Clearing, empty search and reset worked at both widths. Architectural Design ended at x=369 instead of x=468 at 390 px. Checked that title, Contact and the missing-page heading at 320, 375, 390, 768 and 1440 px with normal and doubled heading size. Doubling heading size is a focused stress test, not full browser zoom. The local 404 retained noindex and three recovery links.

## Production verification

Cloudflare build `d7ccf5c8-e79f-43e0-ae76-2145fb0eafc2` deployed main `e7dc1e8` to Worker `522b140f-c959-45e9-8425-60b09f07e89f` at 100% traffic. Both exact services aliases returned 301 to /service/. The service detail and Contact returned 200 and a missing route returned a noindex 404 with all three recovery links. At 320, 375, 390, 768 and 1440 px the sampled titles fit at normal and doubled heading size.

Live results matched the local first image positions above. Both 390 and 1440 px passed removing filters, empty results and reset, two-design save and comparison, no-JavaScript room navigation, quote quantity, keyboard dismissal and focus return. The release smoke suite passed with 1,404 designs. No enquiry was submitted.

Across 18 unthrottled Chromium mobile loads, route median LCP ranged from 816 to 1,476 ms with zero median CLS and long-task blocking. Bathroom readiness was 964 ms. The measured gain is first-screen visibility. Cloudflare challenge scripts still produced browser deprecation warnings.

[GitHub verification](https://github.com/behob/tia/actions/runs/50841459561) passed verify, restore and shop integration for the deployed commit. The admin bypass allowed the direct main push before CI finished.

## Phase 12 local verification

Local Chromium checks used the Pebble vanity and Contact pages. Positions below are rounded CSS pixels from the top of each page before scrolling. At 390 px the previous title and name field started at 1,032 and 2,369 px respectively.

| Viewport width | Design title | AED estimate | Name field |
| --- | ---: | ---: | ---: |
| 320 | 200 | 276 | 529 |
| 390 | 157 | 233 | 504 |
| 768 | 161 | 204 | 559 |
| 1440 | 196 | 208 | 630 |

All four widths matched the page scroll width. The scope disclosure opened and the Contact shortcut focused the first input at each size. These checks used browser emulation and local data. No live enquiry was sent.

## Phase 12 production verification

[Release branch verification](https://github.com/behob/tia/actions/runs/50845548698) passed before main advanced to `31bdaef`. Cloudflare build `91dac030-1d78-44ef-a9bc-daf2b7b8076b` succeeded. Worker `01f1b8c6-dcd3-4bc0-97d4-157773041117` received 100% of traffic. Production smoke passed for 1,404 designs, media, cache revalidation, protected routes and Worker isolation. Contact used the audited production site key.

Live Chromium measurements matched the local table at all four widths. Scope, zoom and Escape worked. At 390 and 1440 px, comparison, quote review, Contact and WhatsApp retained Pebble × 3 and Forest × 1 where applicable. Keyboard focus returned on dismissal. Restoring project details preserved the service source and excluded the visitor name from the WhatsApp draft. No-JavaScript checks passed. No live messages were sent.

All 18 unthrottled mobile Chromium loads passed. Route median LCP ranged from 812 to 1,300 ms, including 1,004 ms for Pebble and 1,196 ms for Contact. All six routes had zero median CLS and long-task blocking. Bathroom filter readiness was 1,193 ms. Cloudflare challenge scripts still generated deprecation warnings.

## Phase 13 local verification

On the 390 × 844 Chromium preview, the home hero linked directly to quote and design browsing. The project section began at 614 px and the first photograph at approximately 725 px. Home measured 17,178 px with deferred sections estimated, compared with about 18,727 px in the initial audit. The four service cards and five former hover previews had nine distinct destinations. All nine remain linked in the consolidated section.

Architectural Design scope moved from 2,358 to 281 px, with Request a quote at 519 px and Other Services at 3,626 px. The Luxury Skyline photo moved from 998 to 212 px. At 1440 px, scope began at 507 px and photography at 328 px. Only existing project imagery was repositioned. The [owner review](portfolio-review.md) is unchanged.

The local Worker returned all 34 original studio routes at 390 and 1440 px without horizontal overflow. Photo decoding, service order and enquiry attribution passed, including Contact handoff for Architectural Design and Luxury Skyline. Both first-slide links navigated correctly and the five specialty links passed hit testing at 320, 390, 768, 1366 and 1440 px. No enquiries were sent.
