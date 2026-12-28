# Phase 52 release evidence

On 28 December 2026 (Dubai), [6d58498](https://github.com/behob/tia/commit/6d584983ddec91557a990636717489e2337008a3) replaced `2afb93a`. The [candidate](https://github.com/behob/tia/actions/runs/52197087551) and [main](https://github.com/behob/tia/actions/runs/52198170373) workflows passed. The local GitHub CLI was unavailable. GitHub's API verified the candidate before a fast-forward push. The public revision matched and Worker `1be66b0b-f907-4f07-8151-1d6af4aae520` received 100% of production traffic.

## Migration and verification

Staging then production applied only `0021_requested_lines.sql`. Both ledgers, nullable column and foreign-key checks passed. Private backups restored locally before and after migration for both environments with 2,823 images, 1,404 products and 15 articles each. Production retained both existing enquiries. Keep the nullable column during Worker rollback.

Staging Worker `2d0a4346-d48f-4c3c-a5d1-f3b304ddcc60` initially returned 200 on conditional catalogue GET. Three follow-up requests returned 304. Repeated smoke and full staging outcome checks passed.

Production smoke passed. The first live audit passed the new journeys and ten shop viewport checks before timing out at a catalogue search handoff. Later attempts encountered intermittent HTTP 503 responses on shop categories, sitemap and product detail. A slower diagnostic needed five retries to verify 1,543 sitemap URLs and 149 sampled canonicals, then stopped during the 320 px quantity check. Separate fresh-context checks on the same revision passed all three enquiry widths and all six search handoffs. No live form or external chat submission was made.

Two three-run performance attempts stopped on a 503 from the Pebble vanity page. A separate single run completed all six routes, with LCP from 180 to 776 ms and zero measured layout shift or long-task blocking. This is a diagnostic sample only. Cloudflare challenge code still reported deprecated APIs.

## Outstanding investigation

Investigate intermittent shop 503s using Cloudflare Worker and D1 telemetry around 00:56–01:04 UTC. The application returned its temporary unavailability response even though direct database queries succeeded. Root cause and onset remain unconfirmed. Repeat the [complete outcome audit](runbook.md#phase-52-release-checks) without retries after resolving the issue.

No complete reporting period yet. The first full Dubai period runs 29 December–27 January, for review 28 January 2027. Compare with 28 January–26 February on 27 February. Phase 47 shares these windows. Keep staff acceptance and quote accuracy separate from traffic counters.
