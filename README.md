# Tiadecors

[Visit the website](https://tiadecors.com) · [Getting started](#getting-started) · [Configuration](#environment-variables) · [Commands](#scripts) · [Project structure](#project-structure)

Tiadecors is an architecture and interior design website built with [Astro](https://astro.build) and deployed on [Cloudflare Workers](https://workers.cloudflare.com). This repository powers the public site, a blog and an enquiry-based design catalogue, together with protected content administration.

## Maintainer documentation

[Blog administration](docs/blog-admin.md) · [Shop administration](docs/shop-admin.md) · [Implementation and publishing](docs/website-audit-implementation.md) · [Launch readiness](docs/launch-readiness.md) · [Security policy](SECURITY.md)

Local verification and live-service checks are distinct. Follow the release guidance before changing production configuration or deploying.

## Stack

- **Framework:** Astro 7.5.2
- **Deployment:** Cloudflare Workers (via @astrojs/cloudflare)
- **Styling:** SCSS (via sass-embedded)
- **TypeScript:** Strict mode
- **Email:** [Cloudflare Email Sending](docs/runbook.md#contact-email-cutover) for enquiries and Resend Contacts for newsletter subscriptions, protected by Cloudflare Turnstile
- **Blog:** [Manage articles](docs/blog-admin.md) at `/admin/blog/` with Cloudflare Access, D1 and private R2. Apply local migrations before developing with live blog routes.
- **Shop:** Design catalogue/enquiry storefront at `/shop/` (about 1,395 designs) backed by Cloudflare D1 `tia-shop` (`SHOP_DB`) and private R2 `tia-shop-media` (`SHOP_MEDIA`), with a Cloudflare Access-protected admin at `/admin/`. See [shop administration](docs/shop-admin.md).

## Getting Started

Use Node 24 to match CI. Astro 7.5.2 requires at least Node 22.23.4.

Copy `.env.example` to `.env` and fill in the values for the services you need; see [Environment Variables](#environment-variables). Then install dependencies and start the development server:

```bash
npm ci
npm run dev
```

### Optional local agent toolchain

Some environments may have an ignored project-local Node 24/npm 11 toolchain and Playwright Chromium in `.cache/`. If present, use them in a shell from the project root:

```bash
export PATH="$PWD/.cache/toolchain/node_modules/.bin:$PATH"
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright"
```

If the cache is absent, install Node 24 and npm using your preferred version manager, then run `npm ci` and `npx playwright install chromium`. For the project-local setup, run `npm install --prefix .cache/toolchain --no-save --no-package-lock node@24 npm@11`, set the variables above, then run `npm ci` and `npx playwright install chromium`.

The official Astro Docs MCP server is registered in the local Codex configuration as `astro-docs`. New Codex sessions can load it. Cloudflare integration and Wrangler are available for Worker development; production changes still require authorization.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `CONTACT_EMAIL` | Must match the CONTACT_MAIL destination info@tiadecors.com |
| `CONTACT_SENDER_EMAIL` | Bare address on an active Cloudflare Email Sending domain |
| `SENDER_EMAIL` | Legacy Resend sender retained for rollback |
| `RESEND_API_KEY` | Resend API key; Contacts access is required for newsletter subscriptions |
| `TURNSTILE_SECRET_KEY` | Server-side Cloudflare Turnstile secret |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public Turnstile site key supplied at build time |
| `NEWSLETTER_ENABLED` | Set to `true` in Worker bindings after confirming newsletter configuration |

Copy `.env.example` to `.env` and fill in the values.

Production secrets must also be configured on the Worker. See [the implementation and publishing guide](docs/website-audit-implementation.md) for setup, retained content awaiting review, and all 20 audit items.

For release preparation and the remaining live-service checks, see [launch readiness](docs/launch-readiness.md). Local `.env` values are not automatically uploaded as Worker secrets.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start local development server |
| `npm run build` | Build for production |
| `npm run build:timings` | Profile the production build with Astro phase timings |
| `npm run preview` | Build and preview locally with Wrangler |
| `npm run build:release` | Validate the production public key, rebuild, and check the generated forms and public output |
| `npm run deploy` | Run `build:release`, then deploy to Cloudflare Workers |
| `npm run check` | Run type checking and validate deployment |
| `npm run verify` | Build, type/lint checks, Worker dry-run, content/SEO/image/link audits, mocked form tests and browser checks |
| `npm run audit:images` | Verify actual generated responsive image dimensions |
| `npm run audit:interactions` | Check desktop/mobile controls, form feedback, search and progressive rendering |
| `npm run audit:release -- --built` | Check the built Turnstile widgets and detect configured private keys in public output; does not verify live services |
| `npm run test:shop` | Isolated D1/R2 shop integration tests (local Access keys; no production data) |
| `npm run cf-typegen` | Generate Cloudflare type declarations |

## Project Structure

```
src/
├── assets/scss/   # SCSS source files
├── layouts/       # Layout components
├── lib/shop/      # Shop catalogue, D1/R2 store, Access checks, storefront
├── pages/         # Page components + API routes (shop, admin, api/shop)
└── pages/api/     # Serverless API endpoints
public/
├── assets/css/    # Vendor CSS files
├── assets/fonts/  # Web fonts (Clash Display, Font Awesome)
├── assets/img/    # Images
└── assets/js/     # JavaScript (vendor + custom)
```

## License

All rights reserved.
