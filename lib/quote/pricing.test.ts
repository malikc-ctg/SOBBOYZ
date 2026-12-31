import { describe, expect, it } from 'vitest';
import { ADD_ONS, CONDO_RATES, BASEMENT_RATES, HOUSE_RATES, FREQUENCY_DISCOUNT } from '@/lib/pricing/constants';
import { wizardCopy, discountPct } from '@/content/quote-paths';
import { residential } from '@/content/site';
import {
  formatDollars,
  formatExact,
  lowEnd,
  priceFor,
  quoteQuiz,
  relevantAddOns,
  addOnPrice,
} from './pricing';
import { findSize, sizeChoices } from './place';
import { matchPackage } from './match';
import { coverageFor, packageTasks } from './coverage';
import { PLACE_TYPES, type QuizAnswers } from './types';

const condo = (sqft: number, fullBaths = 1) => ({ propertyType: 'condo' as const, sqft, fullBaths, halfBaths: 0 });
const house = (sqft: number, fullBaths = 2) => ({ propertyType: 'house' as const, sqft, fullBaths, halfBaths: 0 });

describe('required test prices', () => {
  it('450 sq ft condo, 1 bath, Standard, one-time: $199', () => {
    const p = priceFor(condo(450), 'standard', 'one_time');
    expect(p).toEqual({ kind: 'fixed', amount: 199, discountPercent: 0 });
    expect(formatDollars(199)).toBe('199');
  });

  it('1,000 sq ft condo, 1 bath, Standard, bi-weekly: $220.15, shown as $220', () => {
    const p = priceFor(condo(1000), 'standard', 'biweekly');
    expect(p).toEqual({ kind: 'fixed', amount: 220.15, discountPercent: -0.15 });
    expect(formatDollars(220.15)).toBe('220');
    expect(formatExact(220.15)).toBe('220.15');
  });

  it('2,200 sq ft house, 2 baths, Deep Clean: $639 to $859, never collapsed', () => {
    const p = priceFor(house(2200), 'deep_clean', 'one_time');
    expect(p).toEqual({ kind: 'range', low: 639, high: 859 });
    expect(lowEnd(p)).toBe(639);
  });
});

describe('price kinds', () => {
  it('Full Reset is not on the rate card: priced from photos, no number', () => {
    expect(priceFor(house(2200), 'full_reset', 'one_time')).toEqual({ kind: 'photos' });
    expect(lowEnd({ kind: 'photos' })).toBeNull();
  });

  it('requiresCustomQuote becomes a custom quote: condo over 1,400 and house 3,000+', () => {
    const overCondo = findSize('condo', 'condo-5')!;
    const bigHouse = findSize('house', 'house-5')!;
    expect(overCondo.custom).toBe(true);
    expect(bigHouse.custom).toBe(true);
    expect(priceFor(condo(overCondo.sqft), 'standard', 'one_time')).toEqual({ kind: 'custom' });
    expect(priceFor(house(bigHouse.sqft), 'deep_clean', 'one_time')).toEqual({ kind: 'custom' });
  });

  it('formats thousands', () => {
    expect(formatDollars(1225)).toBe('1,225');
    expect(formatExact(1105)).toBe('1,105');
  });
});

