// ============================================================
// Homeowner lead: checks what the form sent and works out the
// package, prices, priority and internal notes. Used by the server
// action, so the browser never decides the price or the priority.
// ============================================================

import { wizardCopy } from '@/content/quote-paths';
import { isRecurring } from './match';
import { clampBaths, findSize } from './place';
import { addOnPrice, formatExact, lowEnd, quoteQuiz, type PriceResult, type QuizQuote } from './pricing';
import { leadPriority, type LeadPriority } from './priority';
import {
  HOW_OFTEN,
  LAST_CLEANED,
  PLACE_TYPES,
  PROBLEMS,
  QUIZ_ADD_ON_IDS,
  SITUATIONS,
  TIMINGS,
  isOneOf,
  type HomeQuizSubmission,
  type MatchPackage,
  type QuizAnswers,
} from './types';

// ---------- Validation ----------

/** Returns a clean submission, or null if anything is missing or not an allowed value. */
export function parseHomeQuiz(raw: unknown): HomeQuizSubmission | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const a = r.answers as Record<string, unknown> | undefined;
  const p = r.place as Record<string, unknown> | undefined;
  if (!a || typeof a !== 'object' || !p || typeof p !== 'object') return null;

  if (!isOneOf(SITUATIONS, a.situation)) return null;
  const situation = a.situation;

  if (!Array.isArray(a.problems) || !a.problems.every((x) => isOneOf(PROBLEMS, x))) return null;
  const picked = a.problems as string[];
  const problems = PROBLEMS.filter((x) => picked.includes(x));

  const answers: QuizAnswers = { situation, problems, empty: null, lastCleaned: null, howOften: null };
  if (situation === 'move') {
    if (typeof a.empty !== 'boolean') return null;
    answers.empty = a.empty;
  } else {
    if (!isOneOf(LAST_CLEANED, a.lastCleaned)) return null;
    answers.lastCleaned = a.lastCleaned;
  }
  if (situation === 'upkeep') {
    if (!isOneOf(HOW_OFTEN, a.howOften)) return null;
    answers.howOften = a.howOften;
  }

  if (!isOneOf(PLACE_TYPES, p.type)) return null;
  if (typeof p.sizeId !== 'string' || !findSize(p.type, p.sizeId)) return null;
  const { fullBaths, halfBaths } = p;
  if (typeof fullBaths !== 'number' || typeof halfBaths !== 'number') return null;
  if (fullBaths !== clampBaths('full', fullBaths) || halfBaths !== clampBaths('half', halfBaths)) return null;

  const addOnIds = r.addOnIds ?? [];
  if (!Array.isArray(addOnIds) || !addOnIds.every((x) => isOneOf(QUIZ_ADD_ON_IDS, x))) return null;

  if (!isOneOf(TIMINGS, r.timing)) return null;

  return {
    answers,
    place: { type: p.type, sizeId: p.sizeId, fullBaths, halfBaths },
    addOnIds: QUIZ_ADD_ON_IDS.filter((id) => (addOnIds as string[]).includes(id)),
    timing: r.timing,
    stage: r.stage === 'booking_requested' ? 'booking_requested' : 'quote_viewed',
  };
}

// ---------- Lead fields ----------

export type HomeServiceType = 'standard_clean' | 'deep_clean' | 'move_out_clean' | 'reset_clean';

/** Service type saved on the lead, by first visit package. */
export const SERVICE_TYPE_FOR_PACKAGE: Record<MatchPackage, HomeServiceType> = {
  standard: 'standard_clean',
  standard_plus: 'standard_clean',
  deep_clean: 'deep_clean',
  move_in_out: 'move_out_clean',
  full_reset: 'reset_clean',
};

export interface HomeLeadFields {
  serviceType: HomeServiceType;
  /** Low end of the first visit price; null for custom and photo quotes. */
  quotedPrice: number | null;
  homeSizeSqft: number;
  homeBedrooms: number | null;
  homeBathrooms: number;
  notes: string;
  priority: LeadPriority;
  quote: QuizQuote;
}

