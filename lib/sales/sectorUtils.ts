import { ServiceType } from '@/types';

export const VALID_SERVICE_TYPES: readonly ServiceType[] = [
  'standard_clean',
  'standard_plus_clean',
  'deep_clean',
  'reset_clean',
  'move_in_clean',
  'move_out_clean',
  'recurring_standard',
  'recurring_deep',
  'post_construction_clean',
  'commercial_cleaning',
  'strip_and_wax',
  'carpet_clean',
  'junk_removal',
  'painting',
] as const;

export const VALID_SERVICE_TYPE_SET = new Set<string>(VALID_SERVICE_TYPES);

/**
 * Normalizes any service type string, B2B sector, or user scope into a valid PostgreSQL service_type enum value.
 * Prevents "invalid input value for enum service_type" errors when creating/updating leads or converting to jobs.
 */
export function toValidServiceType(serviceTypeOrSector?: string | null): ServiceType {
  if (!serviceTypeOrSector) return 'commercial_cleaning';
  const clean = String(serviceTypeOrSector).trim().toLowerCase();

  if (VALID_SERVICE_TYPE_SET.has(clean)) {
    return clean as ServiceType;
  }

  // Common aliases & sector-to-service mapping
  if (
    clean === 'post_construction' ||
    clean.includes('construction') ||
    clean.includes('builder') ||
    clean.includes('contractor') ||
    clean.includes('turnover') ||
    clean.includes('rough clean') ||
    clean.includes('final clean')
  ) {
    return 'post_construction_clean';
  }

  if (clean.includes('carpet')) {
    return 'carpet_clean';
  }

  if (clean.includes('strip') || clean.includes('wax')) {
    return 'strip_and_wax';
  }

  if (clean.includes('junk')) {
    return 'junk_removal';
  }

  if (clean.includes('paint')) {
    return 'painting';
  }

  if (clean.includes('deep')) {
    return 'deep_clean';
  }

  if (clean.includes('move_in') || clean.includes('move in')) {
    return 'move_in_clean';
  }

  if (clean.includes('move_out') || clean.includes('move out')) {
    return 'move_out_clean';
  }

  // Commercial B2B sectors (restaurants, franchise_owners, commercial_office, property_management, industrial_warehouse, medical_healthcare, retail_hospitality)
  return 'commercial_cleaning';
}

/**
 * Canonical sectors supported in the Sales Kanban & dialer
 */
export type CanonicalSector =
  | 'post_construction'
  | 'restaurants'
  | 'franchise_owners'
  | 'commercial_office'
  | 'property_management'
  | 'industrial_warehouse'
  | 'medical_healthcare'
  | 'retail_hospitality'
  | (string & {});

export type PlaybookVertical =
  | 'property_management'
  | 'restaurants'
  | 'franchise_owners'
  | 'post_construction';

const RESTAURANT_KEYWORDS = [
  'restaurant',
  'restaurateur',
  'qsr',
  'quick service',
  'fast casual',
  'fast food',
  'food service',
  'food & beverage',
  'food and beverage',
  'food & drink',
  'dining',
  'diner',
  'bistro',
  'brasserie',
  'steakhouse',
  'pizzeria',
  'pizza',
  'sushi',
  'ramen',
  'izakaya',
  'taqueria',
  'taco',
  'burger',
  'shawarma',
  'bar & grill',
  'bar and grill',
  'sports bar',
  'restobar',
  'gastropub',
  'brewpub',
  'brewery',
  'taproom',
  'tavern',
  'pub ',
  ' pub',
  'cafe',
  'café',
  'coffeehouse',
  'coffee shop',
  'bakery',
  'patisserie',
  'catering',
  'culinary',
  'executive chef',
  'head chef',
  'sous chef',
  'kitchen manager',
  'foodservice',
  'eatery',
  // Major franchise & multi-unit dining brands
  'tim hortons',
  'mcdonald',
  'subway',
  'starbucks',
  "wendy's",
  'wendys',
  'burger king',
  'popeyes',
  'kfc',
  'a&w',
  "harvey's",
  'harveys',
  'swiss chalet',
  'boston pizza',
  'earls',
  'cactus club',
  'joey restaurant',
  'moxies',
  'the keg',
  'jack astor',
  'lone star',
  'osmow',
  'mary brown',
  'chipotle',
  'domino',
  'little caesars',
  'dairy queen',
  'five guys',
  'panera',
  'freshii',
  'booster juice',
  'second cup',
  'chatime',
];

export function hasRestaurantKeyword(text?: string | null): boolean {
  if (!text) return false;
  const lower = ` ${String(text).toLowerCase()} `;
  return RESTAURANT_KEYWORDS.some((kw) => lower.includes(kw));
}

