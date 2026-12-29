# Live audit after Phase 62

28 December 2026, Dubai · [Tiadecors](https://tiadecors.com/) · production revision `84db0127e2f6d498e4a569065acb4cd79b13afb3`

**Fix mixed enquiry drafts first.** Changing a quantity can combine the note from one request with the location and appointment from another. The current release checks all pass. They miss this sequence because they reload the page before returning to the first quantity.

## Evidence and limits

The [outcome audit](../scripts/audit-outcomes.mjs) started at 02:36 UTC. All 29 stages passed, including both revision checks. The feeds listed 1,543 paths. All 149 sampled pages passed canonical checks. Six search handoffs passed. Enquiry, repair, import and resume passed separately at 320, 390 and 1440 px.

The table uses the performance stage of that run. Each row shows the median of three fresh Chromium visits at 390 × 844 with touch emulation and no network or CPU throttling. Median layout shift was zero throughout. Bathroom filters became ready in 652 ms.

| Page                        | Largest contentful paint (ms) | Resource size (KiB) |
| --------------------------- | ----------------------------: | ------------------: |
| Home                        |                           372 |                 295 |
| Transforming Spaces article |                           956 |                 315 |
| Contact                     |                           320 |                 212 |
| Bathroom results            |                           356 |                 556 |
| Pebble vanity               |                           380 |                 336 |
| Luxury Skyline              |                           356 |                 181 |

Browsers allowed same-origin GETs only. Service workers and third-party calls were blocked. No form was submitted and no external chat opened. These measurements exclude normal Turnstile behavior. They cannot establish delivery, real-user performance, conversion impact or the cause of the earlier 503. No production logs, staff accounts or private data were reviewed.

## Proposed phases

### 63 — Keep each enquiry draft together · High

Open [Pebble at three units](https://tiadecors.com/contact/?designs=design-pebble-bathroom-vanity-01001&qty=3#enquiry). Wait for the estimate. Enter a location, note and consultation time. Change to four units. The location and time clear while the note remains. Enter a different location and note, then return to three without reloading. At all three widths the original location and time returned with the second note. The WhatsApp shortcut included the original location. The mismatch was in the form.

[Enquiry handling](../src/lib/shop/enquiry.ts) saves a quantity-specific draft but carries the previous note across edits. Keep the existing isolation by source, design order and quantity. Restore notes, appointment and structured fields together. Explain when a quantity change opens a blank or saved draft. Keep explicit selection repair separate.

Pass when switching 3 → 4 → 3 → 4 restores each complete draft without mixing values. Test both forms, multiple lines, disabled storage, repair conflicts and mocked submission. Keep notes and appointments page-only. Verify both WhatsApp links exclude those fields.

### 64 — Close the release test gap · High

Write the failing same-page test alongside Phase 63. Extend [resume coverage](../scripts/shop-admin/selection-release.mjs) with an independent result per width before releasing the fix. Retain the separate reload test for restored counts, structured fields and cleared private text.

Pass when the new case catches the Phase 62 behavior locally, passes on the candidate and reports each width independently even on failure. Compare the visible fields, hidden counts, estimate and generated destinations. Use synthetic values and aggregate results only.

### 65 — Improve page structure for assistive technology · Medium

An axe scan at 320 and 1440 px found no horizontal document overflow across eight pages. [About](https://tiadecors.com/about/) had three heading-order flags and a desktop contrast flag on the decorative “tia” backdrop. [Pricing](https://tiadecors.com/pricing/) and [Services](https://tiadecors.com/service/) each had one heading-order flag. Services, [Luxury Skyline](https://tiadecors.com/portfolio/luxury-skyline-residential/) and [Search](https://tiadecors.com/search/?q=design) also flagged the skip link outside landmarks. Home, Premium Plan Contact and Bathroom results returned no axe violations in this sample.

Use the [Home counter pattern](../src/components/sections/home/HomeCounters.astro) for decorative lettering. Separate visual labels from real headings. Verify skip-link focus manually before changing landmarks. Pass when meaningful headings form a logical outline, the backdrop is absent from the accessibility tree and keyboard users can skip to main content. Repeat both scans and document any remaining findings.

### 66 — Clarify the pricing decision · Owner-dependent

Both live plans show the same five benefits despite monthly prices of $99.0 and $199.0. The page distinguishes plans from AED estimates but gives no concrete additional benefit for Premium. Both enquiry links identify their plan.

Request approved currency, billing terms, deliverables, limits and exclusions in the [editorial review](editorial-review.md). Keep current wording pending evidence, including the separate history claims. Once approved, show the differences together and retain the correct topic through Contact. Pass when a phone visitor can identify what the higher price buys and which charges apply to a project. Do not infer terms from the price.

### 67 — Verify the release and review outcomes · Release gate

Apply the [release sequence](runbook.md#phase-62-release-checks) to a pinned candidate on staging and production. Repeat the availability rounds and compare failed reads, fallbacks and 5xx with Worker and D1 evidence over matching windows. Keep the first attempt even if a retry succeeds. Record unresolved causes explicitly. Repeat the six-page performance sample before prioritizing asset changes.

Record revision, stage results and any regressions. Keep [staff acceptance](phase-31.md) separate. Compare only fully covered [Dubai reporting periods](phase-47.md), separating chat clicks from accepted enquiries. Record insufficient coverage when needed. Editorial approval and monthly reporting can proceed independently of the draft fix.
