import { describe, expect, it } from 'vitest';
import { addDays, formatWhen, fromToronto, torontoDay, torontoTime } from './time';

describe('Toronto time', () => {
  it('turns a typed day and time into the right moment, summer and winter', () => {
    expect(fromToronto('2027-01-05', '18:00').toISOString()).toBe('2027-01-05T23:00:00.000Z');
    expect(fromToronto('2027-07-05', '18:00').toISOString()).toBe('2027-07-05T22:00:00.000Z');
  });

  it('is right on both sides of the days the clocks change', () => {
    // 2027: forward on March 14 at 2:00, back on November 7 at 2:00.
    expect(fromToronto('2027-03-14', '01:59').toISOString()).toBe('2027-03-14T06:59:00.000Z');
    expect(fromToronto('2027-03-14', '03:00').toISOString()).toBe('2027-03-14T07:00:00.000Z');
    expect(fromToronto('2027-03-14', '00:00').toISOString()).toBe('2027-03-14T05:00:00.000Z');
    expect(fromToronto('2027-11-07', '00:30').toISOString()).toBe('2027-11-07T04:30:00.000Z');
    expect(fromToronto('2027-11-07', '03:00').toISOString()).toBe('2027-11-07T08:00:00.000Z');
    expect(fromToronto('2027-11-08', '00:00').toISOString()).toBe('2027-11-08T05:00:00.000Z');
  });

  it('shows what it was given, for every hour of a year', () => {
    for (let at = Date.UTC(2027, 0, 1); at < Date.UTC(2028, 0, 1); at += 3_600_000) {
      const day = torontoDay(new Date(at));
      const time = torontoTime(new Date(at));
      const back = fromToronto(day, time).getTime();
      // One hour exists twice in November; either reading of it is correct.
      if (back !== at) expect([day, Math.abs(back - at)]).toEqual(['2027-11-07', 3_600_000]);
    }
  });

  it('counts days and shows a moment', () => {
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
    expect(formatWhen('2027-01-05T23:00:00Z').replace(/\s/g, ' ')).toBe('Tue, Jan 5, 6:00 PM');
    expect(torontoDay('2027-01-02T04:59:00Z')).toBe('2027-01-01');
  });
});
