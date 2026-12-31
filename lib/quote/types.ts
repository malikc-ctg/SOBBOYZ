// ============================================================
// Homeowner quote quiz: answer types and the allowed ids.
// Pure data, safe to import on the client and the server.
// ============================================================

import type { Frequency, PackageType, PropertyType } from '@/lib/pricing/constants';

export const SITUATIONS = ['upkeep', 'reset', 'move', 'event'] as const;
export type Situation = (typeof SITUATIONS)[number];

export const LAST_CLEANED = ['month', 'quarter', 'year', 'over_year'] as const;
/** month: within a month, quarter: 1 to 3 months, year: 3 to 12 months, over_year: over a year. */
export type LastCleaned = (typeof LAST_CLEANED)[number];

export const PROBLEMS = ['bathrooms', 'kitchen', 'dust', 'floors', 'pets', 'cupboards'] as const;
export type Problem = (typeof PROBLEMS)[number];

export const HOW_OFTEN = ['weekly', 'biweekly', 'monthly', 'once'] as const;
export type HowOften = (typeof HOW_OFTEN)[number];

export const TIMINGS = ['this_week', 'two_weeks', 'this_month', 'just_looking'] as const;
export type Timing = (typeof TIMINGS)[number];

/** Order shown on the place step: house, condo, basement. */
export const PLACE_TYPES = ['house', 'condo', 'basement'] as const satisfies readonly PropertyType[];

/** Full Reset is a residential package with no rate card price, so it is not a PackageType. */
export type MatchPackage = PackageType | 'full_reset';

/** Add-ons the quiz can offer. Prices come from ADD_ONS in lib/pricing/constants.ts. */
export const QUIZ_ADD_ON_IDS = ['heavy_pet_hair', 'inside_oven', 'inside_fridge', 'inside_cabinets'] as const;
export type QuizAddOnId = (typeof QUIZ_ADD_ON_IDS)[number];

export interface QuizAnswers {
  situation: Situation;
  /** Move only: will the place be empty when we clean? */
  empty?: boolean | null;
  /** Everyone except move. */
  lastCleaned?: LastCleaned | null;
  problems: Problem[];
  /** Upkeep only. */
  howOften?: HowOften | null;
}

export interface PlaceAnswer {
  type: PropertyType;
  /** A SizeChoice id from lib/quote/place.ts, for example "condo-1". */
  sizeId: string;
  fullBaths: number;
  halfBaths: number;
}

export type QuoteStage = 'quote_viewed' | 'booking_requested';

/** Everything the homeowner form sends to the server. No price: the server works it out. */
export interface HomeQuizSubmission {
  answers: QuizAnswers;
  place: PlaceAnswer;
  addOnIds: QuizAddOnId[];
  timing: Timing;
  stage: QuoteStage;
}

export type RecurringFrequency = Exclude<Frequency, 'one_time'>;

export const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);
