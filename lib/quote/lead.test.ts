import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { serviceAreas } from '@/content/site';
import { inResidentialArea, leadPriority, normalizeCity } from './priority';
import { buildHomeLead, parseHomeQuiz } from './lead';
import { joinMulti, validateQuoteEvent } from './events';
import type { HomeQuizSubmission } from './types';

const SID = '3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b';

describe('priority (server side)', () => {
  it('3 points = A, call now', () => {
    expect(leadPriority({ recurring: true, firstVisitLow: 259, timing: 'this_week', city: 'Milton' })).toMatchObject({
      score: 3,
      grade: 'A',
      action: 'call now',
    });
  });

  it('2 points = B, call same day', () => {
    expect(leadPriority({ recurring: false, firstVisitLow: 450, timing: 'two_weeks', city: 'Vaughan' })).toMatchObject({
      score: 2,
      grade: 'B',
      action: 'call same day',
    });
  });

  it('1 or 0 points = C, text', () => {
    expect(leadPriority({ recurring: false, firstVisitLow: 199, timing: 'this_month', city: 'Oakville' })).toMatchObject({
      score: 1,
      grade: 'C',
      action: 'text',
    });
    expect(leadPriority({ recurring: false, firstVisitLow: null, timing: 'just_looking', city: '' })).toMatchObject({
      score: 0,
      grade: 'C',
      action: 'text',
    });
  });

  it('point 1: recurring, or a first visit of $400 or more', () => {
    const p = (recurring: boolean, firstVisitLow: number | null) =>
      leadPriority({ recurring, firstVisitLow, timing: 'just_looking', city: null }).score;
    expect(p(true, null)).toBe(1);
    expect(p(false, 400)).toBe(1);
    expect(p(false, 399.99)).toBe(0);
    expect(p(false, null)).toBe(0);
  });

  it('point 2: needed this week or in the next 2 weeks only', () => {
    const p = (timing: 'this_week' | 'two_weeks' | 'this_month' | 'just_looking') =>
      leadPriority({ recurring: false, firstVisitLow: null, timing, city: null }).score;
    expect(p('this_week')).toBe(1);
    expect(p('two_weeks')).toBe(1);
    expect(p('this_month')).toBe(0);
    expect(p('just_looking')).toBe(0);
  });

  it('point 3: city in serviceAreas.residential, ignoring case, spaces and a province suffix', () => {
    for (const city of serviceAreas.residential) expect(inResidentialArea(city)).toBe(true);
    expect(inResidentialArea('  milton ')).toBe(true);
    expect(inResidentialArea('Milton, ON')).toBe(true);
    expect(inResidentialArea('Oakville Ontario')).toBe(true);
    expect(inResidentialArea('Vaughan')).toBe(false);
    expect(inResidentialArea('Miltonville')).toBe(false);
    expect(inResidentialArea(null)).toBe(false);
    expect(normalizeCity('Burlington, Ont.')).toBe('burlington');
  });
});

const sub = (over: Partial<HomeQuizSubmission> = {}): HomeQuizSubmission => ({
  answers: { situation: 'upkeep', lastCleaned: 'year', problems: ['kitchen', 'dust'], howOften: 'biweekly', empty: null },
  place: { type: 'condo', sizeId: 'condo-3', fullBaths: 2, halfBaths: 0 },
  addOnIds: ['inside_oven'],
  timing: 'two_weeks',
  stage: 'quote_viewed',
  ...over,
});

describe('parseHomeQuiz', () => {
  it('accepts a full submission and keeps only the answers the path uses', () => {
    const parsed = parseHomeQuiz({
      ...sub(),
      answers: { situation: 'event', lastCleaned: 'month', problems: ['floors'], howOften: 'weekly', empty: true },
    });
    expect(parsed?.answers).toEqual({ situation: 'event', lastCleaned: 'month', problems: ['floors'], howOften: null, empty: null });
  });

  it('rejects unknown values, missing answers and out-of-range baths', () => {
    expect(parseHomeQuiz({ ...sub(), timing: 'tomorrow' })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), answers: { situation: 'move', problems: [] } })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), answers: { situation: 'upkeep', lastCleaned: 'year', problems: [] } })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), place: { type: 'condo', sizeId: 'house-1', fullBaths: 1, halfBaths: 0 } })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), place: { type: 'condo', sizeId: 'condo-1', fullBaths: 9, halfBaths: 0 } })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), addOnIds: ['garage'] })).toBeNull();
    expect(parseHomeQuiz({ ...sub(), answers: { situation: 'event', lastCleaned: 'month', problems: ['mold'] } })).toBeNull();
    expect(parseHomeQuiz(null)).toBeNull();
  });
});

