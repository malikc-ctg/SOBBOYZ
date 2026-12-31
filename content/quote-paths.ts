import { FREQUENCY_DISCOUNT, type Frequency, type PropertyType } from '@/lib/pricing/constants';
import type {
  HowOften,
  LastCleaned,
  MatchPackage,
  Problem,
  QuizAddOnId,
  Situation,
  Timing,
} from '@/lib/quote/types';
import type { MatchRule } from '@/lib/quote/match';
import { company } from './site';

/** Recurring discount as a whole percent, read from the rate card. */
export const discountPct = (f: Frequency) => Math.round(Math.abs(FREQUENCY_DISCOUNT[f]) * 100);
const maxDiscountPct = Math.max(...(Object.keys(FREQUENCY_DISCOUNT) as Frequency[]).map(discountPct));
const sqft = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export interface MatchReasonInput {
  rule: MatchRule;
  firstVisit: MatchPackage;
  ongoing: MatchPackage | null;
  lastCleaned?: LastCleaned | null;
  howOften?: HowOften | null;
  event: boolean;
}

export type QuotePath = 'home' | 'construction' | 'pm' | 'business';

export const pathTiles: { id: QuotePath; title: string; desc: string }[] = [
  { id: 'home', title: 'My home', desc: 'House, condo or move-out' },
  { id: 'construction', title: 'A construction project', desc: 'GCs and builders' },
  { id: 'pm', title: 'A building I manage', desc: 'Condo, rental or commercial' },
  { id: 'business', title: 'My business', desc: 'Store, office or clinic' },
];

