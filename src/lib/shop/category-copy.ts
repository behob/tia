// Editorial copy for shop category and subcategory landing pages.
// Server-only: imported by the landing-page loader, never by client
// bundles. Copy describes what the designs are and how an enquiry
// works; it must not invent claims, statistics or guarantees. Prices
// on these pages are indicative supply-and-installation estimates and
// the copy says so wherever a range is shown.

export interface CategoryCopy {
  heading: string;
  intro: string;
}

export const CATEGORY_COPY: Record<string, CategoryCopy> = {
  Bathroom: {
    heading: 'Bathroom designs in Dubai',
    intro:
      'Vanities, powder rooms and spa-style bathrooms designed around how the room is actually used, from illuminated mirrors and floating counters to tiled feature walls. Every design carries an indicative supply-and-installation estimate with its scope stated, so you can compare directions before we measure your bathroom and confirm finishes, fittings and final pricing.',
  },
  Bedroom: {
    heading: 'Bedroom designs in Dubai',
    intro:
      'Headboards, wardrobes, dressing mirrors and complete bedroom schemes for Dubai apartments and villas. Browse by the piece you need or start from a full-room design, check the indicative estimate and scope on each one, then send an enquiry and we will confirm measurements, materials and final pricing for your space.',
  },
  'Before vs After': {
    heading: 'Before and after interior transformations',
    intro:
      'See how plain rooms change with fitted joinery, feature walls, lighting and considered finishes. These before-and-after designs show the direction a renovation can take; enquire about any of them and we will look at your own room, measurements and budget before confirming scope and pricing.',
  },
  'Ceiling Designs': {
    heading: 'Ceiling designs in Dubai',
    intro:
      'Gypsum and wooden ceiling designs that shape how a room feels, from layered coffers and cove lighting to warm timber slats. Each design lists an indicative supply-and-installation estimate and what it covers, so you can shortlist a style before we check ceiling heights, services and final pricing on site.',
  },
  Corner: {
    heading: 'Corner design ideas',
    intro:
      'Corners are where rooms gain character: reading nooks, display shelving, coffee stations and quiet seating built into space that would otherwise sit empty. Browse the designs, compare their indicative estimates, and enquire about the one that fits your corner — we confirm dimensions and finishes before quoting.',
  },
  'Dining Room': {
    heading: 'Dining room designs in Dubai',
    intro:
      'Dining rooms designed for everyday family meals and for hosting, with feature walls, lighting and joinery that set the table scene. Every design shows an indicative estimate and defined scope; send an enquiry and we will tailor the layout, materials and final price to your room.',
  },
  'Entryway & Foyer': {
    heading: 'Entryway and foyer designs in Dubai',
    intro:
      'First impressions, organised: console walls, shoe cabinets, mirrors and lighting that make an entrance feel deliberate instead of cluttered. Compare entryway and foyer designs with indicative supply-and-installation estimates, then enquire and we will confirm measurements, storage needs and final pricing.',
  },
  'Kids Bedroom': {
    heading: 'Kids bedroom designs in Dubai',
    intro:
      'Bedrooms and wardrobes that grow with your child, balancing sleep, study and storage in rooms that often have to do all three. Each design carries an indicative estimate and scope; enquire about a favourite and we will adapt sizes, colours and finishes to your child and your room.',
  },
  Kitchen: {
    heading: 'Kitchen designs in Dubai',
    intro:
      'Kitchen islands, crockery units and tiled finishes for kitchens that work as hard as they look. Browse the designs with indicative supply-and-installation estimates, then send an enquiry — we confirm your layout, appliances, materials and final pricing after reviewing measurements.',
  },
  Lighting: {
    heading: 'Chandelier and lighting designs',
    intro:
      'Statement chandeliers that anchor a room, chosen for scale as much as style. Browse the designs, note the indicative estimate on each, and enquire about the one you like; we will confirm ceiling height, fixing and dimming requirements before final pricing.',
  },
  'Partitions & Dividers': {
    heading: 'Partitions and room dividers in Dubai',
    intro:
      'Decorative and glass dividers that separate living, dining and work areas without closing them off — a practical answer for open-plan Dubai apartments and villas. Every design shows an indicative estimate and scope; enquire and we will confirm fixing, materials and final pricing for your space.',
  },
  Railings: {
    heading: 'Balcony and staircase railings',
    intro:
      'Railings that are safety equipment and design detail at the same time, for balconies and staircases. Compare the designs and their indicative estimates, then enquire — we measure the run, confirm materials and finishes, and price the fabrication and installation properly.',
  },
  Staircase: {
    heading: 'Staircase designs in Dubai',
    intro:
      'Staircases and under-stair joinery that turn circulation space into part of the interior, from sculpted flights to storage tucked beneath. Browse designs with indicative supply-and-installation estimates and enquire about a direction; final pricing follows a site measure and material selection.',
  },
  'Villa Entrance': {
    heading: 'Villa entrance, front door and gate designs',
    intro:
      'Front doors and gates that set the tone for the whole villa, balancing privacy, security and kerb appeal. Each design lists an indicative estimate and scope; send an enquiry and we will confirm opening sizes, materials, automation options and final pricing.',
  },
  Walls: {
    heading: 'Feature wall designs in Dubai',
    intro:
      'TV walls, moulding, marble, mirror, LED and sculpted feature walls — the fastest way to change how a room feels without rebuilding it. With hundreds of designs to compare, start with a subcategory below, check the indicative estimate and scope, then enquire and we will confirm your wall dimensions and finishes.',
  },
};

