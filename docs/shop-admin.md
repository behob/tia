# TIA shop administration

The hosted editor lives at `/admin/` on the TIA Worker. Only identities allowed by the dedicated Cloudflare Access application should receive its signed assertion. The admin page, uploads, private previews and editing API require that assertion. Use one application for this path and its children, with a dedicated audience. Keep existing bot protection, Turnstile and all public form settings in place.

## Production storage

On 19 December 2026 the TIA account's new D1 database `tia-shop` was created with automatic placement. The full [initial schema](../migrations/0001_shop.sql) and matching Wrangler migration record were applied together in the D1 console. A read-back confirmed both table definitions and the `0001_shop.sql` entry in `d1_migrations` at 11:38:33 UTC. The database ID is pinned in [wrangler.json](../wrangler.json). The production Worker binding and the built configuration both matched this ID. The public API returned all nine published starter products at revision zero. The shop reads the original collection until the first catalogue save.

## Production activation

1. In the existing TIA account, create a Cloudflare Access self-hosted application covering `tiadecors.com/admin` and the entire `/admin/*` subtree, including `/admin/api`. Allow only the studio's approved editor emails through the configured identity provider. Require MFA through the identity provider where available. Do not configure a bypass policy. Verify a signed-out visit prompts for login and an unapproved identity is denied.
2. Set Worker runtime bindings `SHOP_ACCESS_TEAM` (only the team name before `.cloudflareaccess.com`) and `SHOP_ACCESS_AUD` (the application's audience tag). Store them as Worker secrets to keep them out of Git. Never configure `SHOP_TEST_PUBLIC_KEY` remotely. The Worker denies admin access without a verified application token. Every authorized editor has full catalogue rights.
3. For future migrations, authenticate Wrangler to the TIA account, verify the pinned database ID and inspect pending changes with `npx wrangler d1 migrations list SHOP_DB --remote`. Back up the database before applying reviewed new migrations with `npx wrangler d1 migrations apply SHOP_DB --remote`. Do not recreate the database or replay the initial SQL.
4. Run `npm run verify`, `npm run test:shop` and `npm run audit:release -- --built`. Publish via the existing manual Git workflow. Check the production Worker bindings and Access policies after deployment. Sign in at `/admin/`, create a draft, check that a signed-out shop visit cannot see it, then publish an approved product and confirm its detail link, images, search and enquiry prefill in a separate browser. Do not send an enquiry as part of this test.
5. To suspend editing, revoke the Access allow policy. Keep the database intact. Rolling back Worker code does not undo database edits. Back up the catalogue before database changes.

## Using the dashboard

- Open Products to search names and references and filter by status or category. Overview shows five items and counts for the full catalogue.
- Create a category from Categories or inside the product editor. Renaming applies to every assigned product. Only empty categories can be removed. The public list uses categories with published products.
- Choose up to six photos. JPEG, PNG and WebP inputs up to 12 MB each are rendered on a white background and exported to WebP up to 1,600 pixels and 1 MB per file. Choose the cover and describe it. Uploads are saved immediately and reusable from Media library even after cancelling an edit. Removing a photo from a product keeps the original in the library. Unpublished images are served only through the private API unless another published product uses them. Previously public files can remain in browser caches for an hour.
- In **Media library**, choose **Delete image** beneath an unused upload. Check the preview and confirm **Delete image**, or choose **Cancel** or press Escape to keep it. The dashboard cannot undo a deletion. Built-in photos and images used anywhere in a saved draft or published product have no delete action. To free an image, remove it from every product that uses it and save those changes. If another editor changes the catalogue, reload the library before trying again.
- Enter a unique product name, category, description, material, finish, dimensions and optional AED price. Leave the price blank to accept price enquiries. Drafts need only a name and category. Publishing requires a cover and description. Save as Published to update the shop on the next page load. Refresh before editing if another editor has saved changes. There is no checkout or payment processing.
- The original nine items retain their public URLs and cannot be unpublished. Their Astro records seed D1 on the first catalogue save. Future edits go through the dashboard. Original static pages use JavaScript to load updates, keeping the build-time catalogue for visitors without scripts or if storage is unavailable. New products get server-rendered detail pages under `/shop/p/`. Their URLs are linked from the enhanced catalogue and are outside the build-time sitemap. Returning a new product to Draft hides its detail page. Only drafts can be deleted. Choose **Delete draft** in the editor, check the saved name and cover if present, then confirm **Delete draft**. Deletion is permanent and keeps the images in the library. **Cancel** or Escape returns to the editor with unsaved changes intact.

## Design library

The first import includes 1,401 source images plus ten stills from the TV wall reel. Sixteen duplicate images were consolidated. The 1,395 designs retain 15 source categories and 43 groups. Use the five-digit design number to locate a listing. Names describe visual motifs, not manufacturer models. The original files and private Drive identifiers are not shipped.

Each reference has a full and a small WebP under /designs/. These bundled images are public, even if a listing later becomes a draft. Use private dashboard uploads for unpublished work. The dashboard lets editors update the design type, pricing mode, estimate and scope. For a firm quote, verify dimensions, finishes, access, labour and exclusions with the customer. The planning allowances are editorial estimates in AED, not supplier quotes. The initial pricing uses a base per design type and a rounded 18% complexity allowance on selected ornamental and curved motifs.

A deployment merges the catalogue in src/data/designs.json with the original records and existing dashboard products. The first successful admin catalogue edit persists the merged snapshot. After that, edit through the dashboard. Do not reset D1 or remove the marker to reimport. The directory at /shop/directory/ and /shop-sitemap.xml follow publication status. The initial catalogue uses about 0.96 MB of the 1.5 MB application limit. Move to per-product storage before another bulk import.

## Local verification

Run `npm run build` then `npm run test:shop`. The test uses an isolated local D1 directory and ephemeral signing keys on loopback. It writes screenshots to `.astro/` and removes its test database. It never uses production Access credentials, sends email or writes remote data.

The dashboard uses a versioned JSON record with a 1.5 MB application limit and separate D1 image rows. Concurrent writes require matching revisions. For a larger library, plan separate object storage and paginated queries.

See [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) and [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/).
