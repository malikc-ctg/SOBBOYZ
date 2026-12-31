// ============================================================
// Lead priority for homeowner quotes. Runs on the server only.
// One point each for:
//   1. recurring, or a first visit of $400 or more (low end of a range)
//   2. needed within 2 weeks
//   3. city is in serviceAreas.residential
// 3 = A, call now. 2 = B, call same day. 0 or 1 = C, text.
// ============================================================

import { serviceAreas } from '@/content/site';
import type { Timing } from './types';

export const PRIORITY_PRICE_THRESHOLD = 400;

export interface PriorityInput {
  recurring: boolean;
  /** Low end of the first visit price; null when there is no number (custom or photos). */
  firstVisitLow: number | null;
  timing: Timing;
  city: string | null | undefined;
}

export type PriorityGrade = 'A' | 'B' | 'C';

export interface LeadPriority {
  score: number;
  grade: PriorityGrade;
  action: 'call now' | 'call same day' | 'text';
  /** Which points were earned, for the internal notes. */
  reasons: string[];
}

const SOON: readonly Timing[] = ['this_week', 'two_weeks'];

/** Lowercase, trimmed, without a trailing province ("Milton, ON" matches "Milton"). */
export function normalizeCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .replace(/[,\s]+(on|ont|ontario)\.?$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inResidentialArea(city: string | null | undefined): boolean {
  if (!city || !city.trim()) return false;
  const target = normalizeCity(city);
  return serviceAreas.residential.some((c) => normalizeCity(c) === target);
}

export function leadPriority(input: PriorityInput): LeadPriority {
  const reasons: string[] = [];
  if (input.recurring || (input.firstVisitLow !== null && input.firstVisitLow >= PRIORITY_PRICE_THRESHOLD)) {
    reasons.push(input.recurring ? 'recurring' : `first visit $${PRIORITY_PRICE_THRESHOLD}+`);
  }
  if (SOON.includes(input.timing)) reasons.push('needed within 2 weeks');
  if (inResidentialArea(input.city)) reasons.push('city in residential service area');

  const score = reasons.length;
  if (score === 3) return { score, grade: 'A', action: 'call now', reasons };
  if (score === 2) return { score, grade: 'B', action: 'call same day', reasons };
  return { score, grade: 'C', action: 'text', reasons };
}
