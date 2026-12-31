// ============================================================
// Quote funnel events: which steps people see and which choices
// they pick. Only fixed ids from the form are accepted, so names,
// phone numbers, emails, cities or any typed text can never be logged.
// ============================================================

import { wizardCopy } from '@/content/quote-paths';
import { BATH_LIMITS, sizeChoices } from './place';
import {
  HOW_OFTEN,
  LAST_CLEANED,
  PLACE_TYPES,
  PROBLEMS,
  QUIZ_ADD_ON_IDS,
  SITUATIONS,
  TIMINGS,
  isOneOf,
} from './types';

export const FUNNEL_PATHS = ['home', 'construction', 'pm', 'business'] as const;

export const FUNNEL_STEPS = [
  'who',
  'h_situation',
  'h_empty',
  'h_last',
  'h_problems',
  'h_place',
  'h_freq',
  'h_contact',
  'result',
  'c_phases',
  'c_details',
  'c_contact',
  'pm_type',
  'pm_scale',
  'pm_contact',
  'b_space',
  'b_schedule',
  'b_contact',
  'b2b_done',
] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

/** Separator for multi-select answers. None of the allowed values contain it. */
export const MULTI_SEPARATOR = '|';
export const NONE_PICKED = 'none';

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => String(min + i));

const QUESTIONS = {
  who: { values: FUNNEL_PATHS },
  situation: { values: SITUATIONS },
  empty: { values: ['yes', 'no'] },
  last_cleaned: { values: LAST_CLEANED },
  problems: { values: PROBLEMS, multi: true },
  place_type: { values: PLACE_TYPES },
  size: { values: PLACE_TYPES.flatMap((t) => sizeChoices(t).map((c) => c.id)) },
  full_baths: { values: range(BATH_LIMITS.full.min, BATH_LIMITS.full.max) },
  half_baths: { values: range(BATH_LIMITS.half.min, BATH_LIMITS.half.max) },
  how_often: { values: HOW_OFTEN },
  timing: { values: TIMINGS },
  add_on: { values: QUIZ_ADD_ON_IDS.flatMap((id) => [`${id}:on`, `${id}:off`]) },
  booking: { values: ['confirmed'] },
  c_phases: { values: wizardCopy.construction.phases, multi: true },
  c_project_type: { values: wizardCopy.construction.projectTypes },
  pm_building_type: { values: wizardCopy.pm.buildingTypes },
  pm_services: { values: wizardCopy.pm.services, multi: true },
  pm_timing: { values: wizardCopy.pm.timings },
  b_space_type: { values: wizardCopy.business.spaceTypes },
  b_size: { values: wizardCopy.business.sizeBands },
  b_visits: { values: wizardCopy.business.visitsPerWeek },
} satisfies Record<string, { values: readonly string[]; multi?: boolean }>;

export type FunnelQuestion = keyof typeof QUESTIONS;

export interface QuoteEvent {
  sessionId: string;
  path: (typeof FUNNEL_PATHS)[number] | null;
  event: 'step_view' | 'answer';
  step: FunnelStep;
  question: FunnelQuestion | null;
  answer: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Joins a multi-select answer in a fixed order, or "none". */
export function joinMulti(question: FunnelQuestion, picked: readonly string[]): string {
  const values = QUESTIONS[question].values as readonly string[];
  const ordered = values.filter((v) => picked.includes(v));
  return ordered.length ? ordered.join(MULTI_SEPARATOR) : NONE_PICKED;
}

function validAnswer(question: FunnelQuestion, answer: unknown): answer is string {
  if (typeof answer !== 'string' || answer.length === 0 || answer.length > 300) return false;
  const def = QUESTIONS[question] as { values: readonly string[]; multi?: boolean };
  if (!def.multi) return def.values.includes(answer);
  if (answer === NONE_PICKED) return true;
  const parts = answer.split(MULTI_SEPARATOR);
  return new Set(parts).size === parts.length && parts.every((p) => def.values.includes(p));
}

/** Returns a clean event, or null if any field is not an allowed value. */
export function validateQuoteEvent(raw: unknown): QuoteEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.sessionId !== 'string' || !UUID_RE.test(r.sessionId)) return null;
  const path = r.path == null ? null : isOneOf(FUNNEL_PATHS, r.path) ? r.path : undefined;
  if (path === undefined) return null;
  if (!isOneOf(FUNNEL_STEPS, r.step)) return null;

  if (r.event === 'step_view') {
    if (r.question != null || r.answer != null) return null;
    return { sessionId: r.sessionId, path, event: 'step_view', step: r.step, question: null, answer: null };
  }
  if (r.event === 'answer') {
    if (typeof r.question !== 'string' || !(r.question in QUESTIONS)) return null;
    const question = r.question as FunnelQuestion;
    if (!validAnswer(question, r.answer)) return null;
    return { sessionId: r.sessionId, path, event: 'answer', step: r.step, question, answer: r.answer };
  }
  return null;
}
