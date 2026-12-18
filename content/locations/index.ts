/**
 * City service pages: one page per service per city, for example
 * /residential/milton or /commercial/markham.
 *
 * The city list for each service comes from the keys of its content file,
 * which follow serviceAreas in content/site.ts.
 */
import {
  commercial,
  construction,
  policy,
  propertyManagement,
  residential,
  trustRow,
} from '../site';
import { cities, cityBySlug, type City } from './cities';
import { commercialCities } from './commercial';
import { constructionCities } from './construction';
import { propertyManagementCities } from './property-management';
import { residentialCities } from './residential';
import type { CityServiceContent } from './types';

export type { City } from './cities';
export type { CityServiceContent } from './types';

export type ServiceKey = 'residential' | 'commercial' | 'construction' | 'property-management';

type Card = { title: string; body: string; items?: string[] };
type Step = { title: string; body: string };
type Faq = { q: string; a: string };

export type ServiceConfig = {
  key: ServiceKey;
  path: string;
  /** Short name used in link lists, for example "House cleaning". */
  shortName: string;
  h1: (city: string) => string;
  title: (city: string) => string;
  description: (city: string) => string;
  badges: () => string[];
  primaryCta: { label: string; href: string };
  scope: {
    kicker: string;
    heading: (city: string) => string;
    note: string;
    cards: () => Card[];
    linkLabel: string;
  };
  process: { kicker: string; heading: string; steps: () => Step[] };
  sharedFaq: (city: string) => Faq[];
  areasHeading: (city: string) => string;
  /** Lead form mode, or null for residential, which uses the online quote. */
  form: { mode: 'business' | 'construction' | 'pm'; heading: (city: string) => string } | null;
  cities: Record<string, CityServiceContent>;
};

