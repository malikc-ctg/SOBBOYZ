// ============================================================
// Package matching for the homeowner quiz.
// Rules are checked in order and the first match wins.
// ============================================================

import type { Frequency, PackageType } from '@/lib/pricing/constants';
import type { HowOften, LastCleaned, MatchPackage, QuizAnswers, RecurringFrequency } from './types';

export type MatchRule =
  | 'move_empty' // a. Move, empty: Move-In / Move-Out
  | 'move_occupied' // b. Move, not empty: Full Reset
  | 'overdue_cupboards' // c. Over a year AND inside cupboards: Full Reset
  | 'reset' // d. Reset: Deep Clean
  | 'one_time' // e. Event, or upkeep "Just once"
  | 'recurring'; // f. Recurring upkeep

export interface Match {
  rule: MatchRule;
  /** Package for the first (or only) visit. */
  firstVisit: MatchPackage;
  /** Package for ongoing visits. Recurring upkeep only, otherwise null. */
  ongoing: PackageType | null;
  /** Frequency of the ongoing visits; one_time when there are none. */
  frequency: Frequency;
}

const RECURRING_FREQUENCY: Record<Exclude<HowOften, 'once'>, RecurringFrequency> = {
  weekly: 'weekly',
  biweekly: 'biweekly',
  monthly: 'monthly',
};

export function isRecurring(answers: QuizAnswers): boolean {
  return answers.situation === 'upkeep' && answers.howOften != null && answers.howOften !== 'once';
}

/** Rule e: within a month = Standard, 1 to 3 months = Standard Plus, longer = Deep Clean. */
function packageByLastCleaned(lastCleaned: LastCleaned | null | undefined): PackageType {
  if (lastCleaned === 'month') return 'standard';
  if (lastCleaned === 'quarter') return 'standard_plus';
  return 'deep_clean';
}

const oneTime = (rule: MatchRule, firstVisit: MatchPackage): Match => ({
  rule,
  firstVisit,
  ongoing: null,
  frequency: 'one_time',
});

export function matchPackage(answers: QuizAnswers): Match {
  const { situation, empty, lastCleaned, problems } = answers;

  // a, b
  if (situation === 'move') {
    return empty === true ? oneTime('move_empty', 'move_in_out') : oneTime('move_occupied', 'full_reset');
  }

  // c
  if (lastCleaned === 'over_year' && problems.includes('cupboards')) {
    return oneTime('overdue_cupboards', 'full_reset');
  }

  // d
  if (situation === 'reset') return oneTime('reset', 'deep_clean');

  // f
  if (isRecurring(answers)) {
    const ongoing: PackageType =
      problems.includes('dust') || problems.length >= 3 ? 'standard_plus' : 'standard';
    const firstVisit: PackageType =
      lastCleaned === 'month' ? ongoing : lastCleaned === 'quarter' ? 'standard_plus' : 'deep_clean';
    return {
      rule: 'recurring',
      firstVisit,
      ongoing,
      frequency: RECURRING_FREQUENCY[answers.howOften as Exclude<HowOften, 'once'>],
    };
  }

  // e: event, or upkeep "Just once"
  return oneTime('one_time', packageByLastCleaned(lastCleaned));
}
