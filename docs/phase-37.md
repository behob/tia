# Phase 37 release measurements

26 December 2026 · [Live baseline](audit-phase-32.md) · [Release procedure](runbook.md)

Run `npm run audit:outcomes -- local http://127.0.0.1:8794` on a seeded local Worker. After promotion run `npm run audit:outcomes -- <full-commit-sha>` against production. Both check the revision marker before and after measuring. Keep both timestamped JSON files from `.astro/outcomes/` with the release evidence.

1. Compare the four sitemap feeds with the baseline of 1,543 distinct paths and 19 repeats. The report checks ownership and compares the sorted path list with the baseline digest. Reconcile changes with publication history. Recheck status, canonical, robots and titles outside the design detail catalogue plus the Pebble vanity.
2. Compare the first loaded design photo with the baseline at 390 × 844 and 1440 × 900. Require 120 visible pixels and no horizontal overflow. Activate the opening service and enquiry links by keyboard without submitting a form.
3. Follow the six fixed [queries](../scripts/shop-admin/discovery.mjs) from site search. Both Pebble references must reach 01001. Review the first match and count for the four broader queries.
4. Compare the three-run mobile medians against production. Review the article cover and filtered shop first if transfer or rendering time increases. Repeat anomalous measurements before attributing them to the release. Loopback timings and local test media cannot establish production savings.

## Local release check on 26 December

The 19:21 UTC run matched all 1,543 baseline paths without repeats. All 149 sampled pages passed, as did the keyboard destinations. The six lookups returned 1, 1, 28, 49, 56 and 67 designs in baseline order. Both exact lookups reached 01001.

| First photo top in CSS pixels | Mobile baseline → local | Desktop baseline → local |
| --- | ---: | ---: |
| Shop | 937 → 545 | 1,011 → 516 |
| Bathroom | 1,095 → 459 | 912 → 434 |
| Walls | 1,042 → 459 | 964 → 486 |
| Bedroom | 1,068 → 459 | 964 → 486 |
| Filtered Bathroom | 624 → 542 | 533 → 518 |

Local resource medians in baseline order were 288, 310, 203, 243, 178 and 175 KiB. Use real production media for comparison after promotion.

## Business outcome review

The reporting changes went live on 26 December 2026. There is no fully covered 30-day search recovery baseline before the shop changes. The checks cannot establish a conversion lift.

| Measure              | Evidence gap                                                                                                                               | Next review in Dubai |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Search recovery      | Later matches divided by empty submissions needs complete coverage. Report alternative openings separately.                                | 26 January 2027      |
| Search and enquiries | Divide confirmed forms after search by submitted searches. Multiple searches can precede one form. Reports do not isolate the new handoff. | 26 January 2027      |
| Landing enquiries    | Show entries, starts and confirmations on covered paths. Verify continuity before reporting confirmations per entry.                       | 26 January 2027      |

Review 27 December–25 January first. On 25 February 2027 compare it with 26 January–24 February using [completed periods](shop-admin.md#shop-search-quality). Both windows follow the release. If rollout slips, shift the dates to start the day after rollout. Keep zero denominators undefined and flag sparse or missing data. Staff acceptance and the 17 project reviews remain separate.
