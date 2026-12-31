// ============================================================
// Quiz pricing. Every price comes from calculateQuote(); this file
// only picks the inputs and reads the result.
// ============================================================

import { calculateQuote } from '@/lib/pricing/calculator';
import {
  ADD_ONS,
  PACKAGE_TIER_ORDER,
  type Frequency,
  type PackageType,
  type PropertyType,
} from '@/lib/pricing/constants';
import { matchPackage, type Match } from './match';
import type { MatchPackage, Problem, QuizAddOnId, QuizAnswers } from './types';

export interface PricedPlace {
  propertyType: PropertyType;
  sqft: number;
  fullBaths: number;
  halfBaths: number;
}

export type PriceResult =
  | { kind: 'fixed'; amount: number; discountPercent: number }
  | { kind: 'range'; low: number; high: number }
  /** calculateQuote returned requiresCustomQuote. */
  | { kind: 'custom' }
  /** Full Reset: not on the rate card, priced from photos. */
  | { kind: 'photos' };

export function priceFor(
  place: PricedPlace,
  pkg: MatchPackage,
  frequency: Frequency,
  addOnIds: readonly string[] = []
): PriceResult {
  if (pkg === 'full_reset') return { kind: 'photos' };
  const result = calculateQuote({
    propertyType: place.propertyType,
    sqft: place.sqft,
    selectedPackage: pkg,
    frequency,
    fullBathrooms: place.fullBaths,
    halfBathrooms: place.halfBaths,
    selectedAddOnIds: [...addOnIds],
    customAddOnPrices: {},
    addOnQuantities: {},
  });
  if (result.requiresCustomQuote) return { kind: 'custom' };
  if (Array.isArray(result.total)) {
    return { kind: 'range', low: result.total[0], high: result.total[1] };
  }
  return { kind: 'fixed', amount: result.total, discountPercent: result.frequencyDiscountPercent };
}

/** Low end of a price: the amount, the bottom of a range, or null when there is no number. */
export function lowEnd(price: PriceResult): number | null {
  if (price.kind === 'fixed') return price.amount;
  if (price.kind === 'range') return price.low;
  return null;
}

/** Whole dollars with thousands separators, for display only. 220.15 becomes "220". */
export function formatDollars(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Exact amount for internal notes: cents only when there are cents. */
export function formatExact(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const [whole, cents] = rounded.toFixed(2).split('.');
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return cents === '00' ? withCommas : `${withCommas}.${cents}`;
}

// ---------- Add-ons ----------

const ADD_ONS_FOR_PROBLEM: [Problem, QuizAddOnId][] = [
  ['pets', 'heavy_pet_hair'],
  ['kitchen', 'inside_oven'],
  ['kitchen', 'inside_fridge'],
  ['cupboards', 'inside_cabinets'],
];

export function addOnPrice(id: QuizAddOnId): number {
  return ADD_ONS.find((a) => a.id === id)?.price ?? 0;
}

/** True when the package already includes the add-on (ADD_ONS includedFrom). */
export function addOnIncludedIn(id: QuizAddOnId, pkg: PackageType): boolean {
  const def = ADD_ONS.find((a) => a.id === id);
  if (!def?.includedFrom) return false;
  return PACKAGE_TIER_ORDER.indexOf(pkg) >= PACKAGE_TIER_ORDER.indexOf(def.includedFrom);
}

/**
 * Add-ons worth offering: tied to a problem they picked and not already included.
 * For recurring plans the check uses the ongoing package, the one charged most often.
 * None for Full Reset, which has no price to add to.
 */
export function relevantAddOns(problems: readonly Problem[], match: Match): QuizAddOnId[] {
  if (match.firstVisit === 'full_reset') return [];
  const basis = match.ongoing ?? match.firstVisit;
  const out: QuizAddOnId[] = [];
  for (const [problem, id] of ADD_ONS_FOR_PROBLEM) {
    if (problems.includes(problem) && !addOnIncludedIn(id, basis) && !out.includes(id)) out.push(id);
  }
  return out;
}

// ---------- Whole quote ----------

export interface QuizQuote {
  match: Match;
  /** First (or only) visit. Never discounted. */
  firstVisit: PriceResult;
  /** Ongoing visits for recurring upkeep, with the frequency discount. Otherwise null. */
  ongoing: PriceResult | null;
  /** Add-ons that were applied: the requested ones that are relevant. */
  addOnIds: QuizAddOnId[];
}

/** Add-ons apply to every visit, added after any discount, as calculateQuote does. */
export function quoteQuiz(
  answers: QuizAnswers,
  place: PricedPlace,
  requestedAddOnIds: readonly QuizAddOnId[] = []
): QuizQuote {
  const match = matchPackage(answers);
  const allowed = relevantAddOns(answers.problems, match);
  const addOnIds = allowed.filter((id) => requestedAddOnIds.includes(id));
  return {
    match,
    firstVisit: priceFor(place, match.firstVisit, 'one_time', addOnIds),
    ongoing: match.ongoing ? priceFor(place, match.ongoing, match.frequency, addOnIds) : null,
    addOnIds,
  };
}
