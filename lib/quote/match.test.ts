import { describe, expect, it } from 'vitest';
import { matchPackage, isRecurring } from './match';
import type { QuizAnswers } from './types';

const q = (a: Partial<QuizAnswers> & Pick<QuizAnswers, 'situation'>): QuizAnswers => ({
  problems: [],
  empty: null,
  lastCleaned: null,
  howOften: null,
  ...a,
});

describe('matching rules (first match wins)', () => {
  it('a. move, empty: Move-In / Move-Out', () => {
    const m = matchPackage(q({ situation: 'move', empty: true }));
    expect(m).toEqual({ rule: 'move_empty', firstVisit: 'move_in_out', ongoing: null, frequency: 'one_time' });
  });

  it('b. move, not empty: Full Reset', () => {
    const m = matchPackage(q({ situation: 'move', empty: false }));
    expect(m).toEqual({ rule: 'move_occupied', firstVisit: 'full_reset', ongoing: null, frequency: 'one_time' });
  });

  it('a and b ignore problems: move with cupboards is still decided by empty', () => {
    expect(matchPackage(q({ situation: 'move', empty: true, problems: ['cupboards'] })).firstVisit).toBe('move_in_out');
  });

  it('c. over a year AND inside cupboards: Full Reset, for every non-move situation', () => {
    for (const situation of ['upkeep', 'reset', 'event'] as const) {
      const m = matchPackage(
        q({ situation, lastCleaned: 'over_year', problems: ['cupboards'], howOften: situation === 'upkeep' ? 'weekly' : null })
      );
      expect(m.rule).toBe('overdue_cupboards');
      expect(m.firstVisit).toBe('full_reset');
      expect(m.ongoing).toBeNull();
    }
  });

  it('c needs both: over a year without cupboards, or cupboards within a year, is not Full Reset', () => {
    expect(matchPackage(q({ situation: 'event', lastCleaned: 'over_year', problems: ['floors'] })).firstVisit).toBe('deep_clean');
    expect(matchPackage(q({ situation: 'event', lastCleaned: 'year', problems: ['cupboards'] })).firstVisit).toBe('deep_clean');
  });

  it('d. reset: Deep Clean whatever the last clean', () => {
    for (const lastCleaned of ['month', 'quarter', 'year'] as const) {
      const m = matchPackage(q({ situation: 'reset', lastCleaned }));
      expect(m).toEqual({ rule: 'reset', firstVisit: 'deep_clean', ongoing: null, frequency: 'one_time' });
    }
  });

  it('e. event: within a month Standard, 1 to 3 months Standard Plus, longer Deep Clean', () => {
    const pkg = (lastCleaned: QuizAnswers['lastCleaned']) => matchPackage(q({ situation: 'event', lastCleaned })).firstVisit;
    expect(pkg('month')).toBe('standard');
    expect(pkg('quarter')).toBe('standard_plus');
    expect(pkg('year')).toBe('deep_clean');
    expect(pkg('over_year')).toBe('deep_clean');
    expect(matchPackage(q({ situation: 'event', lastCleaned: 'month' })).rule).toBe('one_time');
  });

  it('e. upkeep "Just once" follows the same table', () => {
    const pkg = (lastCleaned: QuizAnswers['lastCleaned']) =>
      matchPackage(q({ situation: 'upkeep', howOften: 'once', lastCleaned })).firstVisit;
    expect(pkg('month')).toBe('standard');
    expect(pkg('quarter')).toBe('standard_plus');
    expect(pkg('year')).toBe('deep_clean');
    expect(pkg('over_year')).toBe('deep_clean');
    expect(matchPackage(q({ situation: 'upkeep', howOften: 'once', lastCleaned: 'month' })).ongoing).toBeNull();
  });

  describe('f. recurring upkeep', () => {
    const rec = (a: Partial<QuizAnswers>) => matchPackage(q({ situation: 'upkeep', howOften: 'biweekly', lastCleaned: 'month', ...a }));

    it('ongoing is Standard by default', () => {
      expect(rec({ problems: ['floors'] }).ongoing).toBe('standard');
    });

    it('ongoing is Standard Plus when they picked dust and baseboards', () => {
      expect(rec({ problems: ['dust'] }).ongoing).toBe('standard_plus');
    });

    it('ongoing is Standard Plus with 3 or more problems, Standard with 2', () => {
      expect(rec({ problems: ['floors', 'pets', 'bathrooms'] }).ongoing).toBe('standard_plus');
      expect(rec({ problems: ['floors', 'pets'] }).ongoing).toBe('standard');
    });

    it('first visit within a month is the same package as ongoing', () => {
      expect(rec({ lastCleaned: 'month', problems: [] })).toMatchObject({ firstVisit: 'standard', ongoing: 'standard' });
      expect(rec({ lastCleaned: 'month', problems: ['dust'] })).toMatchObject({ firstVisit: 'standard_plus', ongoing: 'standard_plus' });
    });

    it('first visit 1 to 3 months is Standard Plus', () => {
      expect(rec({ lastCleaned: 'quarter' })).toMatchObject({ firstVisit: 'standard_plus', ongoing: 'standard' });
    });

    it('first visit longer ago is Deep Clean', () => {
      expect(rec({ lastCleaned: 'year' })).toMatchObject({ firstVisit: 'deep_clean', ongoing: 'standard' });
      expect(rec({ lastCleaned: 'over_year', problems: ['dust'] })).toMatchObject({ firstVisit: 'deep_clean', ongoing: 'standard_plus' });
    });

    it('maps how often to the rate card frequency', () => {
      expect(rec({ howOften: 'weekly' }).frequency).toBe('weekly');
      expect(rec({ howOften: 'biweekly' }).frequency).toBe('biweekly');
      expect(rec({ howOften: 'monthly' }).frequency).toBe('monthly');
      expect(rec({}).rule).toBe('recurring');
    });
  });

  it('isRecurring is true only for upkeep with weekly, every 2 weeks or monthly', () => {
    expect(isRecurring(q({ situation: 'upkeep', howOften: 'weekly' }))).toBe(true);
    expect(isRecurring(q({ situation: 'upkeep', howOften: 'once' }))).toBe(false);
    expect(isRecurring(q({ situation: 'event', howOften: 'weekly' }))).toBe(false);
  });
});