const copy = wizardCopy.home;
const titleOf = <T extends string>(options: { id: T; title: string }[], id: T | null | undefined) =>
  options.find((o) => o.id === id)?.title ?? '';

function priceNote(price: PriceResult): string {
  switch (price.kind) {
    case 'fixed':
      return `$${formatExact(price.amount)}`;
    case 'range':
      return `$${formatExact(price.low)} to $${formatExact(price.high)} (range, confirmed on arrival)`;
    case 'custom':
      return 'Custom quote (outside the rate card)';
    case 'photos':
      return 'Priced from photos (Full Reset is not on the rate card)';
  }
}

export function buildHomeLead(sub: HomeQuizSubmission, city: string | null | undefined): HomeLeadFields {
  const size = findSize(sub.place.type, sub.place.sizeId);
  if (!size) throw new Error('Unknown size');

  const { answers } = sub;
  const quote = quoteQuiz(
    answers,
    { propertyType: sub.place.type, sqft: size.sqft, fullBaths: sub.place.fullBaths, halfBaths: sub.place.halfBaths },
    sub.addOnIds
  );
  const { match } = quote;
  const recurring = isRecurring(answers);
  const firstVisitLow = lowEnd(quote.firstVisit);
  const priority = leadPriority({ recurring, firstVisitLow, timing: sub.timing, city });

  const names = copy.packageNames;
  const packageLine = match.ongoing
    ? `${names[match.ongoing]} ongoing, first visit ${names[match.firstVisit]}`
    : names[match.firstVisit];
  const ongoingLine =
    quote.ongoing && answers.howOften && answers.howOften !== 'once'
      ? `${priceNote(quote.ongoing)} per visit, ${copy.freq.phrases[answers.howOften]}${
          quote.ongoing.kind === 'fixed' ? `, ${Math.round(Math.abs(quote.ongoing.discountPercent) * 100)}% off` : ''
        }`
      : 'None (one-time)';
  const addOnLine = quote.addOnIds.length
    ? quote.addOnIds.map((id) => `${copy.addOnLabels[id]} $${addOnPrice(id)}`).join(', ')
    : 'None';
  const situationLine =
    titleOf(copy.situation.options, answers.situation) +
    (answers.situation === 'move' ? ` (place empty: ${answers.empty ? 'Yes' : 'No'})` : '');

  const lines = [
    `Stage: ${sub.stage}`,
    `Situation: ${situationLine}`,
    answers.situation === 'move' ? null : `Last cleaned: ${titleOf(copy.lastCleaned.options, answers.lastCleaned)}`,
    `Problems: ${answers.problems.map((p) => titleOf(copy.problems.options, p)).join(', ') || 'None picked'}`,
    `Package: ${packageLine}`,
    answers.situation === 'upkeep' ? `How often: ${titleOf(copy.freq.options, answers.howOften)}` : null,
    `Place: ${copy.place.types[sub.place.type]}, rate card band ${size.bandLabel}, ${size.sqft} sqft used, ${sub.place.fullBaths} full bath, ${sub.place.halfBaths} half bath`,
    `First visit price: ${priceNote(quote.firstVisit)}`,
    `Ongoing price: ${ongoingLine}`,
    `Add-ons: ${addOnLine}`,
    `Timing: ${titleOf(copy.timings, sub.timing)}`,
    `Priority: ${priority.grade}, ${priority.action} (score ${priority.score}${
      priority.reasons.length ? `: ${priority.reasons.join('; ')}` : ''
    })`,
  ].filter((l): l is string => l !== null);

  return {
    serviceType: SERVICE_TYPE_FOR_PACKAGE[match.firstVisit],
    quotedPrice: firstVisitLow,
    homeSizeSqft: size.sqft,
    homeBedrooms: size.beds,
    homeBathrooms: sub.place.fullBaths + sub.place.halfBaths * 0.5,
    notes: lines.join('\n'),
    priority,
    quote,
  };
}

