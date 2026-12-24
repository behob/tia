const guides = {
  residential: { service: 'residential-interior-design', categories: ['Kitchen', 'Bedroom', 'Lighting'] },
  commercial: {
    service: 'commercial-interior-design',
    categories: ['Partitions & Dividers', 'Ceiling Designs', 'Lighting'],
  },
  hospitality: { service: 'interior-design-and-planning', categories: ['Bedroom', 'Bathroom', 'Lighting'] },
  legacy: { service: 'residential-interior-design', categories: ['Kitchen', 'Bathroom', 'Bedroom'] },
} as const;

export function projectGuide(group: keyof typeof guides) {
  const { service, categories } = guides[group];
  return { service: '/services/' + service + '/', categories };
}
