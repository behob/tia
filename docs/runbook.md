# Runbook: environments, deploys and rollback

Updated 20 December 2026. Read [shop administration](shop-admin.md) before any database or media change.

## Environments

|               | Production                               | Staging                                                     |
| ------------- | ---------------------------------------- | ----------------------------------------------------------- |
| Worker        | `tia` (`wrangler.json`)                  | `tia-staging` (`wrangler.staging.json`)                     |
| URL           | https://tiadecors.com                    | https://tia-staging.b2bijith.workers.dev                    |
| D1            | `tia-shop` (`SHOP_DB`)                   | `tia-shop-staging` (`SHOP_DB`)                              |
| R2            | `tia-shop-media` (`SHOP_MEDIA`, private) | `tia-shop-media-staging` (`SHOP_MEDIA`, private)            |
| KV            | `SESSION` (bound, unused)                | separate `SESSION` namespace (unused)                       |
| Secrets       | Resend, Turnstile, Access bindings       | none — forms return 503 and `/admin/` returns 403 by design |
| `workers.dev` | disabled (`workers_dev: false`)          | enabled                                                     |

The Astro adapter drops named-environment overrides from the generated Worker config, so staging uses the
standalone committed file `wrangler.staging.json`. Do **not** deploy staging with `wrangler deploy --env staging`:
the generated config would bind the production D1, R2 and KV. Always use `-c wrangler.staging.json`.

## Deploys

- **Production:** Cloudflare Workers Builds on `main` runs `npm run build:release`, then `npx wrangler deploy`.
  Non-production branches run the version command `npx wrangler versions upload` (fixed 20 December 2026;
  it previously ran `npx wrangler deploy`). Uploaded versions are reachable at
  `<version>-tia.b2bijith.workers.dev` preview URLs — preview URLs stay enabled for this reason.
- **Staging:** `npm run deploy:staging` (Astro build, then `wrangler deploy -c wrangler.staging.json`).
- **Migrations:** production `npx wrangler d1 migrations apply SHOP_DB --remote`;
  staging `npx wrangler d1 migrations apply SHOP_DB -c wrangler.staging.json --remote`.
  Back up D1 and R2 before production migrations (see [shop administration](shop-admin.md)).

GitHub Actions (`verify.yml`) verifies every push/pull request but does not gate Workers Builds.
The `Protect main` ruleset (below) gates merges and blocks force-pushes/deletions; repository admins bypass it,
so an admin direct push to `main` still deploys. Treat admin pushes to `main` as production releases.

## Rollback

Worker code rollback does not revert D1 or R2. Pause editing, export current data, and reconcile newer edits first.

```bash
# List versions and deployments (add -c wrangler.staging.json for staging)
npx wrangler versions list
npx wrangler deployments list

# Promote an uploaded version, or roll back to a previous one
npx wrangler versions deploy <version-id>@100

# Upload without deploying, then preview at <version>-<worker>.<account>.workers.dev
npx wrangler versions upload
```

Rehearsed on staging 20 December 2026: uploaded `5b37f2d5`, promoted it at 100%, then redeployed `3f945107`
at 100% (rollback). Staging returned 200 throughout. The same commands apply to production with the default config.

To suspend shop/blog editing without touching data, revoke the Cloudflare Access allow policy for `/admin/*`.

## Access and MFA (current state, 20 December 2026)

- One Access application, `TIA Shop Admin`, covering `tiadecors.com/admin` and children; policy `TIA Shop Admin editor`
  allows `tiadecors@gmail.com`.
- The only identity provider is Cloudflare One-time PIN (email). No external IdP is configured.
- The policy's MFA override is Off; editor authentication is therefore email-OTP only.
- **Decision pending:** enabling MFA requires the editor to enrol a second factor at next sign-in.
  Do not toggle it without an enrolment plan for that identity.

## Zone settings (current state)

- Minimum TLS version 1.2 (raised from 1.0 on 20 December 2026; TLS 1.0/1.1 probes confirmed rejected).
- Production `workers.dev` URL disabled in the dashboard and in `wrangler.json` (`workers_dev: false`, effective on the next production deploy); version preview URLs remain enabled.
- HSTS is still `max-age=86400` and the CSP is minimal — tracked in [tasks](tasks.md) Phase 5.
