# Live audit after Phase 32

26 December 2026 · [Tiadecors](https://tiadecors.com/) · Production revision `142ace8`

Start with the shop entrance. Visitors arriving from a category link have to scroll to see any designs, even though the filtered shop already fits a substantial part of a design on screen. The second opportunity is to connect site search to that catalogue.

## What visitors see

The numbers below are the top edge of the first loaded design photo in CSS pixels from the top of the page after rendering. Smaller is earlier. The viewport ends at 844 px on mobile and 900 px on desktop.

| Entry                                                              | 390 × 844 | 1440 × 900 |
| ------------------------------------------------------------------ | --------: | ---------: |
| [Shop](https://tiadecors.com/shop/)                                |       937 |      1,011 |
| [Bathroom](https://tiadecors.com/shop/category/bathroom/)          |     1,095 |        912 |
| [Walls](https://tiadecors.com/shop/category/walls/)                |     1,042 |        964 |
| [Bedroom](https://tiadecors.com/shop/category/bedroom/)            |     1,068 |        964 |
| [Filtered Bathroom](https://tiadecors.com/shop/?category=Bathroom) |       624 |        533 |

The filtered view exposes 220 px of the first photo on mobile. The separate Bathroom landing page places its first photo 251 px beyond the screen. Timing and font rendering can move these positions. None of the 16 routes checked at both widths had document-level horizontal overflow.

### Search

[Site search](https://tiadecors.com/search/?q=vanity) covers studio and editorial content. [Shop search](https://tiadecors.com/shop/?q=vanity) can resolve a design by name or reference. The site results do not offer an equivalent query link into the shop.

| Direct query                            | Site results | Shop designs |
| --------------------------------------- | -----------: | -----------: |
| pebble bathroom vanity                  |            0 |            1 |
| TIA-design-pebble-bathroom-vanity-01001 |            0 |            1 |
| walnut                                  |            0 |           28 |
| vanity                                  |            0 |           49 |
| kitchen                                 |            1 |           56 |
| villa                                   |            2 |           67 |

### Services and enquiries

The [pricing page](https://tiadecors.com/pricing/) shows $99 and $199 monthly plans with identical feature lists. The shop uses indicative AED project estimates. These may be distinct offers. The public page gives visitors little basis for choosing between the plans. Confirm scope, currency and billing with the studio before changing any commercial claims.

The first in-content “Enquire Now” on Pricing began at 1,005 px on mobile and 1,304 px on desktop. On [About](https://tiadecors.com/about/), “Start today” began at 5,569 and 4,506 px. On [Portfolio](https://tiadecors.com/portfolio/), the quote link began at 2,963 and 2,528 px. The [services overview](https://tiadecors.com/service/) offered its first service link at 1,089 and 1,311 px. These measurements exclude navigation and floating controls. The [residential service](https://tiadecors.com/services/residential-interior-design/) already has an early action at 534 and 613 px.

## Crawl and performance

The [sitemaps declared in robots.txt](https://tiadecors.com/robots.txt) led to 1,562 entries across four files and 1,543 distinct URLs. The 19 repeated listings include shop, blog and studio routes. They do not establish duplicate indexed pages.

All 149 sampled URLs returned 200 without redirects, had one H1, a title, a description and a matching canonical, and showed no noindex directive. The sample covered every listed URL outside `/shop/p/` plus the Pebble vanity. The remaining 1,394 detail URLs were not fetched individually. A deliberately missing page returned 404 with noindex.

Two pairs shared browser titles despite different results. [Kids Bedroom](https://tiadecors.com/shop/category/kids-bedroom/) had 39 designs and its [same-name group](https://tiadecors.com/shop/category/kids-bedroom/kids-bedroom/) had 29. [Staircase](https://tiadecors.com/shop/category/staircase/) had 78 and its [group](https://tiadecors.com/shop/category/staircase/staircase/) had 57. Preserve their separate URLs and canonicals.

Mobile medians from `npm run audit:performance`, three fresh Chromium contexts per route, 390 × 844, DPR 1, no artificial throttling. Resource transfer excludes the HTML document. All six had median layout shift and long-task blocking time of zero.

| Route                                                                              | TTFB ms | FCP ms | LCP ms | Resources KiB |
| ---------------------------------------------------------------------------------- | ------: | -----: | -----: | ------------: |
| Home                                                                               |     490 |    588 |    696 |           291 |
| [Article](https://tiadecors.com/blog/transforming-spaces-into-dream-dwellings/)    |     589 |    956 |  1,540 |           316 |
| [Contact](https://tiadecors.com/contact/)                                          |     597 |    956 |  1,076 |           209 |
| Filtered Bathroom                                                                  |     484 |    900 |    900 |           551 |
| [Pebble vanity](https://tiadecors.com/shop/p/design-pebble-bathroom-vanity-01001/) |     467 |    936 |    944 |           331 |
| [Skyline](https://tiadecors.com/portfolio/luxury-skyline-residential/)             |     447 |    824 |    824 |           181 |

The article cover contributed about 154 KiB. The filtered shop had the largest transfer and its filters became ready in 935 ms. All six passed the existing checks. Prioritize discovery and monitor these two routes before investing in further image work.

The separate layout and search probes used JavaScript, reduced motion and same-origin GET requests only. These are lab observations. They cannot establish field performance, rankings, conversion loss or successful mail delivery. No enquiries were submitted, private reports inspected or staff acceptance recorded.

## Proposed implementation order

### Phase 33 — Show the first design earlier

Compact the repeated page header, breadcrumbs, introductory copy and tool rows on the shop and category templates. Put optional guidance below the first row or behind an accessible disclosure. Keep the H1, useful context, AED estimate qualifications, filters, saved designs and crawlable navigation.

**Pass when** at least 120 px of an actual decoded design photo is visible without scrolling at both measured widths on all five entries above. Test direct entry and in-site navigation, plus wrapping at 320 and 768 px. Check all 54 category and group pages for valid headings, product links and applicable pagination with JavaScript disabled. Retain performance budgets and keyboard access.

### Phase 34 — Connect site search to designs

Add a “Search designs” link for nonempty queries, prominent in the empty state and available alongside editorial matches. Use the existing shop query parameter with safe encoding. Preserve editorial results, browser history and the fallback content index. Avoid loading the entire shop into site search or recording raw queries in new analytics.

**Pass when** each of the six queries above reaches the corresponding shop results in one action. Both exact queries must find design 01001. Test keyboard operation, punctuation, Unicode, blank input, zero shop matches and Back. Treat catalogue counts as a dated baseline.

### Phase 35 — Make the offer and next step clear

Begin commercial verification alongside Phase 33. If the plans are current, distinguish deliverables and explain when monthly pricing applies versus a bespoke quote. If retired, use approved consultation copy. Keep unconfirmed prices and promises out of new copy. Add a contextual action near the opening of Pricing, About and Portfolio and earlier service choices on the overview. Reuse existing enquiry links and attribution.

**Pass when** each page has a relevant in-content action fully visible at both measured widths, reachable by keyboard and leading to the intended service or prefilled enquiry. Verify context in isolated tests without sending live leads. Release revised pricing only with verified terms.

### Phase 36 — Differentiate search listings

Describe the full category versus the narrower collection in generated titles. Assign each overlapping URL to one sitemap producer only after checking coverage in the other. Keep publication and noindex exclusions.

**Pass when** both title pairs are distinct, the four files have no repeated URLs, and a same-content before/after comparison loses no eligible URLs. Test publication and withdrawal in fixtures. Repeat the canonical and status sample after release.

### Phase 37 — Check the outcome

Repeat the viewport, six-query, sitemap and mobile checks against each released revision. Record before/after positions, successful design lookups, URL coverage and resource medians. Investigate the article cover or shop payload if repeated measurements show a regression.

Use the existing [shop reports](shop-admin.md#shop-search-quality) only where their scope matches the question. Compare two fully covered 30-day Dubai periods bracketing release when available. Show counts and denominators for search recovery and enquiries where measured. Label missing coverage or unavailable attribution explicitly. A successful handoff test alone cannot demonstrate a conversion lift.

**Pass when** the repeatable checks have dated results and each business outcome has either adequate evidence or a documented evidence gap and next review date. Keep [Phase 31 staff acceptance](phase-31.md) pending and the 17 project reviews separate from this work.
