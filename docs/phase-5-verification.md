# Phase 5 release evidence

## Phase 9 production release, 21 December 2026

Cloudflare build `671f0fc7-bf75-4ce9-88af-3929325b84c5` for main `01cd8ef` logged Worker `9752ffa4-7426-4872-b2d4-aa658fe7081e` at 100% traffic. The direct push used the admin bypass while [verification](https://github.com/behob/tia/actions/runs/50838111126) was running. Verification, restore and shop integration all passed for the deployed commit. No migration was needed.

Production smoke passed with 1,404 designs, media, revalidation and Access protection. All three report queries ran against production D1 with no unmatched receipts or forms across the two windows. Signed-in production verification passed. Filtering to new reduced two rows to one and preserved all eight reconciliation measures in both windows. The unfiltered view was restored. No live messages were sent.

All 18 mobile loads passed. Route median LCP ranged from 816 to 1,196 ms, median CLS was zero throughout and Bathroom readiness was 950 ms. Gallery navigation, zoom, quantity handoff, keyboard focus, reduced motion and WhatsApp draft checks passed.

## Release verification and staging rehearsal, 21 December 2026

GitHub push CI passed for `a9e5a1295e55add73fa3c8d58efb6c4d7ffa8de7`. Successful Cloudflare main build `e956e3a9-1ed2-470c-b42d-30b37bd9b008` logged production Worker `06f57476-ae88-4bbb-8798-ca668b6bedd3`, serving 100%. Both D1 ledgers match all 18 local filenames. Both have the receipt cleanup and enquiry demand triggers. Both sites passed public rendering, cache revalidation, R2 media, sitemaps, studio attribution and signed-out admin checks with 1,404 products. Staging returned 503 for a synthetic mail request without a token.

With staging edits paused and a private staging D1 export saved, the approved rehearsal switched only Worker traffic. Staging smoke passed at each step.

| Stage | Version at 100% | Deployment |
| --- | --- | --- |
| Roll back to 85d83d8 | `f554bf3d-e0f4-4fa4-9e21-5af6600cadc6` | `48223e66-b2af-4f65-8549-5f75cf03ed7a` |
| Restore c0b4b51 | `48c59c60-0411-4a53-add2-51d3bf37bbab` | `7a82246d-c4b7-4443-9dba-f49b703abdc3` |

The final deployment read confirmed 100% on the original staging version. Neither version binds mail. No database restore, production deployment or live email. The release operator rehearsal below is complete for c0b4b51.

Local Phase 9 changes on top of a9e5a12 passed Node 24.24.0 verify, synthetic restore and shop integration, including two-tab quotation conflicts, PDF output, recovery and blocked-index detection. The mocked outage case reproduced two sends when reservations were unavailable. The availability policy is unchanged. [Mobile results](phase-8.md) cover deployed a9e5a12. Phase 9 was subsequently deployed as recorded above. Staff sign-in and acceptance, live verification of future releases and the studio's outage decision remain separate.

## Phase 5–6 recheck on 21 December 2026

Base `12f0be4342f8c0eae8e9d69b153e28d8d7fe7171` plus local test changes. Git blobs for reproduction are `792beedbe500561898a7c6ceed718c4f92dea611` (concurrency test) and `2aa69c626d6b51277b88ee8c04f94543cfe36d44` (D1 fixture). Node 24.21.0 on Windows with installed dependencies and the CI Turnstile test key.

The sandbox blocked the shared Miniflare registry. A dedicated registry exposed a D1 migration error with nonpersistent storage. A disposable D1 directory and minimal Wrangler config resolved both symptoms. Three consecutive sandbox runs passed in 2.28–2.43 seconds. The mock now releases the provider on failure and reports send count if neither request resolves within ten seconds. No production handler changed.

Read-only checks found all 18 tracked migration filenames in both D1 ledgers, plus the reservation table and receipt trigger. Both public smoke suites passed with 1,404 products each, including media, cache revalidation and private routes.

| Environment | Worker version serving 100% |
| --- | --- |
| Staging | `48c59c60-0411-4a53-add2-51d3bf37bbab` |
| Production | `de3c0f1f-678f-4f74-8d19-60c77f1fed41` |

Version IDs alone do not prove source SHA parity. No deployment, remote data changes, live mail or rollback performed. The [remaining release gates](#remaining-release-gates) still apply.

The final sequential run passed all three CI commands. Run them in order because rebuilding replaces chunks used by the shop Worker.

- `npm run verify` passed including mocked concurrency, SEO and accessibility on 114 routes, 652 resized variants, desktop and mobile interactions, both builds, zero Astro diagnostics, TypeScript and Wrangler dry run.
- `npm run test:restore` passed local D1 export, loss detection and R2 repair.
- `npm run test:shop` passed with 2,790 synthetic media fixtures, including private access, stale writes, publishing and all 34 original studio routes.

## Earlier candidate

Candidate `6bf3e74ae385a6fd47a1a5137fc0dd2ecef732cd`, checked 21 December 2026 Dubai time. No release or remote edits were made during verification.

## Local checks

An isolated Git archive used Node 24.24.0, a copy of the installed dependencies, Playwright Chromium headless shell and the CI Turnstile test key. This run reused dependencies instead of running a clean install.

- `npm run verify` passed, including zero Astro errors, warnings or hints and a Wrangler dry run.
- `npm run test:restore` passed for synthetic D1 data including receipt references, photo integrity and quotation revisions. A separate run after extending the test also passed with a disposable local R2 bucket. It checks original and upload bytes and content types, detects a missing thumbnail and incorrect replacement bytes, then checks the repaired set.
- `npm run test:shop` passed using 2,790 SHA-256 verified originals extracted from `1ad7570:public/designs`. The local suite covered signed-out denial, synthetic editor credentials, CRM error recovery, quotation conflicts and print totals, publishing and all 34 original studio routes.

The [CI workflow](../.github/workflows/verify.yml) runs all three suites. The optional job summary is deferred pending GitHub workflow permission. The concurrency regression runs through the existing verification command. The workflow uses synthetic design media when originals are unavailable.

## Remote observations

Both environments passed `npm run smoke:release -- <environment>` with 1,404 catalogue products. Both D1 ledgers matched all 17 migration filenames in order. R2 inventory counts below cover all pages. Only local originals were checksum verified.

| Environment | Active Worker at 100% | Previous Worker | R2 objects | Distinct design keys |
| ----------- | --------------------- | --------------- | ---------: | -------------------: |
| Staging     | `f554bf3d`            | `7b05a155`      |      2,790 |                2,790 |
| Production  | `3a38a62a`            | `bc1ca31e`      |      2,823 |                2,790 |

These version prefixes identify deployments, not Git commits. The annotations did not establish an exact source match. Previous versions are rollback candidates only.

Staging had assets, KV, D1 and R2 only. A synthetic form POST returned 503. Contact and Shop returned 200 with the public CSP and one-day HSTS. Signed-out Admin returned 403 with a separate restrictive CSP and the same HSTS. Smoke tests checked R2 image delivery. No header changes are proposed from status checks alone.

## Remaining release gates

1. Release operator — [staging deployment and media comparison](runbook.md#retry-reconciliation) completed for the subsequent candidate `c0b4b51`. The 21 December rehearsal above closed the rollback gate for this version.
2. Studio lead — staging deliberately denies admin access. Use an approved Access-protected test environment with synthetic records for staff sign-in, CRM, quote conflicts, print and publishing acceptance. Do not install local test keys remotely. Record staff approval separately from automated tests.
3. Owner — decide MFA enrolment and recovery before changing sign-in, main branch bypass before changing release permissions, and retention and access before storing private backup copies. Existing policies remain unchanged.

## Phase 6 regression

Run `node --test scripts/test-form-concurrency.mjs` with Node 24. Two overlapping valid requests with one reference and distinct verification tokens triggered two mocked sends. The expected single-send assertion failed on the earlier candidate. The subsequent [Phase 6 fix](tasks.md#phase-6-enquiry-reservations) added this test to CI through `npm run test:forms`. No real provider was contacted.
