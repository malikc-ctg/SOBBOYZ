/**
 * Sea of Blue public site copy.
 *
 * All marketing text lives here so it can be edited without touching
 * components. Copy rules: no em dashes, no emojis, Canadian spelling,
 * sentence case (CSS handles any uppercase styling).
 *
 * Items wrapped in show(...) are [CONFIRM] items. They stay hidden until
 * approved (see content/flags.ts and CONTENT_TODO.md).
 */
import { show } from './flags';

/* ------------------------------------------------------------------ */
/* Company facts                                                       */
/* ------------------------------------------------------------------ */

export const company = {
  name: 'Sea of Blue',
  legalName: 'Sea of Blue Inc.',
  slogan: 'Trusted Hands, Flawless Finish.',
  positioning: 'Cleaning and facility services for homes, job sites and buildings across the GTA.',
  locality: 'Milton',
  region: 'ON',
  regionName: 'Ontario',
  country: 'CA',
  phoneDisplay: '(437) 475-1622',
  phoneTel: 'tel:+14374751622',
  phoneSms: 'sms:4374751622',
  phoneE164: '+1-437-475-1622',
  /** [CONFIRM] the seaofblue.ca mailbox receives mail. */
  email: 'info@seaofblue.ca',
  emailConfirmed: false,
  /** [CONFIRM] hours. */
  hours: '7 days a week, 9 AM to 9 PM',
  hoursConfirmed: false,
  openingHoursSchema: 'Mo-Su 09:00-21:00',
  /** [CONFIRM] background checks apply to every cleaner today. */
  backgroundCheckedConfirmed: false,
  siteUrl: 'https://seaofblue.ca',
  logo: '/logo.png',
  googleBusinessUrl: 'https://share.google/idwG7L4C73wcwCYFw',
  social: {
    instagram: 'https://www.instagram.com/seaofbluecanada/',
    facebook: 'https://www.facebook.com/profile.php?id=61590936483331',
    tiktok: 'https://www.tiktok.com/@seaofbluecanada',
  },
};

export const showEmail = () => show(company.emailConfirmed);
export const showHours = () => show(company.hoursConfirmed);
export const showBackgroundChecked = () => show(company.backgroundCheckedConfirmed);

/* ------------------------------------------------------------------ */
/* Service areas                                                       */
/* ------------------------------------------------------------------ */

export const serviceAreas = {
  residential: ['Milton', 'Mississauga', 'Oakville', 'Burlington', 'Brampton', 'Toronto', 'Caledon', 'Orangeville', 'Guelph'],
  commercial: [
    'Toronto', 'Mississauga', 'Brampton', 'Vaughan', 'Markham', 'Richmond Hill', 'Etobicoke', 'North York',
    'Scarborough', 'Oakville', 'Burlington', 'Milton', 'Pickering',
  ],
  byProject: ['Kitchener', 'Waterloo', 'Cambridge', 'Guelph', 'Hamilton', 'Barrie'],
  schema: [
    'Milton',
    'Mississauga',
    'Oakville',
    'Burlington',
    'Brampton',
    'Toronto',
    'Hamilton',
    'Halton Hills',
    'Guelph',
    'Cambridge',
    'Markham',
    'Richmond Hill',
    'Pickering',
    'Oshawa',
  ],
};

/* ------------------------------------------------------------------ */
/* Guarantee and service policy (exact wording, do not expand)         */
/* ------------------------------------------------------------------ */

export const policy = {
  residentialName: 'Flawless Finish Guarantee',
  residential:
    "If something in your package was missed, text us photos within 48 hours of your clean and we'll come back and fix it. Normal day-to-day mess after we leave, and pet or traffic wear, aren't covered.",
  commercial:
    'Report any in-scope deficiency in writing with photos within 24 hours. We verify it and correct it. Work outside the agreed scope is quoted as additional work.',
  absences:
    "If a cleaner is out, a trained replacement covers the visit. If we can't cover it, we tell you and reschedule, and you aren't billed for the missed visit.",
};

/* ------------------------------------------------------------------ */
/* Navigation, footer, mobile bar                                      */
/* ------------------------------------------------------------------ */

/** `note` is the short description shown under a link inside a dropdown. */
type NavLink = { href: string; label: string; note?: string; requiresProjects?: boolean };
/** A label with `links` renders as a dropdown in the header. */
type NavGroup = { label: string; links: NavLink[] };