describe('size choices come from the rate card bands', () => {
  const tables = { condo: CONDO_RATES, basement: BASEMENT_RATES, house: HOUSE_RATES };

  it('one choice per band, plus a custom size for condo and house only', () => {
    expect(sizeChoices('condo')).toHaveLength(CONDO_RATES.length + 1);
    expect(sizeChoices('house')).toHaveLength(HOUSE_RATES.length + 1);
    expect(sizeChoices('basement')).toHaveLength(BASEMENT_RATES.length);
  });

  it('every square footage is strictly inside its band, never on an edge', () => {
    for (const t of PLACE_TYPES) {
      for (const c of sizeChoices(t)) {
        expect(c.sqft).toBeGreaterThan(c.sqftMin);
        if (c.sqftMax !== null) expect(c.sqft).toBeLessThan(c.sqftMax);
      }
    }
  });

  it('each band choice prices in its own band', () => {
    for (const t of PLACE_TYPES) {
      sizeChoices(t)
        .filter((c) => !c.custom)
        .forEach((c, i) => {
          const p = priceFor({ propertyType: t, sqft: c.sqft, fullBaths: 1, halfBaths: 0 }, 'standard', 'one_time');
          const baths = Math.max(0, 1 - 1);
          expect(p).toEqual({ kind: 'fixed', amount: tables[t][i].standard + baths, discountPercent: 0 });
        });
    }
  });

  it('custom sizes are labelled "Over 1,400 sq ft" and "3,000+ sq ft"', () => {
    const condoCustom = sizeChoices('condo').find((c) => c.custom)!;
    const houseCustom = sizeChoices('house').find((c) => c.custom)!;
    expect(wizardCopy.home.place.customSizeText.condo).toBe('Over 1,400 sq ft');
    expect(wizardCopy.home.place.customSizeText.house).toBe('3,000+ sq ft');
    expect(condoCustom.sqftMin).toBe(1400);
    expect(houseCustom.sqftMin).toBe(3000);
  });

  it('reads bedroom and bath hints from the rate card', () => {
    expect(findSize('condo', 'condo-0')).toMatchObject({ beds: 0, bathsHint: null, fullBaths: 1, halfBaths: 0 });
    expect(findSize('condo', 'condo-3')).toMatchObject({ beds: 2, bathsHint: 2, fullBaths: 2 });
    expect(findSize('house', 'house-1')).toMatchObject({ beds: 3, bathsHint: 1.5, fullBaths: 1, halfBaths: 1 });
    expect(findSize('basement', 'basement-1')).toMatchObject({ beds: 1, bathsHint: null, fullBaths: 1 });
  });
});

describe('frequency discount labels come from FREQUENCY_DISCOUNT', () => {
  it('monthly 10%, every 2 weeks 15%, weekly 20%', () => {
    expect(discountPct('monthly')).toBe(10);
    expect(discountPct('biweekly')).toBe(15);
    expect(discountPct('weekly')).toBe(20);
    const tags = Object.fromEntries(wizardCopy.home.freq.options.map((o) => [o.id, o.tag]));
    expect(tags).toMatchObject({ weekly: 'Save 20%', biweekly: 'Save 15%', monthly: 'Save 10%' });
  });

  it('the hint says up to 20%, not 15%', () => {
    const max = Math.round(Math.max(...Object.values(FREQUENCY_DISCOUNT).map(Math.abs)) * 100);
    expect(wizardCopy.home.freq.hint).toContain(`up to ${max}%`);
    expect(wizardCopy.home.freq.hint).not.toContain('15%');
  });
});

describe('whole quote', () => {
  const answers = (a: Partial<QuizAnswers> & Pick<QuizAnswers, 'situation'>): QuizAnswers => ({
    problems: [],
    empty: null,
    lastCleaned: null,
    howOften: null,
    ...a,
  });

  it('recurring: first visit gets no recurring discount, ongoing does', () => {
    const qq = quoteQuiz(answers({ situation: 'upkeep', howOften: 'biweekly', lastCleaned: 'month' }), condo(1000));
    expect(qq.firstVisit).toEqual({ kind: 'fixed', amount: 259, discountPercent: 0 });
    expect(qq.ongoing).toEqual({ kind: 'fixed', amount: 220.15, discountPercent: -0.15 });
  });

  it('recurring with a Deep Clean first visit on a big house: range first, fixed ongoing', () => {
    const qq = quoteQuiz(answers({ situation: 'upkeep', howOften: 'weekly', lastCleaned: 'year' }), house(2200));
    expect(qq.firstVisit).toEqual({ kind: 'range', low: 639, high: 859 });
    expect(qq.ongoing).toEqual({ kind: 'fixed', amount: 288, discountPercent: -0.2 });
  });

  it('one-time plans have no ongoing price', () => {
    expect(quoteQuiz(answers({ situation: 'reset', lastCleaned: 'year' }), condo(450)).ongoing).toBeNull();
  });

  it('add-ons update the total, from ADD_ONS prices', () => {
    const a = answers({ situation: 'event', lastCleaned: 'month', problems: ['pets', 'kitchen'] });
    const base = quoteQuiz(a, condo(450));
    const withAll = quoteQuiz(a, condo(450), ['heavy_pet_hair', 'inside_oven', 'inside_fridge']);
    const sum = ['heavy_pet_hair', 'inside_oven', 'inside_fridge']
      .map((id) => ADD_ONS.find((x) => x.id === id)!.price!)
      .reduce((x, y) => x + y, 0);
    expect(base.firstVisit).toMatchObject({ amount: 199 });
    expect(withAll.firstVisit).toMatchObject({ amount: 199 + sum });
  });

  it('add-ons that are not relevant are ignored', () => {
    const qq = quoteQuiz(answers({ situation: 'event', lastCleaned: 'month', problems: [] }), condo(450), ['heavy_pet_hair']);
    expect(qq.addOnIds).toEqual([]);
    expect(qq.firstVisit).toMatchObject({ amount: 199 });
  });

  it('add-ons apply to every visit of a recurring plan, after the discount', () => {
    const a = answers({ situation: 'upkeep', howOften: 'biweekly', lastCleaned: 'month', problems: ['pets'] });
    const qq = quoteQuiz(a, condo(1000), ['heavy_pet_hair']);
    expect(qq.firstVisit).toMatchObject({ amount: 259 + 20 });
    expect(qq.ongoing).toMatchObject({ amount: 240.15 });
  });
});

