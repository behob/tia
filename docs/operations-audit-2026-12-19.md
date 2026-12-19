# Operations audit · 19 December 2026

## Verified

- GitHub `behob/tia` commit `7e6a0ab` passed [Verify website](https://github.com/behob/tia/actions/runs/50523098961). Cloudflare Workers Builds successfully deployed the same commit to `tia` on `main`. Worker version `2673c873` receives 100% of traffic.
- The Worker serves `tiadecors.com` with static assets, D1 `tia-shop`, private R2 `tia-shop-media`, the existing `SESSION` KV namespace and the expected form and Access secret bindings. Secret presence does not prove their values.
- D1 records migrations 0001 and 0002. It contains 1,404 published products, 1,404 image references and no pending deletions. `PRAGMA foreign_key_check` returned no rows.
- R2 contains 2,790 WebP objects, with all 1,395 full/small pairs. The managed public domain is disabled and no custom bucket domains are configured. `verify-media.mjs --live` verified SHA-256, decoding and dimensions for all 2,790 publicly served images.
- Signed-out `/admin/` and `/admin/api` redirect to Access. The Access application covers both the root and descendants and has an editor allow policy. The Turnstile widget is restricted to `tiadecors.com`.
- Resend verifies the root sending domain and its DKIM/SPF records. Reported recent metrics show three delivered messages and no bounces or complaints. No email or subscriber was created during this audit.
- HTTPS, contact widget markup, shop directory, sitemap, robots and a 404 were checked over HTTP. The local full verification and shop tests passed. Production delivery and subscription were not exercised.

## Decisions and follow-up

1. **Deployment safety:** The non-production branch trigger lists `npx wrangler deploy` for the production Worker, and previews are disabled. Confirm the trigger’s effective behavior and change it to an isolated staging Worker, a suitable version upload, or disable non-production deployments. [Cloudflare build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) explains the commands. The GitHub verification workflow and Cloudflare deployment run independently, so a successful GitHub check does not gate deployment. Configure a gated release process if required.
2. **TLS:** The zone reports a minimum TLS version of 1.0. Review client compatibility and raise it to 1.2 or later. HTTPS redirection is enabled. Worker `workers.dev` and version previews are enabled; disable unused public entry points after checking dependencies.
3. **Dependencies:** `npm audit` reports five moderate findings, including transitive SVGO/CSS selector packages. The suggested fixes involve major downgrades. Review upstream patches and exposure before changing versions. No high or critical findings were reported.
4. **Email:** `inbox.tiadecors.com` is failed in Resend, while the root sending domain is verified. Confirm whether the subdomain is needed before changing it. DMARC uses monitoring mode (`p=none`); review reports before enforcing. No Resend webhooks are configured. Newsletter delivery, consent history and unsubscribe need an owner-approved end-to-end test and process review.
5. **Access and recovery:** The editor policy has no explicit MFA requirement. Verify identity-provider MFA, test denied identities, confirm backup/restore procedures and establish whether rate-limiting rules are required. The `SESSION` KV binding remains configured although Astro sessions are disabled. Check dependencies before removing it.
6. **Visibility:** GitHub branch protection could not be read through the unauthenticated API. Confirm required checks and branch rules in GitHub. Runtime secret values, live mail receipt, actual editor writes and restore operations were deliberately left untested.

The form handler now also checks the verified Turnstile hostname against the request hostname. Mocked tests cover missing and mismatched hostnames. This local change requires the normal release process to reach production. Cloudflare documents the Siteverify hostname in its [validation guide](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
