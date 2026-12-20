import { getCollection } from 'astro:content';
import type { FaqItem } from './types';

const listings = (await getCollection('services')).map(({ data }) => data).sort((a, b) => a.order - b.order);
export const featureServices = listings.filter((item) => item.group === 'featureServices');
export const iconServices = listings.filter((item) => item.group === 'iconServices');
export const fitOutServices = listings.filter((item) => item.group === 'fitOutServices');
export const customFurnitureServices = listings.filter((item) => item.group === 'customFurnitureServices');
export const serviceDetailsFeatures = listings.filter((item) => item.group === 'serviceDetailsFeatures');

const linked = listings.filter((item) => item.group !== 'serviceDetailsFeatures');
export const serviceDetails = linked
  .flatMap(({ detailOrder, detailSlug, title, desc, planningFaq }) =>
    detailOrder === undefined ? [] : [{ detailOrder, detailSlug, title, desc, planningFaq }],
  )
  .sort((a, b) => a.detailOrder - b.detailOrder);

const slugs = new Set(serviceDetails.map(({ detailSlug }) => detailSlug));
if (slugs.size !== serviceDetails.length) throw new Error('Duplicate canonical service slug');
for (const { detailSlug } of linked) {
  if (!slugs.has(detailSlug)) throw new Error('Missing canonical service: ' + detailSlug);
}

export const serviceHref = (slug: string) => '/services/' + slug + '/';

export const serviceFaqs: readonly FaqItem[] = [
  {
    id: 'One',
    question: 'What interior design services do you offer?',
    answer:
      'Our interior design services cover everything you need to create a stunning and functional space. From initial concept development and space planning to selecting color schemes, furniture, and custom designs, we bring your vision to life.',
    open: true,
  },
  {
    id: 'Two',
    question: 'What should I bring to a consultation?',
    answer:
      'Share a floor plan or measurements, photos of the space and a few examples of interiors you like. Include your priorities, budget and target date.',
  },
  {
    id: 'Three',
    question: 'What is your design process?',
    answer:
      'We start with the brief and layout, then refine materials, colours and furniture. The next steps depend on the fit-out and installation work in your scope.',
  },
  {
    id: 'Four',
    question: 'Can I request a custom design?',
    answer:
      'Yes. Tell us how you use the room, what needs to fit and which pieces you want to keep. We can discuss bespoke furniture and joinery for the space.',
  },
] as const;

// Public design categories relevant to each service, also used for reverse links.
const designCategories: Record<string, string[]> = {
  'architectural-design': ['Staircase', 'Railings', 'Villa Entrance'],
  'commercial-interior-design': ['Partitions & Dividers', 'Lighting', 'Ceiling Designs'],
  'consulting-services': ['Kitchen', 'Bathroom'],
  'interior-2d-3d-layouts': ['Dining Room', 'Bedroom', 'Corner'],
  'interior-design-and-planning': ['Walls', 'Lighting', 'Entryway & Foyer'],
  'interior-design-consultation': ['Bedroom', 'Kids Bedroom', 'Dining Room'],
  'outdoor-and-landscape-design': ['Villa Entrance', 'Railings'],
  'project-management': ['Before vs After', 'Staircase'],
  'renovation-and-remodeling': ['Before vs After', 'Bathroom', 'Kitchen'],
  'residential-interior-design': ['Bedroom', 'Kitchen', 'Kids Bedroom'],
};
export const categoriesForService = (slug: string) => designCategories[slug] ?? [];