export const wizardCopy = {
  cardLabel: 'Get a quote',
  quoteReadyLabel: 'Quote ready',
  requestSentLabel: 'Request sent',
  step1: {
    heading: "Who's this clean for?",
    hint: 'Pick one so we ask the right questions.',
  },
  home: {
    situation: {
      heading: "What's going on at home?",
      hint: 'Pick the one that fits best.',
      options: [
        { id: 'upkeep', title: "I can't keep up with the cleaning" },
        { id: 'reset', title: 'It needs a proper deep clean' },
        { id: 'move', title: "I'm moving in or out" },
        { id: 'event', title: 'I have guests or an event coming' },
      ] as { id: Situation; title: string }[],
    },
    empty: {
      heading: 'Will the place be empty when we clean?',
      hint: 'This decides how far inside cabinets and closets we can go.',
      options: [
        { id: 'yes', title: 'Yes' },
        { id: 'no', title: 'No' },
      ] as { id: 'yes' | 'no'; title: string }[],
    },
    lastCleaned: {
      heading: 'When was it last cleaned top to bottom?',
      hint: 'A rough guess is fine.',
      options: [
        { id: 'month', title: 'Within a month' },
        { id: 'quarter', title: '1 to 3 months' },
        { id: 'year', title: '3 to 12 months' },
        { id: 'over_year', title: 'Over a year' },
      ] as { id: LastCleaned; title: string }[],
      /** Used inside sentences. */
      phrases: {
        month: 'within the last month',
        quarter: '1 to 3 months ago',
        year: '3 to 12 months ago',
        over_year: 'over a year ago',
      } as Record<LastCleaned, string>,
    },
    problems: {
      heading: 'What bothers you most?',
      hint: 'Pick any that apply, or none.',
      options: [
        { id: 'bathrooms', title: 'Bathrooms and grout' },
        { id: 'kitchen', title: 'Kitchen grease, oven and fridge' },
        { id: 'dust', title: 'Dust and baseboards' },
        { id: 'floors', title: 'Floors' },
        { id: 'pets', title: 'Pet hair' },
        { id: 'cupboards', title: 'Inside cupboards and closets' },
      ] as { id: Problem; title: string }[],
    },
    place: {
      heading: 'Tell us about the place.',
      hint: 'Pick the closest size. We confirm it on site.',
      typeLabel: 'Type of home',
      types: { house: 'House', condo: 'Condo', basement: 'Basement' } as Record<PropertyType, string>,
      sizeLabel: 'Size',
      fullBathsLabel: 'Full baths',
      halfBathsLabel: 'Half baths (powder rooms)',
      fewer: (what: string) => `Fewer ${what.toLowerCase()}`,
      more: (what: string) => `More ${what.toLowerCase()}`,
      sizeText: (min: number, max: number | null) =>
        min === 0 && max !== null
          ? `Under ${sqft(max)} sq ft`
          : max === null
            ? `${sqft(min)}+ sq ft`
            : `${sqft(min)} to ${sqft(max)} sq ft`,
      /** Sizes past the rate card. Both are custom quotes. */
      customSizeText: { condo: 'Over 1,400 sq ft', house: '3,000+ sq ft' } as Partial<Record<PropertyType, string>>,
      customHint: 'Quoted individually',
      hintText: (beds: number | null, baths: number | null) => {
        const parts: string[] = [];
        if (beds === 0) parts.push('Studio or bachelor');
        else if (beds !== null) parts.push(`${beds} bed`);
        if (baths !== null) parts.push(`${baths} bath`);
        return parts.join(', ');
      },
      missingError: 'Please pick the type and size of your home.',
    },
    freq: {
      heading: 'How often?',
      hint: `Recurring plans save up to ${maxDiscountPct}% on every visit after the first. Cancel any time, no contract.`,
      options: [
        { id: 'weekly', title: 'Weekly', tag: `Save ${discountPct('weekly')}%` },
        { id: 'biweekly', title: 'Every 2 weeks', tag: `Save ${discountPct('biweekly')}%` },
        { id: 'monthly', title: 'Monthly', tag: `Save ${discountPct('monthly')}%` },
        { id: 'once', title: 'Just once', tag: 'Table price' },
      ] as { id: HowOften; title: string; tag: string }[],
      /** Used inside sentences. */
      phrases: {
        weekly: 'every week',
        biweekly: 'every 2 weeks',
        monthly: 'once a month',
      } as Record<Exclude<HowOften, 'once'>, string>,
    },
    packageNames: {
      standard: 'Standard',
      standard_plus: 'Standard Plus',
      deep_clean: 'Deep Clean',
      full_reset: 'Full Reset',
      move_in_out: 'Move-In / Move-Out',
    } as Record<MatchPackage, string>,
    matchHeading: (pkg: string) => `Your match: ${pkg}`,
    /** One sentence on why, built from their answers. */
    matchReason: (m: MatchReasonInput): string => {
      const names = wizardCopy.home.packageNames;
      const last = m.lastCleaned ? wizardCopy.home.lastCleaned.phrases[m.lastCleaned] : '';
      switch (m.rule) {
        case 'move_empty':
          return 'You are moving and the place will be empty, so we clean inside every cabinet, drawer, closet and appliance.';
        case 'move_occupied':
          return 'You are moving and your things will still be there, so this adds inside cabinets, drawers and closets to a Deep Clean.';
        case 'overdue_cupboards':
          return 'The last full clean was over a year ago and you want the cupboards done, so this adds inside cabinets, drawers and closets to a Deep Clean.';
        case 'reset':
          return `You want a proper deep clean and the last full clean was ${last}, so this covers inside the oven and fridge, a full grout scrub and behind movable furniture.`;
        case 'one_time': {
          const lead = m.event ? 'You have guests or an event coming' : 'You want a one-time clean';
          if (m.firstVisit === 'standard') return `${lead} and it was cleaned top to bottom ${last}, so Standard covers it.`;
          if (m.firstVisit === 'standard_plus')
            return `${lead} and the last full clean was ${last}, so Standard Plus adds baseboards, cabinet fronts and a grout spot-scrub.`;
          return `${lead} and the last full clean was ${last}, so a Deep Clean catches up on grout, inside the oven and fridge, and behind furniture.`;
        }
        case 'recurring': {
          const often = m.howOften && m.howOften !== 'once' ? wizardCopy.home.freq.phrases[m.howOften] : '';
          const ongoing = m.ongoing ? names[m.ongoing] : '';
          if (m.firstVisit === m.ongoing)
            return `You want a clean ${often} and the last full clean was ${last}, so ${ongoing} fits from the first visit.`;
          return `You want a clean ${often} and the last full clean was ${last}, so your first visit is a ${names[m.firstVisit]} to catch up, then ${ongoing} keeps it there.`;
        }
      }
    },
    contactHint: 'Enter your name and number to see your price.',
    timingLabel: 'When do you need it?',
    timings: [
      { id: 'this_week', title: 'This week' },
      { id: 'two_weeks', title: 'Next 2 weeks' },
      { id: 'this_month', title: 'This month' },
      { id: 'just_looking', title: 'Just looking' },
    ] as { id: Timing; title: string }[],
    timingError: 'Please pick when you need it.',
    contactSubmit: 'See my price',
    perVisit: 'per visit',
    firstVisitLabel: (pkg: string) => `First visit, ${pkg}`,
    ongoingLabel: (pkg: string, often: string, pct: number) => `Then ${pkg} ${often}, per visit, ${pct}% off`,
    rangeNote: 'Confirmed on arrival, before any work starts.',
    customLabel: 'Custom',
    customPer: {
      house: 'Homes above 3,000 sqft are quoted individually',
      condo: 'Condos above 1,400 sqft are quoted individually',
      basement: 'This home is quoted individually',
    } as Record<PropertyType, string>,
    photosHeading: 'We price this one from photos',
    photosNoteBefore: 'Text a few photos of the rooms to ',
    photosNoteAfter: ' and we send your price.',
    coverageHeading: 'What it covers',
    coverageHeadingRecurring: 'What every visit covers',
    coverageMissing: 'Not part of this package.',
    coverageAddBelow: ' You can add it below.',
    /**
     * Tasks that answer each problem. Every line is copied word for word from
     * residential.packages in content/site.ts; only lines in the matched package show.
     */
    coverage: {
      bathrooms: ['Bathrooms: toilet, tub, shower, sink, mirror', 'Grout spot-scrub in shower', 'Full grout scrub, shower descale'],
      kitchen: [
        'Kitchen counters and backsplash behind stove',
        'Exterior of all appliances and stovetop',
        'Inside microwave',
        'Full backsplash and cabinet fronts',
        'Inside oven and inside fridge',
        'Range hood degreased',
        'Inside all appliances included in the unit',
      ],
      dust: [
        'Dust all reachable surfaces',
        'Baseboards throughout',
        'Light fixtures and reachable ceiling fans',
        'Baseboards and door frames fully washed',
        'Vents and light fixtures wiped',
        'Switch plates and outlet covers',
        'All baseboards, frames, fixtures, switch plates',
      ],
      floors: ['Vacuum and mop all floors', 'Vacuum under reachable furniture edges', 'Behind and under movable furniture'],
      pets: ['Vacuum and mop all floors', 'Vacuum under reachable furniture edges', 'Behind and under movable furniture'],
      cupboards: [
        'Inside all cabinets and drawers, emptied',
        'Inside closets, shelving and floors',
        'Every cabinet, drawer, and closet interior',
      ],
    } as Record<Problem, string[]>,
    addOnsHeading: 'Add to your clean',
    addOnLabels: {
      heavy_pet_hair: 'Heavy pet hair',
      inside_oven: 'Inside oven',
      inside_fridge: 'Inside fridge',
      inside_cabinets: 'Inside cabinets, emptied first',
    } as Record<QuizAddOnId, string>,
    addOnPrice: (price: number, recurring: boolean) => (recurring ? `+$${price} per visit` : `+$${price}`),
    addOnInFirstVisit: (price: number) => `Included in your first visit, then +$${price} per visit`,
    addOnAdd: 'Add',
    addOnAdded: 'Added',
    priceNote:
      'This quote is valid for 14 days. Your cleaner confirms the exact scope before any work begins.',
    customNote: `Text us at ${company.phoneDisplay} or confirm below and we will follow up with a custom quote.`,
    lockInButton: 'Confirm booking request',
    confirmedTitle: 'Booking request received.',
    confirmedBody: "We'll text you to confirm your date and assign your cleaner.",
    summaryBaths: (full: number, half: number) => `${full} bath${half > 0 ? ` + ${half} half` : ''}`,
  },
  construction: {
    phasesHeading: 'Which phases do you need?',
    phasesHint: 'Pick one phase or all four.',
    phases: ['Daily', 'Rough', 'Pre-final', 'Final'],
    detailsHeading: 'Tell us about the project',
    detailsHint: 'Drawings and ITB documents can be shared when we reply.',
    projectTypes: [
      'Retail fit-out or rollout',
      'Restaurant or QSR',
      'Fitness centre',
      'Medical or dental clinic',
      'Office',
      'Condominium',
      'Renovation',
      'Other',
    ],
    uploadNote: "Have drawings or an ITB? We'll ask for them when we reply.",
    contactHeading: 'Your contact details',
    contactHint: "We'll review your scope and send a priced proposal.",
    submit: 'Request a bid',
    confirmedTitle: 'Got it.',
    confirmedBody: "We'll review your scope and send a priced proposal.",
  },
  pm: {
    typeHeading: 'What kind of building?',
    typeHint: 'Select the main building type and the services you need.',
    buildingTypes: ['Condo', 'Rental', 'Commercial', 'Industrial'],
    services: [
      'Common areas',
      'Day porter',
      'Night porter',
      'Superintendent',
      'Turnovers',
      'Clean-outs',
      'Post-renovation',
    ],
    scaleHeading: 'Portfolio and start timing',
    scaleHint: 'Approximate counts are fine.',
    timings: ['As soon as possible', 'Within 30 days', '1 to 3 months', 'Planning / quoting'],
    contactHeading: 'Your contact details',
    contactHint: "We'll reach out to book a building walkthrough.",
    submit: 'Request a walkthrough',
    confirmedTitle: 'Walkthrough request received.',
    confirmedBody: "We'll follow up to book a walkthrough of your property.",
  },
  business: {
    spaceHeading: 'Tell us about your space',
    spaceHint: 'We walk every commercial space before sending a written proposal.',
    spaceTypes: [
      'Retail or automotive',
      'Office',
      'Clinic or medical',
      'Gym or hospitality',
      'Other',
    ],
    sizeBands: [
      'Under 1,000 sq ft',
      '1,000 to 2,500 sq ft',
      '2,500 to 5,000 sq ft',
      '5,000 to 15,000 sq ft',
      'Over 15,000 sq ft',
    ],
    scheduleHeading: 'Schedule and location',
    scheduleHint: 'Choose how often you need us on site.',
    visitsPerWeek: ['Nightly', '2 to 3 times a week', 'Weekly', 'Bi-weekly', 'One-time deep clean'],
    contactHeading: 'Your contact details',
    contactHint: "We'll reach out to schedule a 30-minute walkthrough.",
    submit: 'Request a walkthrough',
    confirmedTitle: 'Walkthrough request received.',
    confirmedBody: "We'll reach out to schedule your walkthrough.",
  },
  vendor: {
    items: [
      'COI',
      'WSIB clearance',
      'H&S policy',
      'Supervision protocol',
      'Vendor registration forms',
    ],
  },
  common: {
    back: 'Back',
    continue: 'Continue',
    startOver: 'Start over',
    requiredEmailError: 'Please enter a valid work email address.',
    requiredContactError: 'Please fill in your name and phone number.',
    requiredCompanyError: 'Please fill in your company, name, email and phone number.',
  },
};

