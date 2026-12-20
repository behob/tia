export function enquiryHref(title: string, path: string) {
  return '/contact/?topic=' + encodeURIComponent(title) + '&studio=' + encodeURIComponent(path) + '#enquiry';
}

export const serviceSections = {
  'Service overview': {
    overview: 'Detailed introduction',
    included: 'What’s included',
    excluded: 'What’s excluded',
    deliverables: 'Deliverables',
  },
  'How we work': {
    process: 'Process · one step per line',
    requirements: 'Project requirements',
    timeline: 'Typical timeline',
    materials: 'Materials and finishes',
  },
};
export const projectSections = {
  'Project specifications': {
    area: 'Floor area (include units)',
    completion: 'Completion status',
    style: 'Design style',
    palette: 'Colour palette',
  },
  'Project story': {
    brief: 'Client brief',
    concept: 'Design concept',
    scope: 'Scope of work',
    challenge: 'Design challenges',
    solution: 'Design solution',
    materials: 'Materials and finishes',
  },
};
export function sections(project: boolean): Record<string, Record<string, string>> {
  return project ? projectSections : serviceSections;
}
export function extraFields(project: boolean): Record<string, string> {
  return {
    ...Object.fromEntries(
      Object.values(sections(project)).flatMap((group) => Object.keys(group).map((key) => [key, ''])),
    ),
    ...(project ? { featured: '' } : {}),
    related: '',
    chatIntro: '',
    gallery: '[]',
  };
}
export type Photo = {
  id: string;
  alt: string;
  caption: string;
  role: '' | 'Before' | 'After';
  width: number;
  height: number;
};
export function galleryItems(value: string): Photo[] {
  return JSON.parse(value || '[]');
}
export const galleryUrl = (id: string, small = false) => '/api/studio-image?gallery=' + id + (small ? '&thumb=1' : '');
export const maxGallery = (project: boolean) => (project ? 12 : 6);