export const services: Record<ServiceKey, ServiceConfig> = {
  residential: {
    key: 'residential',
    path: '/residential',
    shortName: 'House cleaning',
    h1: (city) => `House cleaning in ${city}`,
    title: (city) => `House Cleaning in ${city}, ON | Sea of Blue`,
    description: (city) =>
      `House cleaning in ${city} with five packages, every task listed and an online price in about a minute. Insured and WSIB registered.`,
    badges: () => trustRow.home().map((t) => t.title),
    primaryCta: { label: 'Get my price', href: '/?for=home#quote' },
    scope: {
      kicker: 'Packages',
      heading: (city) => `Five house cleaning packages in ${city}`,
      note: residential.inheritNote,
      cards: () =>
        residential.packages.map((p) => {
          const inherits = p.items[0].startsWith('Everything in');
          return {
            title: p.name,
            body: inherits ? `${p.tag}. ${p.items[0]}` : `${p.tag}.`,
            items: p.items.slice(inherits ? 1 : 0, 4),
          };
        }),
      linkLabel: 'See every task in each package',
    },
    process: {
      kicker: 'How it works',
      heading: 'Price, book, done',
      steps: () => [
        { title: 'Get your price', body: "Pick a package and enter your home's size and bathrooms. You get a written price online in about a minute." },
        { title: 'Book and get texts', body: 'You do not need to be home. We text you when your cleaner is on the way and again when the job is complete.' },
        { title: policy.residentialName, body: policy.residential },
      ],
    },
    sharedFaq: (city) => [
      {
        q: `How much does house cleaning cost in ${city}?`,
        a: "It depends on your package and your home's size and bathrooms. You can see your price online in about a minute. Standard and Standard Plus prices are firm once we confirm your details. Detail packages on larger homes are quoted as a range and confirmed before any work starts.",
      },
      { q: 'Can I pause or cancel a recurring plan?', a: 'Yes, any time with reasonable notice. No contracts and no cancellation fees on residential plans.' },
    ],
    areasHeading: (city) => `Neighbourhoods we clean in ${city}`,
    form: null,
    cities: residentialCities,
  },

  commercial: {
    key: 'commercial',
    path: '/commercial',
    shortName: 'Commercial cleaning',
    h1: (city) => `Commercial cleaning in ${city}`,
    title: (city) => `Commercial and Office Cleaning in ${city} | Sea of Blue`,
    description: (city) =>
      `Office, retail, clinic and gym cleaning in ${city}. Written scope, per-visit pricing and scheduled inspections. $5M insured, WSIB registered.`,
    badges: () => commercial.hero.badges(),
    primaryCta: { label: 'Book a walkthrough', href: '#cform' },
    scope: {
      kicker: 'Who we serve',
      heading: (city) => `What we clean in ${city}`,
      note: commercial.floorCare.body,
      cards: () => commercial.verticals.cards,
      linkLabel: 'See commercial cleaning',
    },
    process: { kicker: commercial.process.kicker, heading: commercial.process.heading, steps: () => commercial.process.steps() },
    sharedFaq: (city) => [
      {
        q: `How is commercial cleaning priced in ${city}?`,
        a: 'Per visit, from a written scope. We walk the space for about 30 minutes, measure, note fixtures and finishes, and confirm your schedule, then send one written proposal.',
      },
      { q: 'What if a cleaner is out sick?', a: policy.absences },
    ],
    areasHeading: (city) => `Areas we cover in ${city}`,
    form: { mode: 'business', heading: (city) => `Book a walkthrough in ${city}` },
    cities: commercialCities,
  },

  construction: {
    key: 'construction',
    path: '/construction',
    shortName: 'Post-construction cleaning',
    h1: (city) => `Post-construction cleaning in ${city}`,
    title: (city) => `Post-Construction Cleaning in ${city} | Sea of Blue`,
    description: (city) =>
      `Daily, rough, pre-final and final turnover cleans for general contractors in ${city}. Field supervisor on site, $5M liability, WSIB registered.`,
    badges: () => construction.hero.badges,
    primaryCta: { label: 'Send us your bid documents', href: '#cform' },
    scope: {
      kicker: construction.phases.kicker,
      heading: (city) => `Cleaning phases for ${city} job sites`,
      note: `${construction.phases.note} ${construction.phases.detailing}`,
      cards: () => construction.phases.cards,
      linkLabel: 'See construction cleaning',
    },
    process: { kicker: construction.process.kicker, heading: construction.process.heading, steps: () => construction.process.steps },
    sharedFaq: () => [
      { q: 'Will you name us as additional insured?', a: 'Yes. We send a certificate of insurance for each project, plus our WSIB clearance certificate.' },
      {
        q: 'Can we get your prequalification package?',
        a: 'Yes. It includes a certificate of insurance naming you as additional insured, our WSIB clearance certificate, our Health and Safety policy and our staffing and supervision protocol.',
      },
    ],
    areasHeading: (city) => `Areas we cover in ${city}`,
    form: { mode: 'construction', heading: (city) => `Send us your ${city} bid documents` },
    cities: constructionCities,
  },

  'property-management': {
    key: 'property-management',
    path: '/property-management',
    shortName: 'Condo and property management cleaning',
    h1: (city) => `Condo and property management cleaning in ${city}`,
    title: (city) => `Condo and Property Management Cleaning in ${city} | Sea of Blue`,
    description: (city) =>
      `Common area cleaning, porters, superintendent services and unit turnovers for condo, rental and commercial buildings in ${city}.`,
    badges: () => propertyManagement.hero.badges,
    primaryCta: { label: 'Book a walkthrough', href: '#cform' },
    scope: {
      kicker: propertyManagement.services.kicker,
      heading: (city) => `What we look after in ${city} buildings`,
      note: 'Each building gets its own written scope and price, with a certificate of insurance naming you or the owner as required.',
      cards: () => propertyManagement.services.cards().map((c) => ({ title: c.title, body: c.body })),
      linkLabel: 'See property management cleaning',
    },
    process: {
      kicker: propertyManagement.process.kicker,
      heading: propertyManagement.process.heading,
      steps: () => propertyManagement.process.steps,
    },
    sharedFaq: () => [
      { q: 'Do you provide a COI for each building?', a: 'Yes, naming the property manager or owner as required.' },
      { q: 'What if a cleaner is sick?', a: policy.absences },
    ],
    areasHeading: (city) => `Areas we cover in ${city}`,
    form: { mode: 'pm', heading: (city) => `Book a building walkthrough in ${city}` },
    cities: propertyManagementCities,
  },
};

export const serviceKeys = Object.keys(services) as ServiceKey[];

/** Cities with a page for this service, in the order of the city list. */
export function citiesFor(service: ServiceKey): City[] {
  const pages = services[service].cities;
  return cities.filter((c) => pages[c.slug]);
}

export function cityServiceParams(service: ServiceKey) {
  return citiesFor(service).map((c) => ({ city: c.slug }));
}

export function getCityServicePage(service: ServiceKey, citySlug: string) {
  const config = services[service];
  const city = cityBySlug(citySlug);
  const content = config.cities[citySlug];
  if (!city || !content) return null;
  return { config, city, content };
}

/** Same service in nearby cities, topped up from the rest of the list. */
export function nearbyFor(service: ServiceKey, city: City, max = 6): City[] {
  const available = citiesFor(service).filter((c) => c.slug !== city.slug);
  const near = city.nearby.map((s) => available.find((c) => c.slug === s)).filter((c): c is City => Boolean(c));
  const rest = available.filter((c) => !near.includes(c));
  return [...near, ...rest].slice(0, max);
}

/** Other services we offer in the same city. */
export function otherServicesIn(service: ServiceKey, city: City): ServiceConfig[] {
  return serviceKeys
    .filter((k) => k !== service && services[k].cities[city.slug])
    .map((k) => services[k]);
}

/** Every city service path, for the sitemap. */
export function allCityServicePaths(): string[] {
  return serviceKeys.flatMap((k) => citiesFor(k).map((c) => `${services[k].path}/${c.slug}`));
}