describe('relevant add-ons', () => {
  const m = (a: Partial<QuizAnswers> & Pick<QuizAnswers, 'situation'>) =>
    matchPackage({ problems: [], empty: null, lastCleaned: null, howOften: null, ...a });

  it('pet hair offers heavy pet hair; kitchen offers oven and fridge; cupboards offers cabinets', () => {
    const match = m({ situation: 'event', lastCleaned: 'month' });
    expect(relevantAddOns(['pets'], match)).toEqual(['heavy_pet_hair']);
    expect(relevantAddOns(['kitchen'], match)).toEqual(['inside_oven', 'inside_fridge']);
    expect(relevantAddOns(['cupboards'], match)).toEqual(['inside_cabinets']);
    expect(relevantAddOns(['floors', 'dust', 'bathrooms'], match)).toEqual([]);
  });

  it('not offered when already included: oven and fridge in Deep Clean, cabinets in Move-In / Move-Out', () => {
    expect(relevantAddOns(['kitchen'], m({ situation: 'reset', lastCleaned: 'year' }))).toEqual([]);
    expect(relevantAddOns(['kitchen', 'cupboards', 'pets'], m({ situation: 'move', empty: true }))).toEqual(['heavy_pet_hair']);
  });

  it('none for Full Reset', () => {
    expect(relevantAddOns(['pets', 'kitchen'], m({ situation: 'move', empty: false }))).toEqual([]);
  });

  it('recurring plans check the ongoing package', () => {
    const match = m({ situation: 'upkeep', howOften: 'weekly', lastCleaned: 'year' });
    expect(match.firstVisit).toBe('deep_clean');
    expect(relevantAddOns(['kitchen'], match)).toEqual(['inside_oven', 'inside_fridge']);
  });

  it('prices come from ADD_ONS', () => {
    expect(addOnPrice('heavy_pet_hair')).toBe(20);
    expect(addOnPrice('inside_oven')).toBe(30);
    expect(addOnPrice('inside_fridge')).toBe(30);
    expect(addOnPrice('inside_cabinets')).toBe(40);
  });
});

describe('what it covers uses only residential package tasks', () => {
  const allTasks = new Set(residential.packages.flatMap((p) => p.items));

  it('every coverage line is copied word for word from content/site.ts', () => {
    for (const lines of Object.values(wizardCopy.home.coverage)) {
      for (const line of lines) expect(allTasks.has(line)).toBe(true);
    }
  });

  it('shows only tasks inside the matched package', () => {
    expect(coverageFor('bathrooms', 'standard')).toEqual(['Bathrooms: toilet, tub, shower, sink, mirror']);
    expect(coverageFor('bathrooms', 'deep_clean')).toContain('Full grout scrub, shower descale');
    expect(coverageFor('cupboards', 'deep_clean')).toEqual([]);
    expect(coverageFor('cupboards', 'full_reset')).toEqual([
      'Inside all cabinets and drawers, emptied',
      'Inside closets, shelving and floors',
    ]);
    for (const pkg of ['standard', 'standard_plus', 'deep_clean', 'full_reset', 'move_in_out'] as const) {
      const tasks = new Set(packageTasks(pkg));
      for (const p of ['bathrooms', 'kitchen', 'dust', 'floors', 'pets', 'cupboards'] as const) {
        for (const line of coverageFor(p, pkg)) expect(tasks.has(line)).toBe(true);
      }
    }
  });
});
