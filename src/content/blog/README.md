# Blog migration fixtures

These 15 files preserve the original collection for offline audits. Use the
[dashboard](../../../docs/blog-admin.md) to edit live articles. Changes here
do not update D1. Run `npm run build:snapshot` before the standalone blog audit.
Use `npm run build` to restore the live Worker build.

## Migration inventory

The template contained 15 distinct titles: eight in the blog data, three additional
sidebar titles, and four additional homepage titles. Repeated titles across layouts
are now one entry. The modern interior design post combines the content from
blog-single and blog-details, including their images, quote, and template comments.
The existing generated article text for the other seven blog-data titles is retained.

The three sidebar-only titles had no article bodies; their titles are preserved as
the initial excerpt and intro. The four homepage-only titles retain their existing
teasers as their intro. Those seven entries now have article sections. Editorial approval remains pending.

`/blog-single` and `/blog-details` redirect to the modern interior design article.
Its previous duplicate slugs ending in `-2`, `-3`, and `-4` also redirect there.
Homepage links now point to the article matching their displayed title.
