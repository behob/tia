import { portfolioDetail } from './portfolio';
import { serviceFaqs, serviceDetails } from './services';
import { site } from './site';

export type OgType = 'website' | 'article';

export interface PageMeta {
  title: string;
  description: string;
  ogImage?: string;
  ogType?: OgType;
  robots?: string;
  schemaType?:
    'home' | 'about' | 'service' | 'portfolio' | 'blog' | 'article' | 'faq' | 'contact' | 'product' | 'utility';
}

interface ResolveMetaInput {
  title?: string;
  description?: string;
  ogImage?: string;
  ogType?: OgType;
  robots?: string;
}

interface JsonLdInput {
  path: string;
  title: string;
  description: string;
  canonicalURL: string;
  ogImageURL: string;
  // Explicit trail for deep routes (e.g. shop categories); replaces the
  // default Home > page breadcrumb when supplied.
  breadcrumb?: { name: string; href: string }[];
}

export const defaultPageMeta = {
  title: `${site.name} - ${site.tagline}`,
  description: `${site.name} transforms your vision into beautifully crafted spaces. Luxury interior design and architecture studio based in Dubai, UAE.`,
  ogImage: '/assets/img/bg-img/slider-img-1.webp',
  ogType: 'website',
  robots: 'index, follow',
  schemaType: 'home',
} as const satisfies PageMeta;

