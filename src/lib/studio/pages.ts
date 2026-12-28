import { extraFields } from './details';
import { env } from 'cloudflare:workers';
import { portfolioDetailPages } from '../../data/detailPages';
import { portfolioDetail } from '../../data/portfolio';
import {
  serviceDetails,
  serviceHref,
  serviceFaqs,
  serviceDetailsFeatures,
  featureServices,
  iconServices,
  fitOutServices,
  customFurnitureServices,
} from '../../data/services';

export type Fields = Record<string, string>;
export interface StudioPage {
  path: string;
  group: string;
  fields: Fields;
  revision: number;
  updated?: string;
  state?: string;
  hub?: string;
  position?: number;
  categories?: string[];
}
const originals = new Map<string, StudioPage>();
function add(path: string, group: string, fields: Fields) {
  originals.set(path, { path, group, fields, revision: 0 });
}
const hubs = [
  [
    '/service/',
    'Services',
    'Interior design services',
    'Compare residential and commercial interior design services in Dubai, from the first floor plan to project management.',
  ],
  [
    '/service-2/',
    'Services',
    'Interior fit-out',
    'Plan a Dubai fit-out around site access, finishes, installation and handover. Explore the design services that inform each stage.',
  ],
  [
    '/service-3/',
    'Services',
    'Custom furniture and joinery',
    'Explore how measured layouts, storage requirements and material choices guide custom furniture design in Dubai.',
  ],
  [
    '/portfolio/',
    'Portfolio',
    'Residential interiors',
    'Explore Dubai home interiors, from family apartments to villas. Compare layouts, room sizes and finishes across residential projects.',
  ],
  [
    '/portfolio-2/',
    'Portfolio',
    'Commercial interiors',
    'Explore commercial interior projects in Dubai, including circulation, lighting and materials for everyday use.',
  ],
  [
    '/portfolio-3/',
    'Portfolio',
    'Hospitality interiors',
    'Browse hospitality design projects in Dubai and see how room layouts, lighting and material choices shape the guest experience.',
  ],
];
for (const [path, group, title, summary] of hubs) {
  add(path, group, { title, summary, seoTitle: title + ' in Dubai | TIA Interior', seoDescription: summary });
}

