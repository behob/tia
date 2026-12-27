# Live audit after Phase 37

26 December 2026, 23:39 Dubai · [Tiadecors](https://tiadecors.com/) · [Production revision adf3f08](https://github.com/behob/tia/commit/adf3f08ec16675b965d266d0cb70de4f9167aada)

**Fix quote selection first.** Reopening the mood board silently added a previously unchecked design back into the next quote. In the tested example the estimate rose by AED 31,500. The first quote contained the intended two items. No request was submitted.

## Evidence and proposed phases

### 38 — Preserve the quote selection and draft · High

On [Bathroom](https://tiadecors.com/shop/category/bathroom/), save Pebble bathroom vanity 01001, Forest powder room 02001 and Garden waterfall spa bathroom 03001. Set the first quantity to three, deselect the third item, then compare and request a quote. Close the drawer and reopen the board.

| Step              | Selected | Estimated AED |
| ----------------- | -------: | ------------: |
| Before comparison |        2 |        35,350 |
| Board reopened    |        3 |        66,850 |

Reproduced at 320, 390 and 1440 px, using Escape or the close button. At 390 px the second quote contained all three references. In a separate check, a typed note survived closing and reopening the same single-design quote. Opening another design and returning to the first erased the note.

[Board rendering](../src/lib/shop/board.ts) defaults to checking every saved item on reopen. [QuoteDrawer](../src/components/sections/QuoteDrawer.astro) replaces the message when context changes. Preserve the selected subset independently from saved items, including an intentionally empty selection. Keep edited notes in memory by selection or ask before replacing unsent edits. Keep contact details out of URLs and persistent storage.

**Acceptance.** Repeat the sequence at all three widths. Reopening must retain two designs, quantities 3 and 1 and AED 35,350. Compare the reference list, quantities and totals in the quick quote, full form, shared link and WhatsApp draft without sending. Test removal, empty selection, shared versus personal boards, a changed quantity and switching between two edited quotes. Never transfer one selection's notes to another.

### 39 — Put required quote fields first · High

The quick quote opens with six optional project controls before the required name field. On a 390 × 844 screen, the name input began at 1,032 px for one design and 1,077 px for three. On 1440 × 900 it began at 1,004 and 1,049 px. Collapsing the optional brief brought the three-design name field to 399 px on mobile and 371 px on desktop. The [full contact form](https://tiadecors.com/contact/) already places optional details after the message.

Use that ordering in the drawer. Summarize the selection and estimate near the title, with full references and quantities available for review. Retain the optional project brief, consultation, validation and fallback links.

**Acceptance.** For one, three and twelve designs at 390 × 844 and 1440 × 900, show the first required input in full without scrolling. Ensure the first form field reached by Tab is required. Check 320 px wrapping, mobile keyboard access, invalid fields inside collapsed sections, draft preservation, and mocked success and failure. Preserve Turnstile and existing submission safeguards.

### 40 — Handle Arabic and common search variants · High

The six [release queries](phase-37.md) still pass. Additional short queries exposed gaps in [shop search](https://tiadecors.com/shop/). The counts below reflect the current catalogue.

| Query                                                                                     |   Observed | Comparison                                     |
| ----------------------------------------------------------------------------------------- | ---------: | ---------------------------------------------- |
| [حمام](https://tiadecors.com/shop/?q=حمام) and [مطبخ](https://tiadecors.com/shop/?q=مطبخ) | 1,404 each | Entire catalogue despite an active search chip |
| حمام vanity                                                                               |         49 | Same as vanity alone                           |
| [bathroom vanities](https://tiadecors.com/shop/?q=bathroom+vanities)                      |          0 | bathroom vanity returned 48                    |
| wall panels                                                                               |          0 | wall panel returned 15                         |
| gray                                                                                      |          0 | grey returned 5                                |

The [tokenizer](../src/lib/shop/catalogue.ts) drops characters outside ASCII letters and digits. An empty token list passes the all-words test. Preserve Unicode words, normalize a small tested set of room names and spelling variants, and show an honest no-match state for unsupported terms. Preserve exact reference matching. The current empty state suggests clearing filters even when only the query is active.

**Acceptance.** Exercise typing, direct links, Enter and the site-search handoff. Arabic bathroom and kitchen searches must return relevant subsets or explicitly offer the matching room. Unknown nonblank words must never silently show everything. Check mixed scripts, blank and punctuation-only inputs, short references, plurals, filters, sorting and unavailable semantic search. Require parity for the three English variant pairs on fixed fixtures. Keep raw terms out of reporting.

### 41 — Make comparisons useful with existing catalogue data · Medium

All 1,404 records returned by the [public catalogue](https://tiadecors.com/api/shop/catalogue) had empty material, finish and dimensions fields. All 1,395 imported designs had scope and a price. The nine original items had neither field populated. A three-design comparison repeated “Ask the studio” under each missing attribute. The panel was 535 px wide in a 320 px scroll area. It included swipe guidance. On the 390 px screen, the initial Compare button started at 940 px and the joint quote button at 995 px.

Show selected count, estimated total and primary actions near the top. Prioritize price, quantity, per-line estimate and available scope. Replace rows missing across every column with a single note listing what the studio must confirm. Preserve partially populated rows, accessible table headers and the distinction between an unknown price and zero. Never infer specifications from a name or image.

**Acceptance.** Two- and three-design comparisons must work with touch and keyboard. Test missing, mixed and complete specifications, unpriced products, and selection changes. Make Compare and Quote reachable without scrolling through all saved cards. At 320 and 390 px, the last column must be reachable without horizontal page overflow. Verify shared links and the Phase 38 totals.

### 42 — Distinguish project cards and verify studio claims · Medium

All six [Commercial](https://tiadecors.com/portfolio-2/) and four [Hospitality](https://tiadecors.com/portfolio-3/) cards display “Coastal Harmony Home”. Unique browser titles do not resolve identical visible link names. The [About](https://tiadecors.com/about/) history includes repeated “2025” links back to the same page and displays both “Started in 1991” and “26 years of experience”. These may refer to different milestones. [Pricing](https://tiadecors.com/pricing/) still needs verified plan differences.

Use the [owner worksheet](portfolio-review.md) to verify names, images and permissions. Add a check for repeated visible project labels within and across listings. Use verified distinguishing details in cards and accessible names. Replace self-links with meaningful destinations or plain text. Keep records visible pending review. Do not invent project names, dates, prices or deliverables.

**Acceptance.** Check all three portfolio listings and the 17 project records separately. Verify each approved card against its destination, heading and enquiry topic. Flag unresolved records explicitly. No history link should reload the same page. Require studio evidence before publishing revised claims. Staff acceptance remains separate.

## Release checks and limits

The [repeatable audit](../scripts/audit-outcomes.mjs) passed. All 1,543 baseline paths remained present with no repeats across four feeds. All 149 sampled URLs returned 200 with matching canonicals and distinct titles. The remaining 1,394 design details were not individually crawled. Ten shop viewport checks passed. Mobile first photos started at 545 px on Shop, 459 px on Bathroom, Walls and Bedroom, and 542 px on filtered Bathroom. The six search handoffs and opening link checks passed.

| Route             | Median LCP ms | Resource KiB |
| ----------------- | ------------: | -----------: |
| Home              |           652 |          291 |
| Article           |         1,288 |          316 |
| Contact           |           968 |          209 |
| Filtered Bathroom |           816 |          551 |
| Pebble vanity     |         1,016 |          331 |
| Skyline           |           816 |          181 |

Three fresh Chromium contexts per route at 390 × 844 without artificial throttling. Resource transfer excludes HTML. All six had zero median layout shift and long-task blocking. Filters were ready in 948 ms. The separate journey probes used a fresh browser session, reduced motion and same-origin GET requests only. The quote positions exclude any third-party widget rendering. No staff, delivery, indexed ranking or conversion outcome was inferred.

Run Phases 38 and 39 together because both change the quote interaction. Phase 40 can proceed independently. Phase 41 depends on Phase 38. Start evidence collection for Phase 42 in parallel. Repeat the [reporting review](phase-37.md) on 26 January and 25 February 2027 subject to coverage.
