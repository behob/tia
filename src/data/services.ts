import { getCollection } from 'astro:content';
import type { FaqItem, ServiceCardData, ServiceFeature, ServiceListItem } from './types';
const entries = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
const list = (group: string) => entries.filter((p) => p.data.group === group).map((p) => p.data);
export const featureServices = list('featureServices') as ServiceCardData[];
export const iconServices = list('iconServices') as ServiceCardData[];
export const fitOutServices = list('fitOutServices') as ServiceListItem[];
export const customFurnitureServices = list('customFurnitureServices') as ServiceListItem[];
export const serviceDetailsFeatures = list('serviceDetailsFeatures') as ServiceFeature[];
export const serviceDetails = [
  ...new Map(
    [...iconServices, ...featureServices, ...customFurnitureServices].map(({ title, desc }) => [
      title,
      { title, desc },
    ]),
  ).values(),
];
export const serviceHref = (title: string) =>
  '/services/' +
  title
    .toLowerCase()
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]+/g, '-') +
  '/';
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