function hasExplicitConstructionIdentity(lead: {
  contact_title?: string | null;
  company_name?: string | null;
}): boolean {
  const identity = `${lead.contact_title || ''} ${lead.company_name || ''}`.toLowerCase();
  return (
    identity.includes('construction') ||
    identity.includes('general contractor') ||
    identity.includes('contracting') ||
    identity.includes('builders') ||
    identity.includes('site super') ||
    identity.includes('estimator') ||
    identity.includes('estimating')
  );
}

/**
 * Normalizes an arbitrary sector or classification string into a slug-friendly key.
 */
export function slugifySector(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Resolves any sector, industry string, or service type into one of the canonical sales sectors,
 * or formats a new dynamic sector slug if provided.
 */
export function resolveCanonicalSector(input?: string | null): string {
  if (!input) return 'post_construction';
  const s = String(input).trim().toLowerCase();

  if (s === 'restaurants' || s === 'restaurant' || hasRestaurantKeyword(s)) {
    return 'restaurants';
  }

  if (
    s === 'franchise_owners' ||
    s.includes('franchise') ||
    s.includes('franchisee') ||
    s.includes('owner-operator') ||
    s.includes('multi-unit')
  ) {
    return 'franchise_owners';
  }

  if (
    s === 'commercial_office' ||
    s.includes('office') ||
    s.includes('corporate') ||
    s.includes('financial') ||
    s.includes('law firm') ||
    s.includes('accounting')
  ) {
    return 'commercial_office';
  }

  if (
    s === 'property_management' ||
    s.includes('property') ||
    s.includes('asset manag') ||
    s.includes('portfolio manag') ||
    s.includes('facilities manag') ||
    s.includes('facility manag') ||
    s.includes('building operat') ||
    s.includes('real estate') ||
    s.includes('reit') ||
    s.includes('residential') ||
    s.includes('hoa') ||
    s.includes('landlord') ||
    s.includes('strata') ||
    s.includes('condo')
  ) {
    return 'property_management';
  }

  if (
    s === 'industrial_warehouse' ||
    s.includes('industrial') ||
    s.includes('warehouse') ||
    s.includes('logistics') ||
    s.includes('plant') ||
    s.includes('manufacturing') ||
    s.includes('distribution') ||
    s.includes('factory')
  ) {
    return 'industrial_warehouse';
  }

  if (
    s === 'medical_healthcare' ||
    s.includes('medical') ||
    s.includes('healthcare') ||
    s.includes('clinic') ||
    s.includes('dental') ||
    s.includes('doctor') ||
    s.includes('hospital') ||
    s.includes('pharma')
  ) {
    return 'medical_healthcare';
  }

  if (
    s === 'retail_hospitality' ||
    s.includes('retail') ||
    s.includes('hospitality') ||
    s.includes('storefront') ||
    s.includes('hotel') ||
    s.includes('gym') ||
    s.includes('fitness')
  ) {
    return 'retail_hospitality';
  }

  if (
    s === 'post_construction' ||
    s.includes('construction') ||
    s.includes('builder') ||
    s.includes('contractor') ||
    s.includes('developer') ||
    s.includes('site super')
  ) {
    return 'post_construction';
  }

  // If a specific custom classification was passed (e.g. "educational_facilities", "auto_dealers")
  const slug = slugifySector(s);
  return slug || 'post_construction';
}

/**
 * Intelligently classifies a lead into a sector based on available lead fields
 * (job title, company name, industry, departments, sub-departments).
 */
export function classifyLeadSector(lead: {
  contact_title?: string | null;
  company_name?: string | null;
  industry?: string | null;
  sector?: string | null;
  departments?: string | null;
  sub_departments?: string | null;
}): string {
  const combined = [
    lead.industry,
    lead.sector,
    lead.contact_title,
    lead.company_name,
    lead.sub_departments,
    lead.departments,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  // 1. Property Management, Asset Management & Condos
  if (
    combined.includes('property manager') ||
    combined.includes('property management') ||
    combined.includes('asset manager') ||
    combined.includes('asset management') ||
    combined.includes('portfolio manager') ||
    combined.includes('facilities manager') ||
    combined.includes('facility manager') ||
    combined.includes('condominium manager') ||
    combined.includes('condo manager') ||
    combined.includes('community manager') ||
    combined.includes('building operator') ||
    combined.includes('building operations') ||
    combined.includes('reit') ||
    combined.includes('realty') ||
    combined.includes('real estate') ||
    combined.includes('residential') ||
    combined.includes('landlord') ||
    combined.includes('hoa') ||
    combined.includes('strata')
  ) {
    return 'property_management';
  }

  // 2. Restaurants, Bars & Multi-Unit Restaurant Franchises
  // Routes both independent restaurants/bars and QSR/multi-unit restaurant franchisees into 'restaurants'
  // while avoiding General Contractors whose industry keywords happen to mention restaurant construction.
  if (
    hasRestaurantKeyword(combined) &&
    !hasExplicitConstructionIdentity(lead)
  ) {
    return 'restaurants';
  }

  // 3. Franchise & Multi-Unit (Non-Restaurant Franchises & Store Operators)
  if (
    combined.includes('franchise') ||
    combined.includes('franchisee') ||
    combined.includes('multi-unit') ||
    combined.includes('store manager') ||
    (combined.includes('general manager') && combined.includes('retail'))
  ) {
    return 'franchise_owners';
  }

  // 4. Medical & Healthcare
  if (
    combined.includes('clinic') ||
    combined.includes('dental') ||
    combined.includes('doctor') ||
    combined.includes('medical') ||
    combined.includes('healthcare') ||
    combined.includes('hospital') ||
    combined.includes('pharma')
  ) {
    return 'medical_healthcare';
  }

  // 5. Industrial & Warehouses
  if (
    combined.includes('warehouse') ||
    combined.includes('logistics') ||
    combined.includes('distribution center') ||
    combined.includes('plant manager') ||
    combined.includes('manufacturing')
  ) {
    return 'industrial_warehouse';
  }

  // 6. Retail & Hospitality (Hotels, Gyms, Showrooms, Retail Storefronts)
  if (
    combined.includes('hotel') ||
    combined.includes('hospitality') ||
    combined.includes('gym') ||
    combined.includes('fitness') ||
    combined.includes('showroom')
  ) {
    return 'retail_hospitality';
  }

  // 7. Post-Construction
  if (
    combined.includes('construction') ||
    combined.includes('contractor') ||
    combined.includes('builder') ||
    combined.includes('site super') ||
    (combined.includes('project manager') && (combined.includes('build') || combined.includes('general contractor'))) ||
    combined.includes('developments') ||
    combined.includes('estimating')
  ) {
    return 'post_construction';
  }

  // 8. Commercial Office
  if (
    combined.includes('law firm') ||
    combined.includes('accounting') ||
    combined.includes('corporate office') ||
    combined.includes('commercial office')
  ) {
    return 'commercial_office';
  }

  // Fallback to resolving whatever raw industry/sector was given
  return resolveCanonicalSector(lead.industry || lead.sector || '');
}

/**
 * Returns true if the lead belongs to the Property Management / Asset Management vertical
 * (Condos, Rental Portfolios, Commercial Offices/Plazas, REITs, Property/Asset/Facilities Managers).
 */
export function isPropertyOrAssetManagement(lead: {
  contact_title?: string | null;
  company_name?: string | null;
  industry?: string | null;
  sector?: string | null;
  service_type?: string | null;
  departments?: string | null;
  sub_departments?: string | null;
}): boolean {
  if (String(lead.sector || '').trim().toLowerCase() === 'property_management') {
    return true;
  }
  const resolved = classifyLeadSector(lead);
  return resolved === 'property_management';
}

/**
 * Returns true if the lead belongs to the Restaurants, Bars & Multi-Unit Dining vertical
 * (including both independent restaurants/bars and multi-unit QSR/restaurant franchisees).
 */
export function isRestaurantLead(lead: {
  contact_title?: string | null;
  company_name?: string | null;
  industry?: string | null;
  sector?: string | null;
  service_type?: string | null;
  departments?: string | null;
  sub_departments?: string | null;
}): boolean {
  const rawSector = String(lead.sector || '').trim().toLowerCase();
  if (rawSector === 'restaurants' || rawSector === 'restaurant') {
    return true;
  }
  const resolved = classifyLeadSector(lead);
  return resolved === 'restaurants';
}

/**
 * Resolves which sales playbook (Recon, Whisper Card, AI Email Drafter & Drip Templates)
 * applies to a lead across Property Management, Restaurants, Non-Restaurant Franchises, and Post-Construction.
 */
export function resolvePlaybookVertical(lead: {
  contact_title?: string | null;
  company_name?: string | null;
  industry?: string | null;
  sector?: string | null;
  service_type?: string | null;
  departments?: string | null;
  sub_departments?: string | null;
}): PlaybookVertical {
  if (isPropertyOrAssetManagement(lead)) {
    return 'property_management';
  }
  if (isRestaurantLead(lead)) {
    return 'restaurants';
  }
  const rawSector = String(lead.sector || '').trim().toLowerCase();
  if (rawSector === 'franchise_owners' || classifyLeadSector(lead) === 'franchise_owners') {
    return 'franchise_owners';
  }
  return 'post_construction';
}
