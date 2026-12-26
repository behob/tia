# Blog administration

Sign in through Cloudflare Access at [/admin/blog/](https://tiadecors.com/admin/blog/). Open an article by title or select **New article**. Check the URL slug before the first save. The slug stays fixed after that, and existing redirects and comments are retained.

Enter the author, date, category, excerpt and introduction. Add tags separated by commas, sections, a quotation or a conclusion as needed. Choose a cover and optional alternative images. A gallery needs a section. Each JPEG, PNG or WebP input can be up to 12 MB. The browser converts uploads to WebP. The API accepts images up to 1 MB and articles up to 100 KB, with up to 40 sections and 12 gallery images.

Select **Draft** or **Published** and click **Save article**. A future publication date makes an article visible at midnight UTC on that date. Return it to Draft to withdraw it. Saving edits to an already published article updates the public version immediately. If another editor saved first, copy your changes before reloading.

Public articles can link readers across to the shop: when an article's category, tags, title or section titles fully match a shop category or group name (every word of the shop name must appear, stemming plurals), a “Designs to inspire you” block with up to four published designs and a link to the category page appears below the tags. Group matches win over category matches. The original fifteen posts share one generic category and tags, so most show no block until their category or tags are aligned with shop taxonomy (for example category `Bathroom`, tag `Bathroom Vanity`).

## Storage and recovery

Apply migration 0003_blog.sql to SHOP_DB before deploying. For development use `npx wrangler d1 migrations apply SHOP_DB --local`. Follow the [backup procedure](shop-admin.md) for remote changes. The migration seeds blog_posts and blog_media without overwriting existing records. Keep the JSON collection for offline checks. Never deploy the snapshot build.

On the first eligible request for each original image, the Worker copies the file listed in src/lib/blog/originals.json from ASSETS to the private SHOP_MEDIA bucket under blog/. Verify each /api/blog-media/ URL returns X-Blog-Storage of r2 and compare its bytes to the original. Original public assets remain available at their old paths. New images upload immediately and remain private unless a published article uses them. Unsaved or replaced uploads remain stored.

Back up both tables and the blog/ objects together. Rolling back the Worker leaves data intact but an older static release will show its bundled articles. Preserve newer edits before any restore. Run `npm run verify` and then `npm run test:shop` to check the snapshot and the live routes against isolated storage.

## Design recommendations and media

Home and sector teasers reuse responsive images when the top four bundled covers move. Other images, including uploads, use the published file directly. Check the crop on mobile and desktop after changing a cover. See the [editorial image measurements](phase-30.md).

Use automatic taxonomy matching, turn off recommendations, or curate up to four design references. Review the preview before publishing. Public articles only show published designs. The shop dashboard lists up to 100 unused blog uploads across all saved posts, including scheduled articles and drafts. Original images are excluded. This is a review list only. Check outstanding edits before considering any removal.