const summaries: Record<string, string> = {
  'architectural-design':
    'Explore how the site, orientation and access shape the layout of a Dubai home, from the first entrance sketch to the relationship between rooms.',
  'consulting-services':
    'Compare layout options, materials and design specifications before deciding what to change in an existing plan.',
  'interior-design-and-planning':
    'Coordinate furniture, lighting and storage around a measured floor plan and the way each room will be used.',
  'project-management':
    'Coordinate design decisions, approvals, procurement and site work against an agreed scope and timetable.',
};
const guidance: Record<string, string> = {
  'architectural-design':
    'Start with the plot dimensions, access points and orientation. Map the route from the entrance to shared spaces before deciding where private rooms and windows belong.',
  'commercial-interior-design':
    'Map the paths of customers, staff and deliveries on a floor plan. Check where queues form, where conversations need privacy and how displays look from the entrance.',
  'consulting-services':
    'Identify the decision holding up your project, such as a layout choice or a finish specification. Bring the options and constraints so the discussion can focus on trade-offs.',
  'interior-2d-3d-layouts':
    'Use a measured 2D plan to check door swings, furniture clearances and circulation. Compare 3D views from the entrance and seating areas to assess scale and sightlines.',
  'interior-design-and-planning':
    'List the activities each room needs to support. Position furniture and storage first, then check switches, outlets and task lighting against the proposed layout.',
  'interior-design-consultation':
    'Choose one room or design problem to discuss first. Photos taken from opposite corners and a list of furniture to keep make it easier to compare layout options.',
  'outdoor-and-landscape-design':
    'Mark sun exposure and shaded areas at different times of day. Consider drainage, access for maintenance and the distance between outdoor dining and the kitchen.',
  'project-management':
    'Define who approves drawings, finishes and changes. Track long-lead items alongside site milestones so installation dates account for delivery and access.',
  'renovation-and-remodeling':
    'Separate the elements you want to retain from those that need replacing. Check the location of plumbing and electrical points before committing to a new layout.',
  'residential-interior-design':
    'Start with daily routines. Check storage near the entrance, the route between kitchen and dining spaces, and how bedrooms are separated from areas used for entertaining.',
};
for (const s of [
  ...serviceDetails,
  {
    detailSlug: '',
    planningFaq: undefined,
    title: 'Interior design project planning',
    desc: 'Plan your Dubai interior project from the first measurements to the selection of finishes.',
  },
]) {
  const fields: Fields = {
    ...extraFields(false),
    title: s.title,
    summary: summaries[s.detailSlug] ?? s.desc,
    seoTitle: s.title + ' in Dubai | TIA Interior',
    seoDescription: summaries[s.detailSlug] ?? s.desc,
    heroImage: '/assets/img/service/service-details-img-1.webp',
    heroAlt: 'Interior floor plan with room layouts on a phone',
    planning:
      guidance[s.detailSlug] ??
      'Consider how people move through the space, where they need privacy and which existing features should stay.',
    preparation:
      'Share photos, dimensions, a budget range and examples of finishes you like. Include a floor plan and your preferred timeline.',
    leftImage: '/assets/img/service/service-details-img-2.webp',
    leftAlt: 'Two people reviewing finish samples and a tablet',
    rightImage: '/assets/img/service/service-details-img-3.webp',
    rightAlt: 'Double-height living area with wood panelling and a floating staircase',
  };
  const tile = [...featureServices, ...fitOutServices, ...customFurnitureServices, ...iconServices].find(
    (item) => item.detailSlug === s.detailSlug,
  );
  if (tile) {
    fields.cardImage = 'image' in tile ? tile.image : tile.icon;
    fields.cardAlt = s.title;
  }
  serviceDetailsFeatures.forEach((f, i) => {
    fields['featureTitle' + i] = f.title;
    fields['featureText' + i] = f.desc;
  });
  serviceFaqs.forEach((f, i) => {
    const faq = i === 0 && s.planningFaq ? s.planningFaq : f;
    fields['question' + i] = faq.question;
    fields['answer' + i] = faq.answer;
  });
  const path = s.detailSlug ? serviceHref(s.detailSlug) : '/service-details/';
  add(path, 'Services', fields);
  originals.get(path)!.categories = [
    [...featureServices, ...iconServices],
    fitOutServices,
    customFurnitureServices,
  ].flatMap((items, i) => (items.some((item) => item.detailSlug === s.detailSlug) ? [hubs[i][2]] : []));
}
export const projectPaths: Record<string, string> = {
  residential: '/portfolio/',
  commercial: '/portfolio-2/',
  hospitality: '/portfolio-3/',
  legacy: '/portfolio/',
};
const projectFocus = {
  residential: 'room layouts, finishes and lighting for everyday living',
  commercial: 'circulation, lighting and finishes in a commercial space',
  hospitality: 'lighting, finishes and circulation in guest spaces',
  legacy: 'the bedroom, bathroom, workspace and kitchen layout',
};
for (const p of [...portfolioDetailPages, portfolioDetail]) {
  const edition = p.title === 'Coastal Harmony Home' ? ' · ' + p.date : '';
  const fields: Fields = {
    ...extraFields(true),
    ...(p.reviewStatus === 'approved' ? p.caseStudy : {}),
    title: p.title,
    category: p.category,
    location: 'Dubai, UAE',
    year: p.year ?? p.date.slice(-4),
    architect: p.architect,
    projectType: p.projectType,
    client: p.client,
    terms: p.terms,
    strategy: p.strategy,
    date: p.date,
    seoTitle: p.title + ' | ' + p.category + ' interiors, Dubai' + edition + ' | TIA Interior',
    seoDescription: `${p.title} in Dubai${edition}. Explore ${projectFocus[p.listingGroup]}. See room sizes and the design approach.`,
    ...(p.listingGroup === 'legacy' ? {} : { cardImage: p.image, cardAlt: p.title + ' – ' + p.category + ' interior' }),
    heroImage: p.heroImage,
    heroAlt: p.title + ' – ' + p.projectType,
    description: p.description,
    result: p.resultDescription,
  };
  p.features.forEach((f, i) => {
    fields['featureTitle' + i] = f.title;
    fields['featureText' + i] = f.desc;
  });
  p.roomSizes.forEach((r, i) => {
    fields['room' + i] = r.label;
    fields['size' + i] = r.size;
  });
  const path = p.listingGroup === 'legacy' ? '/portfolio-details/' : '/portfolio/' + p.slug + '/';
  add(path, 'Portfolio', fields);
  originals.get(path)!.categories =
    p.listingGroup === 'legacy' ? [] : [p.listingGroup[0].toUpperCase() + p.listingGroup.slice(1)];
}
export function initialPage(path: string) {
  return originals.get(path);
}
export const paths = [...originals.keys()];
export function validHub(hub: string, project: boolean) {
  return hubs.some(([path, group]) => path === hub && group === (project ? 'Portfolio' : 'Services'));
}
export function newFields(project: boolean): Fields {
  const image = '/assets/img/service/service-details-img-1.webp';
  return {
    title: '',
    summary: '',
    seoTitle: '',
    seoDescription: '',
    heroImage: image,
    heroAlt: '',
    cardImage: image,
    cardAlt: '',
    ...extraFields(project),
    ...(project ? { client: '', location: '', projectType: '', year: '', result: '' } : {}),
  };
}
export async function readPages(snapshot: boolean, pathsToLoad = paths, strict = false) {
  const pages = new Map<string, StudioPage>();
  for (const path of pathsToLoad) {
    const page = originals.get(path);
    if (page) pages.set(path, page);
  }
  if (!snapshot) {
    try {
      const rows = await env.SHOP_DB.prepare(
        `SELECT path,content,revision,updated,hub,state,position FROM studio_pages WHERE (? OR state='published') AND (path IN (SELECT value FROM json_each(?)) OR (hub IS NOT NULL AND (? OR hub IN (SELECT value FROM json_each(?))))) ORDER BY position,path`,
      )
        .bind(Number(strict), JSON.stringify(pathsToLoad), Number(pathsToLoad === paths), JSON.stringify(pathsToLoad))
        .all<{
          path: string;
          content: string;
          updated: string;
          revision: number;
          state: string;
          hub: string;
          position: number;
        }>();
      for (const row of rows.results) {
        const project = row.path.startsWith('/portfolio/');
        const base = pages.get(row.path) ?? {
          group: project ? 'Portfolio' : 'Services',
          path: row.path,
          fields: newFields(project),
          categories: [
            project
              ? ['Residential', 'Commercial', 'Hospitality'][hubs.findIndex((h) => h[0] === row.hub) - 3]
              : initialPage(row.hub)?.fields.title || 'Services',
          ],
        };
        pages.set(row.path, {
          ...base,
          state: row.state,
          hub: row.hub,
          position: row.position,
          revision: row.revision,
          updated: row.updated,
          fields: { ...base.fields, ...JSON.parse(row.content) },
        });
      }
    } catch (error) {
      if (strict) throw error;
      console.error('Studio overrides unavailable');
    }
  }
  return pages;
}

