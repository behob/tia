import { ShopError } from '../shop/store';
import { initialPage, readPages, newFields, validHub } from './pages';
export async function createEntry(db: D1Database, data: FormData) {
  const project = data.get('group') === 'Portfolio',
    hub = String(data.get('hub')),
    slug = String(data.get('slug'));
  const title = String(data.get('title') || '').trim();
  if (
    !title ||
    title.length > 100 ||
    !validHub(hub, project) ||
    slug.length > 90 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  )
    throw new ShopError('Enter a title, listing and a lowercase URL with words separated by hyphens.');
  const path = (project ? '/portfolio/' : '/services/') + slug + '/';
  if (initialPage(path)) throw new ShopError('This URL is already reserved.', 409);
  const fields = newFields(project);
  const source = String(data.get('copy') || '');
  if (source) {
    const original = (await readPages(false, [source], true)).get(source);
    if (!original?.fields.heroImage || original.group !== data.get('group'))
      throw new ShopError('Choose a detail page from this section.');
    for (const key of Object.keys(fields))
      if (!/Image$|Alt$|^(gallery|featured|client|related|seoTitle|seoDescription)$/.test(key))
        fields[key] = original.fields[key] || '';
  }
  fields.title = title;
  fields.seoTitle = title + ' | TIA Interior';
  const result = await db
    .prepare(
      "INSERT INTO studio_pages(path,content,revision,state,hub) VALUES(?,?,1,'draft',?) ON CONFLICT(path) DO NOTHING",
    )
    .bind(path, JSON.stringify(fields), hub)
    .run();
  if (!result.meta.changes) throw new ShopError('This URL is reserved. Choose another slug.', 409);
  return { path };
}