const navItems: (NavLink | NavGroup)[] = [
  { href: '/', label: 'Home' },
  {
    label: 'Services',
    links: [
      { href: '/construction', label: 'Construction', note: 'Rough, pre-final and final turnover cleans' },
      { href: '/property-management', label: 'Property management', note: 'Common areas, porters and turnovers' },
      { href: '/commercial', label: 'Commercial', note: 'Stores, offices, clinics and gyms' },
      { href: '/residential', label: 'Residential', note: 'Five packages with online pricing' },
    ],
  },
  { href: '/projects', label: 'Projects', requiresProjects: true },
  { href: '/about', label: 'About' },
  { href: '/#reviews', label: 'Reviews' },
  { href: '/blog', label: 'Blog' },
];

export const nav = {
  items: navItems,
  cta: 'Get a quote',
  logoAlt: 'Sea of Blue',
  menuLabel: 'Menu',
};

/** Where "Get a quote" goes on each page. */
export const quoteTargetFor = (path: string) => {
  switch (path) {
    case '/':
      return '#quote';
    case '/construction':
    case '/property-management':
    case '/commercial':
      return '#cform';
    case '/vendor-info':
      return '#request';
    case '/residential':
      return '/?for=home#quote';
    default:
      return '/#quote';
  }
};

export const footer = {
  description: () =>
    showBackgroundChecked()
      ? 'Cleaning and facility services for homes, job sites and buildings across the GTA. $5M liability coverage, WSIB registered, background-checked crews.'
      : 'Cleaning and facility services for homes, job sites and buildings across the GTA. $5M liability coverage, WSIB registered.',
  serviceAreasHeading: 'Service areas',
  serviceAreasText: () => {
    const all = Array.from(new Set([...serviceAreas.residential, ...serviceAreas.commercial, ...serviceAreas.byProject]));
    return all.join(', ') + '.';
  },
  services: {
    heading: 'Services',
    links: [
      { href: '/construction', label: 'Construction cleaning' },
      { href: '/property-management', label: 'Property management' },
      { href: '/commercial', label: 'Commercial cleaning' },
      { href: '/residential', label: 'Residential cleaning' },
      { href: '/commercial#floor-care', label: 'Floor care' },
      { href: '/residential#add-ons', label: 'Junk removal' },
    ],
  },
  companyCol: {
    heading: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/projects', label: 'Projects', requiresProjects: true },
      { href: '/vendor-info', label: 'Vendor info' },
      { href: '/blog', label: 'Blog' },
      { href: '/apply', label: 'Careers' },
      { href: '/terms', label: 'Terms' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
  contact: {
    heading: 'Contact',
    call: `Call ${company.phoneDisplay}`,
    text: 'Text us',
  },
  socialLabels: {
    instagram: 'Instagram',
    facebook: 'Facebook',
    tiktok: 'TikTok',
    googleReviews: 'Google reviews',
  },
  copyright: `© 2026 ${company.legalName} All rights reserved.`,
  /** Required by the licence of the map data behind the footer skyline. */
  skylineCredit: {
    label: 'Skyline map data © OpenStreetMap, Overture Maps',
    href: 'https://www.openstreetmap.org/copyright',
  },
  findUsHeading: 'Find us',
  followUsHeading: 'Follow us',
  location: 'Milton, Ontario.',
};

export const mobileBar = { call: 'Call', text: 'Text', quote: 'Quote' };

/* ------------------------------------------------------------------ */
/* Shared trust items                                                  */
/* ------------------------------------------------------------------ */

export type TrustItem = { title: string; sub: string };

/** Trust row under the homepage form. Four items to fill the existing grid. */
export const trustRow = {
  home: (): TrustItem[] => [
    { title: 'Liability insured', sub: '$5M coverage on every job' },
    showBackgroundChecked()
      ? { title: 'Background-checked', sub: 'Every cleaner' }
      : { title: 'Before and after photos', sub: 'Every job documented' },
    { title: 'WSIB registered', sub: 'Registered in Ontario' },
    { title: 'Flawless Finish Guarantee', sub: 'Text photos within 48 hours' },
  ],
  b2b: (): TrustItem[] => [
    { title: '$5M liability', sub: 'Commercial general liability' },
    { title: 'WSIB registered', sub: 'Clearance on request' },
    { title: 'COI on request', sub: 'Additional insured available' },
    { title: 'Field supervisor', sub: 'On site for project work' },
  ],
};

/* ------------------------------------------------------------------ */
/* SEO                                                                 */
/* ------------------------------------------------------------------ */

export const seo: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Cleaning and Facility Services in the GTA | Sea of Blue',
    description:
      'Post-construction, commercial, property management and home cleaning across the GTA. $5M insured, WSIB registered. Get a quote online.',
  },
  '/construction': {
    title: 'Post-Construction Cleaning for GTA Contractors | Sea of Blue',
    description:
      'Daily, rough, pre-final and final turnover cleans for general contractors. Field supervisor on site, $5M liability, WSIB registered.',
  },
  '/property-management': {
    title: 'Property Management Cleaning, Porter and Super Services | Sea of Blue',
    description:
      'Common area cleaning, porters, superintendent services and turnovers for GTA condo, rental and commercial buildings.',
  },
  '/commercial': {
    title: 'Commercial Cleaning for Stores, Offices and Clinics | Sea of Blue',
    description:
      'Recurring janitorial, floor care and deep cleans for GTA businesses. Insured, WSIB registered, inspected on a schedule.',
  },
  '/residential': {
    title: 'House Cleaning in Milton, Mississauga and the GTA | Sea of Blue',
    description: '',
  },
  '/projects': {
    title: 'Projects | Sea of Blue',
    description: 'Recent post-construction, commercial and property management cleaning projects across the GTA.',
  },
  '/about': {
    title: 'About Us | Sea of Blue Cleaning, Milton Ontario',
    description:
      'Sea of Blue is a cleaning and facility services company based in Milton, Ontario, serving homes, job sites and buildings across the GTA.',
  },
  '/vendor-info': {
    title: 'Vendor and Prequalification Information | Sea of Blue',
    description:
      'Insurance, WSIB, Health and Safety and supervision documents for general contractors and property managers.',
  },
  '/blog': {
    title: 'Cleaning Guides for Contractors and Businesses | Sea of Blue Blog',
    description:
      'Practical cleaning guides for GTA contractors, property managers and businesses, from the Sea of Blue crew in Milton.',
  },
  '/quote': {
    title: 'Get a Cleaning Quote | Sea of Blue',
    description: 'Get a home cleaning quote online from Sea of Blue. Pick a package, add your home details and book.',
  },
};
// Residential description depends on the background-check confirmation.
seo['/residential'].description = showBackgroundChecked()
  ? 'Five cleaning packages with every task listed and an online price in about a minute. Background-checked, insured cleaners.'
  : 'Five cleaning packages with every task listed and an online price in about a minute. Insured, WSIB registered cleaners.';

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export const reviews = {
  /** Confirmed real Google reviews supplied by the user. */
  sourceConfirmed: true,
  sourceLabel: 'Google review',
  /** [CONFIRM] live review count and Google Business Profile link. */
  liveCount: null as number | null,
  items: [
    {
      name: 'Romoy Brown',
      context: 'Post-construction clean',
      quote:
        "We hired Sea of Blue for post-construction cleaning on one of our projects in the GTA, and the experience was excellent. Their team handled the construction cleanup, detailed finishing, and final cleaning efficiently, leaving the site ready for turnover. Communication was professional, scheduling was straightforward, and the quality of work met our expectations. It's not always easy finding a reliable commercial cleaning company in the Greater Toronto Area that understands construction timelines, but Sea of Blue delivered. We would definitely recommend them to other general contractors, builders, and developers looking for dependable post-construction cleaning services in Ontario.",
    },
    {
      name: 'Derrell Thomson',
      context: 'Commercial facility',
      quote:
        'Sea of Blue does an excellent job keeping our food processing facility clean and sanitary. Their cleaning team is professional, reliable, and pays close attention to detail. They take pride in their work and ensure that our facility maintains a high standard of cleanliness and hygiene, which is especially important in a food processing environment.',
    },
    {
      name: 'Aruveka Balamurali',
      context: 'Residential clean',
      quote:
        "Sea of Blue did a great job cleaning our home. The team was kind, professional, and paid attention to the little details. I'm rlly happy with the service and would definitely recommend them to anyone looking for a reliable cleaning service.",
    },
    {
      name: 'Biraj Xettri',
      context: 'Residential clean',
      quote:
        "Great cleaning service! The team was professional, friendly, and very thorough. Everything was left spotless, and they paid attention to the small details. I'm very happy with the service and would definitely recommend this company to anyone looking for a reliable cleaning service.",
    },
    {
      name: 'Lina',
      context: 'Residential clean',
      quote:
        'They did a great job cleaning. Very friendly service. I would recommend them to a friend. Reasonably priced as well!',
    },
    {
      name: 'Bushra M. Khan',
      context: 'Deep Clean',
      quote:
        'Excellent service! The team was friendly, efficient, and did a great job. I was especially impressed with the deep cleaning of the kitchen and bathroom. They looked fresh and spotless. Highly recommended!',
    },
    {
      name: 'Nathalie Toussaint',
      context: 'Standard Clean',
      quote: 'Professional, fast response, and amazing job. Will definitely use again.',
    },
    {
      name: 'Jessica R.',
      context: 'Brampton, Move-Out',
      quote:
        'Hired them for a move-out clean on a rental property that was left in terrible shape. They brought it back to landlord grade in an afternoon. No hidden fees, the price I got online was exactly what I paid.',
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Clients and logos                                                   */
/* ------------------------------------------------------------------ */

/** [CONFIRM] written permission per logo, correct JLL entity name. */
export const logoWall = {
  label: 'Trusted by teams at',
  confirmed: false,
  logos: [
    { name: 'Anytime Fitness', src: '/images/logos/anytime-fitness.svg' },
    { name: 'Terco Construction', src: '/images/logos/terco-construction.svg' },
    { name: 'Alterra', src: '/images/logos/alterra.svg' },
    { name: 'HKC Construction', src: '/images/logos/hkc-construction.svg' },
    { name: 'JLL', src: '/images/logos/jll.svg' },
  ],
};

export type ClientItem = { name: string; location: string; scope: string; confirmed: boolean };

export const pmClients: ClientItem[] = [
  { name: 'Hullmark', location: '109 to 117 George St, Toronto', scope: 'Daily cleaning at 109 and 111, twice-weekly cleaning plus window and lot cleaning at 117.', confirmed: false },
  { name: 'M&R Holdings', location: 'Property management client', scope: 'Property management cleaning services.', confirmed: false },
  { name: 'Celeste Condominiums', location: 'George St, Toronto · In progress', scope: 'Post-construction clean plus ongoing janitorial support, for Alterra.', confirmed: false },
];

export const commercialClients: ClientItem[] = [
  { name: 'Canadian Tire', location: 'PartSource, Brampton and Guelph', scope: 'Weekly cleaning, site cleanups and floor care.', confirmed: false },
  { name: 'Kal Tire', location: 'Brampton', scope: 'Weekly commercial cleaning.', confirmed: false },
  { name: 'HearCANADA', location: 'Milton', scope: 'Weekly janitorial at a newly built location.', confirmed: false },
];

/* ------------------------------------------------------------------ */
/* Homepage                                                            */
/* ------------------------------------------------------------------ */

export const home = {
  hero: {
    kicker: 'Cleaning and facility services, GTA',
    h1: 'Cleaning and facility services in Milton and the GTA',
    tagline: company.slogan,
    lede: company.positioning,
    primaryCta: 'Get a quote',
    secondaryCta: 'Text us instead',
  },
  whatWeDo: {
    kicker: 'What we do',
    heading: 'What we do',
    intro: 'One company for the clean before handover, the clean after move-in, and every week after that.',
    /** The navy feature card stays in slot 3 to keep the existing grid rhythm. */
    featureIndex: 2,
    cards: [
      { title: 'Construction cleaning', label: 'For general contractors', body: 'Daily, rough, pre-final and final turnover cleans, booked by phase or start to finish.', link: 'See construction cleaning', href: '/construction' },
      { title: 'Property management', label: 'For property managers', body: 'Common areas, day and night porters, superintendent services, turnovers and clean-outs.', link: 'See property management', href: '/property-management' },
      { title: 'Commercial cleaning', label: 'For businesses', body: 'Recurring janitorial and one-time deep cleans for stores, offices, clinics and gyms.', link: 'See commercial cleaning', href: '/commercial' },
      { title: 'Residential cleaning', label: 'For homes', body: 'Five packages with every task listed and an online price in about a minute.', link: 'See residential cleaning', href: '/residential' },
      { title: 'Floor care', label: 'Add to any service', body: 'Strip and wax, carpet cleaning and window cleaning for homes and commercial spaces.', link: 'See floor care', href: '/commercial#floor-care' },
      { title: 'Junk removal', label: 'Homes and businesses', body: 'Furniture, appliances and clutter hauled away and disposed of, priced flat before we start.', link: 'See add-ons', href: '/residential#add-ons' },
    ],
  },
  recentProjects: {
    kicker: 'Our work',
    heading: 'Recent projects',
    slugs: ['tim-hortons-1-richmond', 'splitsville-pickering', 'anytime-fitness-gerrard'],
    link: 'See all projects',
  },
  why: {
    kicker: 'Why Sea of Blue',
    heading: 'Most cleaning companies make you chase this. We hand it over.',
    blocks: [
      { big: '60s', title: 'Your home price in about a minute', body: 'Get a written price online without an in-home estimate.' },
      { big: '$5M', title: 'Liability coverage', body: 'WSIB registered, with a certificate of insurance on request for any site or building.' },
      { big: 'Photos', title: 'Before and after, every job', body: 'Every project is documented so you can see exactly what was done.' },
    ],
  },
  areas: {
    kicker: 'Service areas',
    heading: 'Across the GTA and beyond',
    body: 'Homes across Halton, Peel, Toronto and Guelph. Construction and commercial work across the GTA and Golden Horseshoe, and further by project.',
  },
  reviews: {
    kicker: 'Client feedback',
    heading: 'What our clients say',
  },
};

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

export const about = {
  hero: {
    kicker: 'About us',
    h1: company.slogan,
    lede: `${company.name} is a cleaning and facility services company based in ${company.locality}, ${company.regionName}. We look after homes, job sites and buildings across the GTA.`,
    primaryCta: 'Get a quote',
    secondaryCta: `Call ${company.phoneDisplay}`,
    badges: ['Based in Milton', '$5M liability coverage', 'WSIB registered'],
  },
  who: {
    kicker: 'Who we work with',
    heading: 'One company, four kinds of clients',
    intro: home.whatWeDo.intro,
    /** The four core services. Floor care and junk removal are add-ons. */
    cards: home.whatWeDo.cards.slice(0, 4),
  },
  how: {
    kicker: 'How we work',
    heading: 'What you can hold us to',
    blocks: [
      { title: 'Photos on every job', body: 'Before and after photos document each project, so you can see exactly what was done.' },
      { title: 'We cover absences', body: policy.absences },
      { title: policy.residentialName, body: `For homes: ${policy.residential}` },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Construction                                                        */
/* ------------------------------------------------------------------ */

export const construction = {
  hero: {
    kicker: 'Construction cleaning',
    h1: 'Post-construction cleaning for general contractors',
    lede: 'Daily, rough, pre-final and final turnover cleans across the GTA, for retail fit-outs, restaurants, gyms, healthcare, offices and condos.',
    primaryCta: 'Send us your bid documents',
    secondaryCta: `Call ${company.phoneDisplay}`,
    badges: ['$5M liability coverage', 'WSIB registered', 'Written H&S policy', 'Field supervisor on site', 'COI on request'],
  },
  phases: {
    kicker: 'Cleaning phases',
    heading: 'Book one phase or all four',
    cards: [
      { title: 'Daily construction clean', body: 'Ongoing site cleaning while trades are working, keeping the space safe and inspection-ready.' },
      { title: 'Rough clean', body: 'After major trades finish. Debris removal and drywall dust cleanup.' },
      { title: 'Pre-final clean', body: 'After finishing trades. Paint splatter, adhesive and fixture dust removal.' },
      { title: 'Final turnover clean', body: 'After all construction is complete. Detailed clean to occupancy and handover standard.' },
    ],
    note: 'Already have a crew for the rough clean? Book the final only.',
    detailing: 'Window and fixture detailing is available with any phase.',
  },
  finishing: {
    confirmed: false,
    title: 'Finishing work',
    body: 'Prime and painting, drywall patch and repair, booked alongside your cleaning scope.',
  },
  projectTypes: {
    kicker: 'Project types',
    heading: 'Sites we clean',
    items: ['Retail fit-outs and rollouts', 'Restaurants and QSR', 'Fitness centres', 'Medical and dental clinics', 'Offices', 'Condominiums', 'Renovations'],
  },
  process: {
    kicker: 'The process',
    heading: 'From scope to handover',
    steps: [
      { title: 'Send the scope', body: 'Drawings, ITB, square footage and schedule. A walkthrough if the job needs one.' },
      { title: 'Get a priced proposal', body: 'Priced by phase and square foot, with exclusions stated up front.' },
      {
        title: 'Clean, document, hand over',
        body: 'A field supervisor runs every project and every phase is photographed. Deficiencies reported in writing with photos within 24 hours are verified and corrected. Touch-ups after the final clean are billed hourly at the rate in your proposal.',
      },
    ],
  },
  recentProjects: {
    kicker: 'Our work',
    heading: 'Recent projects',
    slugs: ['tim-hortons-1-richmond', 'splitsville-pickering', 'anytime-fitness-gerrard', 'canna-cabana'],
    link: 'See all projects',
  },
  vendor: {
    kicker: 'Vendor documents',
    heading: 'Get on your vendor list today',
    body: 'We send a prequalification package with a certificate of insurance naming you as additional insured, our WSIB clearance certificate, our Health and Safety policy and our staffing and supervision protocol.',
    button: 'Request our prequal package',
    href: '/vendor-info#request',
  },
  faq: () => [
    { q: 'Can we book just the final clean?', a: 'Yes. Book any single phase, or all of them.' },
    {
      q: 'Can you work after hours or around trades?',
      // [CONFIRM] nights and weekends
      a: show(false)
        ? 'Yes. We schedule around your trades and site access, including nights and weekends.'
        : 'Yes. We schedule around your trades and site access.',
    },
    { q: 'Will you name us as additional insured?', a: 'Yes. We send a certificate of insurance for each project.' },
    { q: 'Who is on site?', a: 'A field supervisor runs every project and is your single point of contact.' },
    { q: 'What happens if something is missed at handover?', a: 'Send it in writing with photos within 24 hours. We verify it and fix anything in scope.' },
    { q: 'How far do you travel?', a: 'The GTA and Golden Horseshoe regularly, and further in Ontario by project.' },
  ],
  form: { kicker: 'Start here', heading: 'Send us your bid documents' },
};

/* ------------------------------------------------------------------ */
/* Property management                                                 */
/* ------------------------------------------------------------------ */

export const propertyManagement = {
  hero: {
    kicker: 'Property management',
    h1: 'One vendor for your buildings',
    lede: 'Common area cleaning, porter and superintendent services, turnovers and post-renovation cleans for condo, rental and commercial properties.',
    primaryCta: 'Book a walkthrough',
    secondaryCta: `Call ${company.phoneDisplay}`,
    badges: ['$5M liability coverage', 'WSIB registered', 'COI per building', 'Scheduled inspections', 'Written H&S policy'],
  },
  services: {
    kicker: 'Services',
    heading: 'Everything your buildings need',
    featureIndex: 2,
    cards: () => [
      { title: 'Common area cleaning', label: 'Scheduled', body: 'Lobbies, hallways, elevators, stairwells, amenity rooms and washrooms, on a set schedule.' },
      { title: 'Day and night porter', label: 'On site', body: 'On-site porters for lobbies, garbage rooms, spills and resident traffic.' },
      {
        title: 'Superintendent services',
        label: 'Building operations',
        // [CONFIRM] scope wording
        body: show(false)
          ? 'Building super coverage for day-to-day operations and resident issues.'
          : 'Building superintendent services for your property.',
      },
      { title: 'Turnovers and end-of-tenancy', label: 'Units', body: 'Move-out cleans that get units ready for the next tenant.' },
      { title: 'Hoarding and heavy clean-outs', label: 'Units', body: 'Clear, clean and reset units that need more than a standard clean.' },
      { title: 'Post-renovation and floor care', label: 'Units and common areas', body: 'Cleans after unit or common area work, plus strip and wax and carpet cleaning.' },
    ],
  },
  process: {
    kicker: 'The process',
    heading: 'How we take on a building',
    steps: [
      { title: 'Walk the building', body: 'We walk the property with you and confirm the scope, schedule and access.' },
      { title: 'Get a proposal per building', body: 'Each building gets its own written scope and price, with a COI naming you or the owner as required.' },
      { title: 'Inspections and spot checks', body: 'Every recurring account gets scheduled inspections and unannounced spot checks.' },
    ],
  },
  coverage: {
    kicker: 'Coverage',
    heading: 'Coverage you can count on',
    body: policy.absences,
  },
  clients: { kicker: 'Clients', heading: 'Buildings we look after' },
  faq: [
    { q: 'Do you provide a COI for each building?', a: 'Yes, naming the property manager or owner as required.' },
    { q: 'How do you supervise recurring cleaning?', a: 'Scheduled inspections and unannounced spot checks.' },
    { q: 'What if a cleaner is sick?', a: policy.absences },
    { q: 'Can you take over from our current vendor?', a: 'Yes. We walk the building, match or improve the current scope, and set a start date.' },
  ],
  form: { kicker: 'Start here', heading: 'Book a walkthrough' },
};

/* ------------------------------------------------------------------ */
/* Commercial                                                          */
/* ------------------------------------------------------------------ */

export const commercial = {
  hero: {
    kicker: 'Commercial cleaning',
    h1: 'Commercial cleaning for stores, offices and clinics',
    lede: 'Recurring janitorial, floor care and one-time deep cleans for businesses across the GTA.',
    primaryCta: 'Book a walkthrough',
    secondaryCta: `Call ${company.phoneDisplay}`,
    badges: () => [
      '$5M liability coverage',
      'WSIB registered',
      ...(showBackgroundChecked() ? ['Background-checked staff'] : []),
      'COI on request',
      'Scheduled inspections',
    ],
  },
  verticals: {
    kicker: 'Who we serve',
    heading: 'Four kinds of spaces, one written scope',
    cards: [
      { title: 'Retail and automotive', body: 'Sales floors, service counters, washrooms and back rooms, scheduled around opening hours.' },
      { title: 'Offices', body: 'Nightly, several times a week, weekly or bi-weekly, with supply restocking.' },
      { title: 'Clinics and medical', body: 'Exam rooms, waiting areas and washrooms cleaned to a consistent written scope.' },
      { title: 'Gyms and hospitality', body: 'Floors, equipment areas, change rooms and washrooms.' },
    ],
  },
  floorCare: {
    kicker: 'Floor care',
    heading: 'Floor care and windows',
    title: 'Strip and wax, carpets and windows',
    body: 'Strip and wax, carpet cleaning and window cleaning, as part of your program or as a one-time job.',
    items: ['Strip and wax', 'Carpet cleaning', 'Window cleaning', 'One-time deep cleans'],
  },
  process: {
    kicker: 'The process',
    heading: 'Walkthrough, proposal, inspected cleaning',
    steps: () => [
      { title: 'Walk the space', body: 'About 30 minutes on site. We measure, note fixtures and finishes, and confirm your priorities and schedule windows.' },
      {
        title: 'Get a proposal',
        // [CONFIRM] "inside two business days"
        body: show(false)
          ? 'Scope of work and per-visit pricing in one written proposal, inside two business days.'
          : 'Scope of work and per-visit pricing in one written proposal.',
      },
      { title: 'Inspected and documented', body: `Scheduled inspections and text-based issue reporting. ${policy.commercial}` },
    ],
  },
  clients: { kicker: 'Clients', heading: 'Businesses we clean for' },
  form: { kicker: 'Start here', heading: 'Book your walkthrough' },
};

/* ------------------------------------------------------------------ */
/* Residential                                                         */
/* ------------------------------------------------------------------ */

export const residential = {
  hero: {
    kicker: 'Residential cleaning',
    h1: 'Five packages. Every task listed. Nothing left to interpretation.',
    lede: 'Five packages. Every task listed. Each package includes everything in the one before it.',
    primaryCta: 'Get my price',
    secondaryCta: `Call ${company.phoneDisplay}`,
  },
  inheritNote:
    "Each package includes everything in the one before it. Your exact price is generated from your home's size in the instant quote.",
  priceNote: "Priced by your home's size and bathrooms.",
  cta: 'Get my price',
  packages: [
    { name: 'Standard', tag: 'Recurring eligible', items: ['Dust all reachable surfaces', 'Vacuum and mop all floors', 'Kitchen counters and backsplash behind stove', 'Exterior of all appliances and stovetop', 'Bathrooms: toilet, tub, shower, sink, mirror', 'Beds made, linens straightened', 'Trash emptied and relined', 'High-touch points wiped'] },
    { name: 'Standard Plus', tag: 'Recurring eligible', items: ['Everything in Standard, plus:', 'Baseboards throughout', 'Inside microwave', 'Full backsplash and cabinet fronts', 'Light fixtures and reachable ceiling fans', 'Interior doors and window sills spot cleaned', 'Grout spot-scrub in shower', 'Vacuum under reachable furniture edges'] },
    { name: 'Deep Clean', tag: 'One-time detail reset', items: ['Everything in Standard Plus, plus:', 'Inside oven and inside fridge', 'Behind and under movable furniture', 'Full grout scrub, shower descale', 'Full interior window glass', 'Baseboards and door frames fully washed', 'Range hood degreased', 'Vents and light fixtures wiped'] },
    { name: 'Full Reset', tag: 'Occupied property', items: ['Everything in Deep Clean, plus:', 'Inside all cabinets and drawers, emptied', 'Inside closets, shelving and floors', 'Wall spot-washing, reachable height', 'Window tracks and sills, full clean', 'Switch plates and outlet covers', 'Garage or balcony sweep if applicable'] },
    { name: 'Move-In / Move-Out', tag: 'Vacant unit only', items: ['Everything in Full Reset, on a vacant unit:', 'Every cabinet, drawer, and closet interior', 'Full wall spot-wash where reachable', 'All window tracks, sills, and interior glass', 'All baseboards, frames, fixtures, switch plates', 'Inside all appliances included in the unit', 'Landlord, realtor, and closing grade finish'] },
  ],
  pricingNote:
    'Homes are priced by square footage. Detail packages on larger homes are billed hourly and quoted as a range, confirmed on arrival once your cleaner sees actual condition.',
  addOns: {
    kicker: 'Add-ons',
    heading: 'Add to any package',
    note: 'Add-ons stack on any package. Prices shown are starting rates from our current rate card and are confirmed in your written quote.',
    tag: 'Stack on any package',
    // Prices come from lib/pricing/constants.ts (ADD_ONS) and junk-removal-calculator.ts
    items: [
      { label: 'Inside fridge', addOnId: 'inside_fridge' },
      { label: 'Inside oven', addOnId: 'inside_oven' },
      { label: 'Inside cabinets', addOnId: 'inside_cabinets' },
      { label: 'Laundry appliance cleaning', addOnId: 'laundry_appliances' },
      { label: 'Balcony or patio', addOnId: 'balcony' },
      { label: 'Carpet cleaning, per room', addOnId: 'carpet_steam_room' },
      { label: 'Interior windows', addOnId: 'interior_windows' },
      { label: 'Junk removal, quoted by load size', addOnId: null },
    ],
  },
  guarantee: {
    kicker: 'Our guarantee',
    heading: policy.residentialName,
    body: policy.residential,
  },
  faqHead: { kicker: 'Questions, answered straight', heading: 'Residential FAQ' },
  faq: () => [
    {
      q: 'Is the online price the final price?',
      a: 'For Standard and Standard Plus, yes, the price is firm once we confirm your details. Deep Clean, Full Reset, and Move-In/Out are quoted as a range and confirmed firm on arrival, because detail work depends on actual condition. You approve the final number before any work starts.',
    },
    {
      q: 'Do I need to be home during the clean?',
      a: 'No. Most of our recurring clients leave a key, lockbox code, or condo concierge instruction. You get a text when your cleaner is on the way and another when the job is complete.',
    },
    { q: 'What if a room is not up to standard?', a: `That is what the ${policy.residentialName} is for. ${policy.residential}` },
    {
      q: 'Are your cleaners insured and vetted?',
      a: showBackgroundChecked()
        ? 'Every cleaner is background-checked before their first job. Sea of Blue carries liability insurance and is WSIB registered in Ontario.'
        : 'Sea of Blue carries $5M liability insurance and is WSIB registered in Ontario.',
    },
    { q: 'Can I pause or cancel a recurring plan?', a: 'Yes, any time with reasonable notice. No contracts and no cancellation fees on residential plans.' },
    {
      q: 'Which package should a first-time client pick?',
      a: 'If you are starting a recurring plan, book a Deep Clean first. It resets the home to our baseline so your Standard or Standard Plus visits maintain that level instead of chasing buildup.',
    },
    {
      q: 'Where do you clean homes?',
      a: `Homes across the GTA and surrounding area: ${serviceAreas.residential.join(', ')}.`,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Projects page                                                       */
/* ------------------------------------------------------------------ */

export const projectsPage = {
  kicker: 'Our work',
  h1: 'Projects',
  intro: 'A selection of recent work for general contractors, property managers and businesses.',
  empty: 'Project case studies are on the way. Call or text us for references.',
  primaryCta: 'Get a quote',
  secondaryCta: `Call ${company.phoneDisplay}`,
  listKicker: 'Recent work',
  listHeading: 'Recent projects',
};

/* ------------------------------------------------------------------ */
/* Vendor info                                                         */
/* ------------------------------------------------------------------ */

export const vendorInfo = {
  hero: {
    kicker: 'For general contractors and property managers',
    h1: 'Vendor and prequalification information',
    lede: 'Everything you need to add Sea of Blue to your approved vendor list.',
    primaryCta: 'Request documents',
    secondaryCta: `Call ${company.phoneDisplay}`,
    badges: ['$5M CGL', 'WSIB registered', 'COI with additional insured', 'Written H&S policy', 'Staffing and supervision protocol'],
  },
  sections: {
    kicker: 'Our documents',
    heading: 'Insurance, WSIB, safety and supervision',
    cards: [
      { title: 'Insurance', body: 'Sea of Blue carries $5M commercial general liability. We issue a certificate of insurance for each project or building, naming you or the owner as additional insured on request.' },
      { title: 'WSIB', body: 'Sea of Blue is WSIB registered in Ontario. A current clearance certificate is supplied on request for each project.' },
      { title: 'Health and safety', body: 'We work to a written Health and Safety policy, available to clients and general contractors.' },
      { title: 'Supervision', body: 'Project work has a field supervisor on site. Recurring janitorial is supervised through scheduled inspections and spot checks, under our written staffing and supervision protocol.' },
    ],
  },
  form: {
    kicker: 'Request documents',
    heading: 'Request our prequal package',
    submit: 'Request documents',
    confirm: "Got it. We'll send the documents you asked for.",
  },
};

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

export const areaChecker = {
  placeholder: 'Enter your city or postal code',
  button: 'Check',
  yesTitle: 'We clean homes in your area.',
  yesBody: `Get an instant price above or text us at ${company.phoneDisplay}.`,
  b2bTitle: 'We take construction and commercial work in your area.',
  b2bBody: `For home cleaning there, text us at ${company.phoneDisplay} to check availability.`,
  noTitle: 'Outside our usual coverage area.',
  noBody: `Projects elsewhere in Ontario are taken on request. Text ${company.phoneDisplay} and we will let you know.`,
};