describe('buildHomeLead', () => {
  it('recurring: saves the first visit price and puts every detail in the notes', () => {
    const lead = buildHomeLead(sub(), 'Milton');
    // condo 900 to 1,100: Deep Clean 394 + 18 (second full bath), oven included in Deep Clean.
    // Ongoing Standard Plus (294 + 18) x 0.85 = 265.20, + 30 oven = 295.20.
    expect(lead.quote.match).toMatchObject({ firstVisit: 'deep_clean', ongoing: 'standard_plus' });
    expect(lead.quotedPrice).toBe(412);
    expect(lead.serviceType).toBe('deep_clean');
    expect(lead.homeSizeSqft).toBe(1000);
    expect(lead.homeBedrooms).toBe(2);
    expect(lead.homeBathrooms).toBe(2);
    expect(lead.priority).toMatchObject({ grade: 'A', score: 3 });
    const n = lead.notes;
    expect(n).toContain("Situation: I can't keep up with the cleaning");
    expect(n).toContain('Last cleaned: 3 to 12 months');
    expect(n).toContain('Problems: Kitchen grease, oven and fridge, Dust and baseboards');
    expect(n).toContain('Package: Standard Plus ongoing, first visit Deep Clean');
    expect(n).toContain('First visit price: $412');
    expect(n).toContain('Ongoing price: $295.20 per visit, every 2 weeks, 15% off');
    expect(n).toContain('Add-ons: Inside oven $30');
    expect(n).toContain('Timing: Next 2 weeks');
    expect(n).toContain('Priority: A, call now (score 3');
    const order = ['Situation:', 'Last cleaned:', 'Problems:', 'Package:', 'First visit price:', 'Ongoing price:', 'Add-ons:', 'Timing:', 'Priority:'];
    const idx = order.map((k) => n.indexOf(k));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('range: low end in quotedPrice, full range in the notes', () => {
    const lead = buildHomeLead(
      sub({
        answers: { situation: 'reset', lastCleaned: 'year', problems: [], empty: null, howOften: null },
        place: { type: 'house', sizeId: 'house-3', fullBaths: 2, halfBaths: 0 },
        addOnIds: [],
        timing: 'this_month',
      }),
      'Toronto'
    );
    expect(lead.quotedPrice).toBe(639);
    expect(lead.notes).toContain('First visit price: $639 to $859 (range, confirmed on arrival)');
    expect(lead.notes).toContain('Ongoing price: None (one-time)');
    // $400+ and Toronto: 2 points
    expect(lead.priority).toMatchObject({ grade: 'B', score: 2 });
  });

  it('Full Reset: saved as reset_clean with no price', () => {
    const lead = buildHomeLead(
      sub({ answers: { situation: 'move', empty: false, problems: ['cupboards'], lastCleaned: null, howOften: null } }),
      'Guelph'
    );
    expect(lead.serviceType).toBe('reset_clean');
    expect(lead.quotedPrice).toBeNull();
    expect(lead.notes).toContain('Situation: I\'m moving in or out (place empty: No)');
    expect(lead.notes).not.toContain('Last cleaned:');
    expect(lead.notes).toContain('Priced from photos');
  });

  it('Move-In / Move-Out keeps the existing move_out_clean service type', () => {
    const lead = buildHomeLead(
      sub({ answers: { situation: 'move', empty: true, problems: [], lastCleaned: null, howOften: null } }),
      null
    );
    expect(lead.serviceType).toBe('move_out_clean');
  });

  it('custom quote: no price, no price point', () => {
    const lead = buildHomeLead(
      sub({
        answers: { situation: 'event', lastCleaned: 'month', problems: [], empty: null, howOften: null },
        place: { type: 'house', sizeId: 'house-5', fullBaths: 3, halfBaths: 0 },
        timing: 'just_looking',
      }),
      'Milton'
    );
    expect(lead.quotedPrice).toBeNull();
    expect(lead.notes).toContain('First visit price: Custom quote');
    expect(lead.priority.score).toBe(1);
  });
});

describe('funnel events never carry personal details', () => {
  it('accepts fixed step and answer ids', () => {
    expect(validateQuoteEvent({ sessionId: SID, path: 'home', event: 'step_view', step: 'h_place' })).not.toBeNull();
    expect(
      validateQuoteEvent({ sessionId: SID, path: 'home', event: 'answer', step: 'h_problems', question: 'problems', answer: 'kitchen|pets' })
    ).not.toBeNull();
    expect(
      validateQuoteEvent({ sessionId: SID, path: 'business', event: 'answer', step: 'b_space', question: 'b_size', answer: '1,000 to 2,500 sq ft' })
    ).not.toBeNull();
  });

  it('rejects typed text, cities, names, phone numbers and unknown questions', () => {
    const bad = [
      { question: 'situation', answer: 'Milton' },
      { question: 'timing', answer: '416-555-0100' },
      { question: 'name', answer: 'Jane Doe' },
      { question: 'city', answer: 'Toronto' },
      { question: 'problems', answer: 'kitchen|kitchen' },
      { question: 'c_project_type', answer: 'My secret project at 12 King St' },
    ];
    for (const b of bad) {
      expect(validateQuoteEvent({ sessionId: SID, path: 'home', event: 'answer', step: 'h_situation', ...b })).toBeNull();
    }
    expect(validateQuoteEvent({ sessionId: 'not-a-uuid', path: 'home', event: 'step_view', step: 'who' })).toBeNull();
    expect(validateQuoteEvent({ sessionId: SID, path: 'home', event: 'step_view', step: 'h_contact', answer: 'x' })).toBeNull();
    expect(validateQuoteEvent({ sessionId: SID, path: 'nowhere', event: 'step_view', step: 'who' })).toBeNull();
  });

  it('joins multi-select answers in a fixed order', () => {
    expect(joinMulti('problems', ['pets', 'bathrooms'])).toBe('bathrooms|pets');
    expect(joinMulti('problems', [])).toBe('none');
  });
});

describe('copy rules', () => {
  const src = readFileSync(path.resolve(__dirname, '../../content/quote-paths.ts'), 'utf8');
  it('content/quote-paths.ts has no em dashes and no emojis', () => {
    expect(src).not.toMatch(/\u2014/);
    // The project's tsconfig targets ES5, so build the unicode regex at run time.
    expect(src).not.toMatch(new RegExp('\\p{Extended_Pictographic}', 'u'));
  });
});
