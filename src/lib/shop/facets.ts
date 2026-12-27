import { searchText, searchTokens, type ShopCard } from './catalogue.ts';

export const looks = [
  {
    key: 'material',
    label: 'Material look',
    options: [
      ['wood', 'Wood', /\b(wood|wooden|oak|walnut|timber|teak|ash|veneer)\b/i],
      ['stone', 'Stone', /\b(stone|marble|travertine|granite|terrazzo|onyx)\b/i],
      ['glass', 'Glass or mirror', /\b(glass|mirror|mirrored)\b/i],
      ['metal', 'Metal', /\b(metal|steel|bronze|brass|gold|copper|chrome)\b/i],
    ],
  },
  {
    key: 'finish',
    label: 'Finish or tone',
    options: [
      ['light', 'Light tones', /\b(pale|ivory|cream|white|sand|beige)\b/i],
      ['dark', 'Dark tones', /\b(dark|black|charcoal|midnight|graphite)\b/i],
      ['warm', 'Warm metallic', /\b(brass|bronze|gold|copper)\b/i],
      ['textured', 'Textured', /\b(fluted|ribbed|carved|woven|textured|slatted|grooved)\b/i],
    ],
  },
  {
    key: 'style',
    label: 'Style',
    options: [
      ['curves', 'Arches and curves', /\b(arch|arched|arches|curve|curved|circle|round|oval|wave|arc|ripple|halo)\b/i],
      ['geometry', 'Geometric', /\b(grid|square|diamond|hexagon|geometric|lattice|triangle)\b/i],
      ['nature', 'Botanical', /\b(floral|flower|tree|leaf|leaves|forest|branch|garden|palm|botanical)\b/i],
      ['linear', 'Linear', /\b(line|linear|lines|vertical|stripe|slat|slats|horizontal|striped)\b/i],
    ],
  },
] as const;

export function chooseLooks(filters: URLSearchParams) {
  return looks.flatMap(({ key, options }) =>
    options.filter(([id]) => id === filters.get(key)).map(([, label, pattern]) => ({ key, label, pattern })),
  );
}

export function matchesLook(p: ShopCard, selected: ReturnType<typeof chooseLooks>) {
  return selected.every(({ pattern }) => pattern.test([p.name, p.material, p.finish].join(' ')));
}

// Match design details only. Shared ID prefixes must not match every card.
export function alternatives(items: ShopCard[], query: string) {
  const words = [...new Set(searchTokens(query).filter((word) => word.length >= 2))];
  if (!words.length) return [];
  return items
    .map((p) => {
      const text = searchText([p.name, p.category, p.group, p.alt, p.material, p.finish].join(' '));
      return { p, score: words.filter((w) => text.includes(w)).length };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((row) => row.p);
}
