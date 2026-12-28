# Live audit after Phase 47

28 December 2026, Dubai. [Tiadecors](https://tiadecors.com/) served [2afb93a](https://github.com/behob/tia/commit/2afb93abc40c2979d1c623f949e935f8b7ecbfba) before and after the audit. Start with the details the studio would receive. A visitor can currently include details from a previous design or omit quantities while the displayed estimate still reflects them.

## 48 — Prevent details from carrying into unrelated quotes · High

**Reproduce.** On the [Bathroom collection](https://tiadecors.com/shop/category/bathroom/), open the first quick quote. Enter 4 × 5 m, Area A and a future consultation time. Collapse both optional sections, close the drawer and open the second design. At 390 px both sections stayed closed, but all three values remained in the second form. Its WhatsApp preview included the earlier location and measurements. On another page in the same tab the dimensions and location returned, with the project section expanded. The appointment did not survive navigation.

**Why.** The [quote drawer](../src/components/sections/QuoteDrawer.astro) separates message edits by selection. [ContactForm](../src/components/sections/ContactForm.astro) restores optional details by form ID and the appointment input belongs to the reused form. This was a same-tab observation using synthetic values. No cross-user disclosure was observed.

- Associate optional details and appointments with the active enquiry. Starting a different quote must leave those fields empty unless the visitor explicitly reuses them. Show a summary and an edit or clear action whenever a collapsed section contributes values.
- Test A → B → A, changed quantities, personal and shared boards, standalone quotes, page navigation, storage disabled, validation failures and successful reset. Check the actual form fields and outbound preview. Keep appointment and private notes out of persistent storage and shared URLs. Preserve the existing ability to resume a deliberate draft.

## 49 — Keep quantities independent of message edits · High

**Reproduce.** On [Pebble vanity](https://tiadecors.com/shop/p/design-pebble-bathroom-vanity-01001/) set quantity to three. Quick quote and the WhatsApp preview used three. Saving the design opened a board with one unit at AED 6,950 instead of three at AED 20,850. A second test at 1440 px saved two Forest powder rooms as one.

Open [the two-design comparison](https://tiadecors.com/shop/#compare=design-pebble-bathroom-vanity-01001,design-forest-powder-room-02001&qty=3,2). It displayed AED 49,850 for quantities three and two. Replacing the message with “Please confirm lead times” left both IDs in the quick quote and full contact form, but neither form contained the quantities. [Form serialization](../src/components/ui/FormFeedback.astro) and the [mail handler](../src/lib/formHandlers.ts) confirm the counts currently depend on editable prose. Delivery was not attempted.

- Carry a valid detail quantity into a new save. Respect existing board choices and keep related cards independent. Explain any change to an already saved quantity.
- Show an editable line summary separate from the visitor's notes. Carry ordered design IDs and quantities through both forms into staff email and the saved enquiry. Validate the pairings and allowed range of 1–100 on the server. Derive estimates from published prices. Preserve unpriced items, AED 0, rounding and retry protection.
- Test one, two and twelve designs, edited notes, changed order, invalid or missing counts, duplicates, removed designs and an older link. Verify the captured email and stored record locally with mocked delivery. Do not send production test enquiries.

## 50 — Protect unfinished WhatsApp drafts · Medium

**Reproduce.** On the [Bathroom collection](https://tiadecors.com/shop/category/bathroom/), add 4 × 5 m in a card's WhatsApp preview and dismiss it. Resume WhatsApp draft restored the value. Closing and clicking the same card's WhatsApp button again erased it. Resume then returned the blank replacement. [ChatGuide](../src/components/sections/ChatGuide.astro) resets the previous draft on a new trigger.

- Reopen an unchanged selection with its edited intent and details. Before replacing a different edited draft, offer a clear choice to resume or start over. Never silently apply measurements to another design.
- Explain which details transfer from quick quote. The preview intentionally excludes free-form message edits. Preserve that privacy boundary and let visitors review the exact outgoing text. Test ordinary close, explicit discard, reload in the same tab, unavailable storage and keyboard return. Never open an external chat during automated checks.

## 51 — Make project search results distinguishable · Medium

**Reproduce.** [Site search](https://tiadecors.com/search/) listed 62 distinct destinations. [Coastal Harmony Home](https://tiadecors.com/search/?q=coastal+harmony+home) returned ten different projects with ten identical accessible link names. Surrounding descriptions varied by date and context. The [commercial listing](https://tiadecors.com/portfolio-2/) already distinguishes the cards. Searching “Residential 01” returned no match. “Pricing”, “price” and “privacy” also returned no site pages although [pricing](https://tiadecors.com/pricing/) and [privacy](https://tiadecors.com/privacy/) were in the sitemap.

- Share the existing listing labels with [search entries](../src/pages/search.astro). Include the section and display number in each project's visible link and accessible name. Use verified metadata for the legacy destination. Keep URLs, page titles and enquiry attribution stable. Do not invent project names.
- Include the pricing and privacy pages with accurate labels and useful search terms. Test all ten repeated titles, listing-to-search consistency, unique destinations and keyboard activation on phones and desktop. Preserve the separate catalogue handoff. Existing pricing and editorial review obligations remain open.

## 52 — Verify enquiry accuracy through release · Medium

Add tests alongside each fix, then extend the [release audit](../scripts/audit-outcomes.mjs) to cover the new journeys. Phases 48 and 49 should precede 50 because they define which details belong to a selection. Phase 51 can proceed independently.

- Use isolated local fixtures to compare selection, form fields, email and stored enquiry after edits, a failed attempt and a successful retry. Check that only one enquiry is accepted. Test the new cases at 320, 390 and 1440 px.
- On the candidate and production revision, use fresh contexts and same-origin GET requests only. Check synthetic form values and previews in memory. Record pass/fail and aggregate counts only. Never include notes, contact values, appointment times or draft URLs in diagnostics.
- Repeat the current revision, sitemap, accessibility, shop, search and performance checks. Review the [completed Dubai periods](phase-47.md) when covered. Any review of quote accuracy needs separate staff evidence. Traffic counters cannot establish whether a request contained the right details.

## Verified baseline and limits

`npm run audit:outcomes -- 2afb93abc40c2979d1c623f949e935f8b7ecbfba` passed. The sitemap set retained all 1,543 paths. The 149 sampled pages passed title and canonical checks. The other 1,394 product detail pages were not individually crawled. All ten catalogue viewport checks, six standard search handoffs and four Phase 47 journeys passed. The additional cases above fall outside those checks.

Three unthrottled Chromium runs per route, 390 × 844 touch emulation, fresh contexts, same-origin GET only. Median largest contentful paint was 260 ms on Home, 788 ms on the article, 188 ms on Contact, 312 ms on filtered Shop, 292 ms on Pebble vanity and 268 ms on Luxury Skyline. Each median layout shift and measured long-task blocking time was zero. Cloudflare challenge code still reported deprecated APIs. These measurements cannot establish field performance or conversion lift.

Additional manual browser checks used synthetic values at 390 and 1440 px. No email, chat or form was sent. Live submission, staff handling, physical devices and field interaction latency remain untested. [Studio evidence](editorial-review.md#phase-42-evidence-gaps) and [staff acceptance](phase-31.md) remain pending.