export const routeMeta = {
  '/': {
    title: 'Interior design studio in Dubai - TIA Interior',
    description:
      'Explore Dubai interiors for homes and businesses, browse designs and request a quote for design, fit-out or custom furniture.',
    schemaType: 'home',
  },
  '/about': {
    title: 'About Us - TIA Interior',
    description:
      'Learn about TIA Interior, a luxury interior design and architecture studio based in Dubai with over 26 years of experience.',
    schemaType: 'about',
  },
  '/service': {
    title: 'Residential interior design in Dubai - TIA Interior',
    description:
      'Explore interior design for Dubai apartments and villas, from space planning to finishes. Request a quote for your home.',
    schemaType: 'service',
  },
  '/service-2': {
    title: 'Interior fit-out in Dubai - TIA Interior',
    description:
      'Explore fit-out services for homes and commercial spaces in Dubai and request a quote for your project.',
    schemaType: 'service',
  },
  '/service-3': {
    title: 'Custom furniture in Dubai - TIA Interior',
    description:
      'Explore custom furniture and joinery for Dubai interiors. Share your measurements and preferred finishes to request a quote.',
    schemaType: 'service',
  },
  '/service-details': {
    title: 'Service Details - TIA Interior',
    description: 'Learn more about our comprehensive interior design services.',
    schemaType: 'service',
  },
  '/portfolio': {
    title: 'Our Projects - TIA Interior',
    description:
      'Explore our portfolio of luxury interior design projects across residential, commercial, and hospitality sectors in Dubai.',
    schemaType: 'portfolio',
  },
  '/portfolio-2': {
    title: 'Commercial Projects - TIA Interior',
    description: 'Explore our commercial interior design projects in Dubai.',
    schemaType: 'portfolio',
  },
  '/portfolio-3': {
    title: 'Hospitality Projects - TIA Interior',
    description: 'Explore our hospitality interior design projects in Dubai.',
    schemaType: 'portfolio',
  },
  '/portfolio-details': {
    title: 'Project Details - TIA Interior',
    description: 'Detailed view of our latest interior design project.',
    ogImage: portfolioDetail.heroImage,
    schemaType: 'portfolio',
  },
  '/blog-grid': {
    title: 'Blog - TIA Interior',
    description: 'Read the latest interior design tips, trends, and insights from TIA Interior.',
    schemaType: 'blog',
  },
  '/blog-list': {
    title: 'Blog List - TIA Interior',
    description: 'Read the latest interior design articles and insights.',
    schemaType: 'blog',
  },
  '/blog-standard': {
    title: 'Blog Standard - TIA Interior',
    description: 'Read our latest interior design articles and insights.',
    schemaType: 'blog',
  },
  '/privacy': {
    title: 'Privacy - TIA Interior',
    description: 'How TIA Interior handles project enquiries and personal information.',
    schemaType: 'utility',
  },
  '/contact': {
    title: 'Contact Us - TIA Interior',
    description: "Get in touch with TIA Interior. Let's discuss your next luxury interior design project in Dubai.",
    schemaType: 'contact',
  },
  '/faq': {
    title: 'FAQ - TIA Interior',
    description: 'Frequently asked questions about our interior design services.',
    schemaType: 'faq',
  },
  '/pricing': {
    title: 'Pricing Plans - TIA Interior',
    description: 'Explore our interior design pricing plans tailored to your project needs.',
    schemaType: 'service',
  },
  '/team': {
    title: 'Our Team - TIA Interior',
    description: "Meet the talented team behind TIA Interior's award-winning luxury design projects.",
    schemaType: 'about',
  },
  '/team-details': {
    title: 'Team Details - TIA Interior',
    description: 'Learn more about our team members and their expertise.',
    schemaType: 'about',
  },
  '/gallery-1': {
    title: 'Gallery - TIA Interior',
    description: 'Browse our gallery of stunning interior design projects.',
    schemaType: 'portfolio',
  },
  '/gallery-2': {
    title: 'Interior gallery - TIA Interior',
    robots: 'noindex, follow',
    description: 'Browse our gallery of stunning interior design projects.',
    schemaType: 'portfolio',
  },
  '/admin/media': {
    title: 'Studio media · TIA Interior',
    description: 'Manage studio photographs.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/services': {
    title: 'Services · TIA Interior',
    description: 'Private services management.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/portfolio': {
    title: 'Portfolio · TIA Interior',
    description: 'Private portfolio management.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/studio': {
    title: 'Services and portfolio · TIA Interior',
    description: 'Private editing for services and portfolio pages.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/quote': {
    title: 'Quotation · TIA Interior',
    description: 'Private quotation editor for studio enquiries.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/crm': {
    title: 'CRM board · TIA Interior',
    description: 'Private customer and enquiry management for TIA Interior.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin/blog': {
    title: 'Blog administration · TIA Interior',
    description: 'Private article management for TIA Interior.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/admin': {
    title: 'Shop administration · TIA Interior',
    description: 'Private product and category management for TIA Interior.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/shop': {
    title: 'Interior Design Shop Dubai | TIA Interior',
    description:
      'Explore made-to-measure interiors, furniture, feature walls and joinery in Dubai. Compare supply and installation estimates and request a tailored quote.',
    schemaType: 'product',
  },
  '/shop/directory': {
    title: 'Interior design directory | TIA Interior Dubai',
    description:
      'Browse TIA Interior designs by category, including joinery, bedrooms, architectural details and fitted furniture.',
    schemaType: 'product',
  },
  '/shop-details': {
    title: 'Shop Details - TIA Interior',
    description: 'Product details for our curated furniture collection.',
    schemaType: 'product',
  },
  '/coming-soon': {
    title: 'Coming Soon - TIA Interior',
    description: 'We are working on something amazing. Stay tuned!',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
  '/404': {
    title: 'Page Not Found - TIA Interior',
    description: 'The page you are looking for could not be found.',
    robots: 'noindex, follow',
    schemaType: 'utility',
  },
  '/search': {
    title: 'Search - TIA Interior',
    description: 'Find interior design articles, services and projects.',
    robots: 'noindex, follow',
    schemaType: 'utility',
  },
  '/error-page': {
    title: 'Page Not Found - TIA Interior',
    description: 'The page you are looking for could not be found.',
    robots: 'noindex, nofollow',
    schemaType: 'utility',
  },
} as const satisfies Record<string, PageMeta>;

export function normalizePath(pathname: string): keyof typeof routeMeta | string {
  const pathnameWithoutSlash = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return pathnameWithoutSlash || '/';
}

export function resolvePageMeta(pathname: string, input: ResolveMetaInput = {}) {
  const path = normalizePath(pathname);
  const registeredMeta = Object.prototype.hasOwnProperty.call(routeMeta, path)
    ? routeMeta[path as keyof typeof routeMeta]
    : {};
  const definedInput = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));

  return {
    ...defaultPageMeta,
    ...registeredMeta,
    ...definedInput,
  };
}

export function createSiteJsonLd(siteUrl: string) {
  const socialUrls = site.socials.map((s) => s.href);

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${siteUrl}#organization`,
      name: site.name,
      url: siteUrl,
      logo: new URL('/assets/img/logo/tia.svg', siteUrl).href,
      email: site.email,
      telephone: site.phoneRaw,
      sameAs: socialUrls,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
      url: siteUrl,
      name: site.name,
      publisher: { '@id': `${siteUrl}#organization` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      '@id': `${siteUrl}#local-business`,
      name: site.name,
      description: site.tagline,
      url: siteUrl,
      telephone: site.phoneRaw,
      email: site.email,
      image: new URL('/assets/img/bg-img/slider-img-1.webp', siteUrl).href,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'SkyCourts, Wadi Al Safa 5',
        addressLocality: 'Dubai',
        addressCountry: 'AE',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 25.0797,
        longitude: 55.1409,
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '18:00',
        },
      ],
      sameAs: socialUrls,
    },
  ];
}

export function createPageJsonLd(meta: PageMeta, input: JsonLdInput) {
  const siteUrl = new URL('/', input.canonicalURL).href;
  const path = normalizePath(input.path);
  const page = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${input.canonicalURL}#webpage`,
    url: input.canonicalURL,
    name: input.title,
    description: input.description,
    image: input.ogImageURL,
    isPartOf: { '@id': `${siteUrl}#website` },
    about: { '@id': `${siteUrl}#local-business` },
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: input.breadcrumb
      ? input.breadcrumb.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          item: new URL(crumb.href, siteUrl).href,
        }))
      : [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          ...(path === '/'
            ? []
            : [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: input.title.replace(` - ${site.name}`, ''),
                  item: input.canonicalURL,
                },
              ]),
        ],
  };

  const schemaType = meta.schemaType ?? 'home';
  const extras: unknown[] = [];

  if (schemaType === 'service' && !path.startsWith('/service')) {
    extras.push({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: input.title.replace(` - ${site.name}`, ''),
      description: input.description,
      provider: { '@id': `${siteUrl}#local-business` },
      areaServed: {
        '@type': 'City',
        name: 'Dubai',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Interior design services',
        itemListElement: serviceDetails.map(({ title: name }) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name,
          },
        })),
      },
    });
  }

  if (schemaType === 'faq') {
    extras.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: serviceFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  if (schemaType === 'article' && !path.startsWith('/blog/')) {
    extras.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: input.title.replace(` - ${site.name}`, ''),
      description: input.description,
      image: input.ogImageURL,
      author: {
        '@type': 'Organization',
        name: site.name,
      },
      publisher: { '@id': `${siteUrl}#organization` },
      mainEntityOfPage: input.canonicalURL,
    });
  }

  if (schemaType === 'portfolio' && !path.startsWith('/portfolio')) {
    extras.push({
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: input.title.replace(` - ${site.name}`, ''),
      description: input.description,
      image: input.ogImageURL,
      creator: { '@id': `${siteUrl}#organization` },
    });
  }

  return [page, breadcrumb, ...extras];
}
