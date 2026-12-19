// Stable public slugs for shop category and subcategory landing pages.
//
// The explicit maps below are the URL contract for the seeded design
// library (15 categories, 43 groups). Landing-page URLs are built from
// these slugs, never re-derived from display names, so editing copy or
// punctuation in a name does not silently move a page. Renaming a
// category or group in the admin still breaks the match between the D1
// name and this map: update the name here in the same change, keeping
// the slug, or the old URL will 404. See docs/shop-admin.md.
//
// Categories or groups created later in the admin are not in the map;
// they fall back to a derived slug (see slugify) so new taxonomy still
// gets a landing page, subject to the same indexability threshold.

export const CATEGORY_SLUGS: Record<string, string> = {
  Bathroom: 'bathroom',
  Bedroom: 'bedroom',
  'Before vs After': 'before-vs-after',
  'Ceiling Designs': 'ceiling-designs',
  Corner: 'corner',
  'Dining Room': 'dining-room',
  'Entryway & Foyer': 'entryway-foyer',
  'Kids Bedroom': 'kids-bedroom',
  Kitchen: 'kitchen',
  Lighting: 'lighting',
  'Partitions & Dividers': 'partitions-dividers',
  Railings: 'railings',
  Staircase: 'staircase',
  'Villa Entrance': 'villa-entrance',
  Walls: 'walls',
};

export const SUBCATEGORY_SLUGS: Record<string, Record<string, string>> = {
  Bathroom: {
    'Bathroom Vanity': 'bathroom-vanity',
    'Powder Room': 'powder-room',
    'Spa Bathrooms': 'spa-bathrooms',
    'Tile Types': 'tile-types',
  },
  Bedroom: {
    'Bedside Tables': 'bedside-tables',
    'Cabinet + Desk': 'cabinet-desk',
    'Dressing Mirror': 'dressing-mirror',
    Headboards: 'headboards',
    'Luxury Bedrooms': 'luxury-bedrooms',
    'Wardrobe with Window': 'wardrobe-with-window',
    Wardrobes: 'wardrobes',
  },
  'Before vs After': {
    'Before vs After': 'before-vs-after',
  },
  'Ceiling Designs': {
    'Gypsum Ceilings': 'gypsum-ceilings',
    'Wooden ceilings': 'wooden-ceilings',
  },
  Corner: {
    Corner: 'corner',
  },
  'Dining Room': {
    'Dining Room': 'dining-room',
  },
  'Entryway & Foyer': {
    Entryway: 'entryway',
    'Entryway Cabinets': 'entryway-cabinets',
    'Entryway Foyer': 'entryway-foyer',
  },
  'Kids Bedroom': {
    'Kids Bedroom': 'kids-bedroom',
    'Kids Wardrobe': 'kids-wardrobe',
  },
  Kitchen: {
    'Crockery Unit': 'crockery-unit',
    'Kitchen Island': 'kitchen-island',
    'Kitchen Tiles': 'kitchen-tiles',
  },
  Lighting: {
    Chandelier: 'chandelier',
  },
  'Partitions & Dividers': {
    'Decorative Dividers': 'decorative-dividers',
    'Glass Dividers': 'glass-dividers',
  },
  Railings: {
    'Balcony Railings': 'balcony-railings',
    'Staircase Railings': 'staircase-railings',
  },
  Staircase: {
    Staircase: 'staircase',
    'Under Staircase': 'under-staircase',
  },
  'Villa Entrance': {
    'Front Doors': 'front-doors',
    Gates: 'gates',
  },
  Walls: {
    '3D walls': '3d-walls',
    'Balcony Walls': 'balcony-walls',
    'Bedroom Walls': 'bedroom-walls',
    'LED Feature Walls': 'led-feature-walls',
    'Livingroom Walls': 'living-room-walls',
    'Marble TV Walls': 'marble-tv-walls',
    'Mirror Walls': 'mirror-walls',
    'Moulding Walls': 'moulding-walls',
    'Sculpted Walls': 'sculpted-walls',
    'TV Walls': 'tv-walls',
  },
};

// Landing pages with fewer published designs than this are served with
// robots noindex,follow and kept out of the shop sitemap: a handful of
// cards is too thin to rank and risks near-duplicate index entries.
// Every seeded category (smallest: Lighting, 11) and group (smallest:
// Spa Bathrooms, 7) clears it; the original furniture categories
// (Sofas/Chairs/Tables/Storage, 1-3 items) do not.
export const MIN_INDEXABLE_DESIGNS = 6;

export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const categorySlug = (category: string) => CATEGORY_SLUGS[category] ?? slugify(category);

export const subcategorySlug = (category: string, group: string) =>
  SUBCATEGORY_SLUGS[category]?.[group] ?? slugify(group);

export const categoryUrl = (category: string, group?: string | null) =>
  '/shop/category/' + categorySlug(category) + '/' + (group ? subcategorySlug(category, group) + '/' : '');

// Resolve a URL slug against the category names actually published in
// D1. Explicit-map names match on their contract slug; unmapped names
// match on their derived slug. Returns null when nothing published
// matches, so callers answer 404.
export function resolveCategory(slug: string, publishedCategories: string[]): string | null {
  return publishedCategories.find((name) => categorySlug(name) === slug) ?? null;
}

export function resolveSubcategory(slug: string, category: string, publishedGroups: string[]): string | null {
  return publishedGroups.find((group) => subcategorySlug(category, group) === slug) ?? null;
}
