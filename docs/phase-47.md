# Phase 47 release evidence and outcome review

## Release checks

Run `npm run audit:outcomes -- local http://127.0.0.1:8794` against the seeded local Worker. After [promotion](runbook.md), run `npm run smoke:release -- production` and `npm run audit:outcomes -- <full-commit-sha>`. Compare the two timestamped JSON reports per run under `.astro/outcomes/`. The main report is written only after the final revision check. A changed sitemap requires review against the prior release.

| Journey | Evidence required |
| --- | --- |
| Home | Tab and reverse navigation reach visible controls and all five projects at 320, 390 and 1440 px with both motion settings. Check wraparound and resize. |
| Shared comparison | Cancel a quote, restore focus and quantities, dismiss the board and search. Reload and Back leave it closed. Personal selection survives and a new share link works. |
| Search | Compare counts and first-page order for typed terms, direct URLs and site-search links. Use current inventory for equivalent terms. Fixture counts stay in local tests. |
| Empty results | An invented word yields no suggestions. Clear search is visible on both phone sizes. Partial matches, query clearing, full reset and conflicting budgets respect constraints. |

Use fresh browser sessions with synthetic selections. Only same-origin GET requests are allowed. This excludes live form submission, external challenge execution, semantic search requests and conversion writes. Check mocked submissions, semantic search failure and delayed responses in the isolated shop suite. Report no visitor or staff information. Compare performance under the same request policy. Earlier unrestricted samples and local fixtures have different network conditions.

## Completed Dubai periods

Open Sales activity → Conversion and lead outcomes → Compare two completed 30-day periods. Capture the first period on its review date and both periods together on the second date. The window rolls forward daily. Confirm the live date and move the schedule if deployment slips.

| Release | First full period | Review | Second full period | Compare |
| --- | --- | --- | --- | --- |
| Phases 38–42, 27 Dec 2026 | 28 Dec–26 Jan | 27 Jan 2027 | 27 Jan–25 Feb | 26 Feb 2027 |
| Phases 43–47, planned 28 Dec 2026 | 29 Dec–27 Jan | 28 Jan 2027 | 28 Jan–26 Feb | 27 Feb 2027 |

Both schedules overlap. Record any subsequent deployments in each window. Neither comparison isolates a release effect. No complete periods exist on 28 December.

| Aggregate | Compare for each period |
| --- | --- |
| Searches without matches | Empty searches divided by recorded searches |
| Search recovery | Later matches divided by empty submissions. Report alternative openings separately. |
| Enquiry starts | Starts and entries on the same covered paths, with starts per entry |
| Confirmed enquiries | Confirmations and starts on the same covered paths. Report confirmations after search per recorded search separately. |

Include counts, denominators, missing dates and reporting interruptions. Leave rates undefined for zero denominators. Flag sparse samples. Starts are aggregate enquiry events, not a dedicated count of shared board quotes. The counters cannot establish individual journeys. Do not add overlapping measures or infer conversion gains from browser tests.