/* ------------------------------------------------------------------ */
/* Homepage hero text for each path                                    */
/* Before a path is picked, the hero keeps home.hero in content/site.ts */
/* ------------------------------------------------------------------ */

export const heroByPath: Record<QuotePath, { h1: string; lede: string }> = {
  construction: {
    h1: 'Post-construction cleaning for GTA contractors',
    lede: 'Daily, rough, pre-final and final turnover cleans, booked by phase or start to finish.',
  },
  pm: {
    h1: 'Cleaning, porters and supers for GTA buildings',
    lede: 'Common areas, day and night porters, superintendent services, turnovers and clean-outs.',
  },
  business: {
    h1: 'Commercial cleaning for stores, offices and clinics',
    lede: 'Recurring janitorial and one-time deep cleans for stores, offices, clinics and gyms.',
  },
  home: {
    h1: 'Home cleaning in Milton and the GTA',
    lede: 'Answer a few questions and see your price.',
  },
};

/** Construction proof line. Each project shows only if it passes the approval checks in content/projects.ts. */
export const constructionProof = {
  items: [
    { slug: 'tim-hortons-1-richmond', text: 'Tim Hortons, 1 Richmond St, for Crudo Canada' },
    { slug: 'splitsville-pickering', text: 'Splitsville, Pickering, for Terco Construction' },
  ],
  line: (texts: string[]) =>
    texts.length === 0 ? '' : `Recent work: ${texts.length === 1 ? texts[0] : `${texts.slice(0, -1).join(', ')}, and ${texts[texts.length - 1]}`}.`,
};
