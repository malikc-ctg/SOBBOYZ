// ============================================================
// Size choices for the place step, built from the rate card bands
// in lib/pricing/constants.ts. Each choice passes a square footage
// inside its band, never on an edge.
// ============================================================

import {
  BASEMENT_RATES,
  BATHROOM_ADJUSTMENT,
  CONDO_RATES,
  HOUSE_RATES,
  type PropertyType,
  type SizeBand,
} from '@/lib/pricing/constants';

export interface SizeChoice {
  id: string;
  type: PropertyType;
  sqftMin: number;
  /** null = open-ended. */
  sqftMax: number | null;
  /** Square footage sent to calculateQuote: strictly inside the band. */
  sqft: number;
  /** Rate card label, kept for the internal lead notes. */
  bandLabel: string;
  /** Bedroom hint from the rate card; null when the card gives none. */
  beds: number | null;
  /** Bath count printed on the rate card (1.5 = one full, one half); null when the card gives none. */
  bathsHint: number | null;
  /** Starting counts for the bath buttons: the card's hint, or the baths the price includes. */
  fullBaths: number;
  halfBaths: number;
  /** True for sizes past the rate card: always a custom quote. */
  custom: boolean;
}

export const BATH_LIMITS = {
  full: { min: 1, max: 6 },
  half: { min: 0, max: 3 },
} as const;

const RATE_TABLES: Record<PropertyType, SizeBand[]> = {
  condo: CONDO_RATES,
  basement: BASEMENT_RATES,
  house: HOUSE_RATES,
};

/** Room past the start of an open-ended band. */
const OPEN_ENDED_OFFSET = 100;

/** Types whose last rate card band has an upper edge get one extra "custom quote" size above it. */
const HAS_CUSTOM_SIZE: Record<PropertyType, boolean> = { condo: true, house: true, basement: false };

function sqftInside(min: number, max: number | null): number {
  return max === null ? min + OPEN_ENDED_OFFSET : Math.round((min + max) / 2);
}

function parseHint(type: PropertyType, hint: string) {
  let beds: number | null = null;
  if (/studio|bachelor/i.test(hint)) beds = 0;
  const bedMatch = hint.match(/(\d+)\s*BR/i);
  if (bedMatch) beds = parseInt(bedMatch[1], 10);

  let fullBaths: number = BATHROOM_ADJUSTMENT.includedBaths[type];
  let halfBaths = 0;
  let bathsHint: number | null = null;
  const bathMatch = hint.match(/(\d+(?:\.5)?)\s*BA/i);
  if (bathMatch) {
    bathsHint = parseFloat(bathMatch[1]);
    fullBaths = Math.floor(bathsHint);
    halfBaths = bathsHint % 1 === 0 ? 0 : 1;
  }
  return { beds, bathsHint, fullBaths, halfBaths };
}

export function sizeChoices(type: PropertyType): SizeChoice[] {
  const table = RATE_TABLES[type];
  const choices: SizeChoice[] = table.map((band, i) => ({
    id: `${type}-${i}`,
    type,
    sqftMin: band.sqftMin,
    sqftMax: band.sqftMax,
    sqft: sqftInside(band.sqftMin, band.sqftMax),
    bandLabel: band.bedBath ? `${band.label} (${band.bedBath})` : band.label,
    ...parseHint(type, band.bedBath ?? band.label),
    custom: false,
  }));

  const last = table[table.length - 1];
  if (HAS_CUSTOM_SIZE[type] && last.sqftMax !== null) {
    const lastChoice = choices[choices.length - 1];
    choices.push({
      id: `${type}-${table.length}`,
      type,
      sqftMin: last.sqftMax,
      sqftMax: null,
      sqft: sqftInside(last.sqftMax, null),
      bandLabel: `${last.sqftMax}+ sqft (custom quote)`,
      beds: null,
      bathsHint: null,
      fullBaths: lastChoice.fullBaths,
      halfBaths: lastChoice.halfBaths,
      custom: true,
    });
  }
  return choices;
}

export function findSize(type: PropertyType, sizeId: string): SizeChoice | null {
  return sizeChoices(type).find((c) => c.id === sizeId) ?? null;
}

export const clampBaths = (kind: 'full' | 'half', n: number) =>
  Math.min(BATH_LIMITS[kind].max, Math.max(BATH_LIMITS[kind].min, Math.round(n)));