// Enriched intros for the largest subcategories. The rest use the
// template in subcategoryIntro(); enrich here as copy is approved.
export const SUBCATEGORY_COPY: Record<string, string> = {
  'Decorative Dividers':
    'Decorative dividers in metal, timber and patterned panels that zone open-plan rooms while keeping light and sightlines. Browse the designs, compare indicative estimates, and enquire about the pattern that suits your space — we confirm fixing points and finishes before final pricing.',
  'Entryway Foyer':
    'Complete foyer compositions combining console, mirror, lighting and storage, designed as one considered entrance rather than separate pieces. Each design shows an indicative supply-and-installation estimate; enquire and we will adapt the layout to your entrance width and storage needs.',
  'LED Feature Walls':
    'Backlit and LED-lined feature walls that change character after dark, from soft cove glows to defined light lines. Compare designs and indicative estimates, then enquire — we confirm power points, dimming and finishes for your wall before quoting.',
  'Moulding Walls':
    'Classic wall moulding and panelling that adds proportion and shadow lines to living rooms, bedrooms and hallways. Browse the profiles, check the indicative estimate on each design, and enquire; final pricing depends on wall size, profile choice and paint finish.',
  Staircase:
    'Staircase designs from floating treads to fully panelled flights, treated as a feature of the home rather than a utility. Every design carries an indicative estimate and scope; enquire and we will measure the flight and confirm structure, materials and final pricing.',
  Headboards:
    'Upholstered and panelled headboards that set the tone for the whole bedroom, sized to your bed and wall. Compare designs and indicative estimates, then enquire — we confirm fabric, dimensions and any integrated lighting before final pricing.',
  'Bathroom Vanity':
    'Bathroom vanities with integrated basins, mirrors and storage, designed around daily routines and easy cleaning. Each design lists an indicative supply-and-installation estimate for the stated scope; enquire and we will confirm plumbing positions, finishes and final pricing.',
  'TV Walls':
    'TV walls that hide cables, frame the screen and give the living room a focal point, in marble, timber, fluted panels and backlit finishes. Browse designs with indicative estimates and enquire about a favourite; we confirm screen size, wall dimensions and finishes before quoting.',
  Gates:
    'Villa gates in metal and mixed materials, balancing privacy, security and the look of the boundary from the street. Compare designs and indicative estimates, then enquire — we confirm opening width, automation and finish before final pricing.',
  Wardrobes:
    'Fitted wardrobes planned around what you actually store, from hinged and sliding doors to open dressing layouts. Every design shows an indicative estimate and scope; enquire and we will measure your wall and confirm internal layout, finishes and final pricing.',
  'Gypsum Ceilings':
    'Gypsum ceiling designs with coffers, trays and cove lighting that give rooms height and definition. Browse the designs, compare indicative estimates, and enquire — we check ceiling height, AC and lighting positions before confirming scope and final pricing.',
  'Glass Dividers':
    'Framed and fluted glass dividers that separate areas while sharing light, well suited to home offices, dining rooms and majlis spaces. Each design carries an indicative estimate; enquire and we will confirm glass type, framing and fixing for your opening.',
};

export function categoryCopy(category: string): CategoryCopy {
  return (
    CATEGORY_COPY[category] ?? {
      heading: category + ' designs in Dubai',
      intro:
        'Browse ' +
        category.toLowerCase() +
        ' designs from the TIA Interior library. Every design shows an indicative supply-and-installation estimate with its scope stated; send an enquiry about the ones you like and we will confirm measurements, materials and final pricing.',
    }
  );
}

export function subcategoryIntro(category: string, group: string): string {
  return (
    SUBCATEGORY_COPY[group] ??
    'Explore ' +
      group.toLowerCase() +
      ' designs within our ' +
      category.toLowerCase() +
      ' collection. Each design carries an indicative supply-and-installation estimate and a defined scope, so you can compare options before sending an enquiry — we then confirm measurements, materials and final pricing for your space in Dubai.'
  );
}
