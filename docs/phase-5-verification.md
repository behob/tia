# Phase 5 release evidence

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

1. Release operator — [staging deployment and media comparison](runbook.md#retry-reconciliation) completed for the subsequent candidate `c0b4b51`. Pause editing, rehearse [Worker rollback](runbook.md#rollback) and return to that candidate, recording versions and smoke results at each step. Keep D1 and R2 intact.
2. Studio lead — staging deliberately denies admin access. Use an approved Access-protected test environment with synthetic records for staff sign-in, CRM, quote conflicts, print and publishing acceptance. Do not install local test keys remotely. Record staff approval separately from automated tests.
3. Owner — decide MFA enrolment and recovery before changing sign-in, main branch bypass before changing release permissions, and retention and access before storing private backup copies. Existing policies remain unchanged.

## Phase 6 regression

Run `node --test scripts/test-form-concurrency.mjs` with Node 24. Two overlapping valid requests with one reference and distinct verification tokens triggered two mocked sends. The expected single-send assertion fails on this candidate. The subsequent [Phase 6 fix](tasks.md#phase-6-enquiry-reservations) added this test to CI through `npm run test:forms`. No real provider was contacted.