export const servicePaths = paths.filter((p) => p.startsWith('/services/'));
export const projectPath = (slug: string) => '/portfolio/' + slug + '/';
export const projectSections = [
  ['Residential', projectPaths.residential],
  ['Commercial', projectPaths.commercial],
  ['Hospitality', projectPaths.hospitality],
] as const;
export async function listing(path: string, snapshot: boolean, loaded?: Map<string, StudioPage>) {
  const services = path.startsWith('/service');
  const projects = portfolioDetailPages.filter((p) => projectPaths[p.listingGroup] === path);
  const pages =
    loaded ??
    (await readPages(snapshot, [path, ...(services ? servicePaths : projects.map((p) => projectPath(p.slug)))]));
  const fields = pages.get(path)!.fields;
  const additions = [...pages.values()].filter((p) => p.hub === path);
  function insert<T>(original: T[], make: (page: StudioPage) => T) {
    const out = original.slice();
    for (const p of additions) out.splice(Math.min(out.length, (p.position || 1) - 1), 0, make(p));
    return out;
  }
  function cards<T extends { detailSlug: string; title: string; desc: string }>(items: T[]) {
    const defaults = items.map((s) => {
      const page = pages.get(serviceHref(s.detailSlug))!;
      const { title, summary, cardImage, cardAlt } = page.fields;
      return {
        ...s,
        title,
        desc: summary,
        cover: cardImage?.startsWith('/api/') ? cardImage : undefined,
        alt: cardAlt ?? title,
      };
    });
    if (!items.length || Object.is(items, iconServices)) return defaults;
    return insert(defaults, (p) => ({
      ...defaults[0],
      title: p.fields.title,
      desc: p.fields.summary,
      detailSlug: p.path.split('/')[2],
      cover: p.fields.cardImage,
      alt: p.fields.cardAlt,
    }));
  }
  const projectLinks = insert(
    projects.map((p) => projectPath(p.slug)),
    (p) => p.path,
  );
  const featured = (href: string) => pages.get(href)!.fields.featured === 'yes';
  projectLinks.sort((a, b) => Number(featured(b)) - Number(featured(a)));
  const titleCounts = new Map<string, number>();
  for (const href of projectLinks) {
    const { title } = pages.get(href)!.fields;
    titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
  }
  const cardsForPath =
    path === '/service/'
      ? [...featureServices, ...iconServices]
      : path === '/service-2/'
        ? fitOutServices
        : customFurnitureServices;
  const items = services
    ? cards([...cardsForPath]).map((s) => ({ name: s.title, href: serviceHref(s.detailSlug) }))
    : projectLinks.map((href) => ({ name: pages.get(href)!.fields.title, href }));
  const meta = {
    canonical: 'https://tiadecors.com' + path,
    ogImage: pages.get(items[0]?.href)?.fields.cardImage,
    title: fields.seoTitle,
    description: fields.seoDescription,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: fields.title,
      itemListElement: items.map(({ name, href }, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        url: 'https://tiadecors.com' + href,
      })),
    },
  };
  return {
    fields,
    meta,
    cards,
    projects: projectLinks.map((href, index) => {
      const f = pages.get(href)!.fields;
      return {
        href,
        featured: featured(href),
        positionLabel:
          projectSections.find(([, url]) => url === path)?.[0] + ' · ' + String(index + 1).padStart(2, '0'),
        title: f.title,
        category: f.category || pages.get(href)?.categories?.[0] || fields.title,
        image: f.cardImage,
        alt: f.cardAlt,
        location: f.location,
        year: f.year,
        displayDate: (titleCounts.get(f.title) ?? 0) > 1 && f.date ? f.date : f.year,
        projectType: f.projectType,
      };
    }),
  };
}
