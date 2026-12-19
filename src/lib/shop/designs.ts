import groups from '../../data/designs.json';
import type { Product } from './catalogue';

function designNote(motif: string) {
  const notes: [RegExp, string][] = [
    [/arch|vault|portal/i, 'Align the centre of the arch with the main sightline into the room.'],
    [
      /ring|circle|round|halo|orbit|oval|capsule|disc/i,
      'The rounded outline softens the straight edges around it. Allow clear space on either side.',
    ],
    [
      /ripple|curve|wave|ribbon|sweep|flow|organic|contour/i,
      'The flowing outline works well beside simple, straight-edged furniture.',
    ],
    [
      /grid|lattice|diamond|panel|flute|slat|stripe|line|ribbed/i,
      'Set out the repeat from the centre so the pattern finishes evenly at both edges.',
    ],
    [
      /leaf|floral|tree|branch|petal|garden|botanical|flower/i,
      'Keep adjacent finishes quiet to bring out the botanical detail.',
    ],
    [/light|glow|lit|amber/i, 'Check the effect after sunset as well as in daylight when choosing the lighting level.'],
    [
      /dark|black|onyx|midnight|graphite|espresso|navy/i,
      'Pair the darker tones with a pale surface nearby to retain contrast.',
    ],
    [/ivory|cream|sand|pearl|white|pale/i, 'Compare the lighter tones with your floor finish in natural light.'],
    [/walnut|oak|wood|timber|grain/i, 'Match the grain direction to nearby joinery for a continuous finish.'],
    [/bronze|copper|gold|brass/i, 'Repeat the warm accent in a handle or light fitting to connect it to the room.'],
  ];
  return notes.find(([pattern]) => pattern.test(motif))?.[1] ?? '';
}

// Mix design types on the first pages while preserving each collection's original order.
const rows = groups
  .flatMap(({ category, group, type, scope, exclude, detail, designs }) =>
    designs.map(({ ref, motif, price, hash, width, height }, index) => {
      const title = motif + ' ' + type.toLowerCase().replace(/\b(tv|led|3d)\b/g, (word) => word.toUpperCase());
      const name = title + ' · ' + ref;
      const id = 'design-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + ref;
      const product: Product = {
        id,
        name,
        category,
        group,
        price,
        estimate: true,
        status: 'published',
        images: ['/designs/' + hash + '.webp'],
        alt: title + ' · ' + group + ' design ' + ref,
        description: [`${title} for Dubai homes.`, detail, designNote(motif)].filter(Boolean).join(' '),
        dimensions: '',
        material: '',
        finish: '',
        scope: `Supply and installation of ${scope}. ${exclude} excluded.`,
      };
      return { index, product, width, height };
    }),
  )
  .sort((a, b) => a.index - b.index);
export const designs = rows.map((row) => row.product);
export const imageSizes = new Map(rows.map(({ product, width, height }) => [product.images[0], { width, height }]));
