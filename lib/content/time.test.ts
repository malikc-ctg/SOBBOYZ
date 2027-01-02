import { describe, expect, it } from 'vitest';
import { addDays, formatWhen, fromToronto, monthGrid, suggestTime, torontoDay, torontoTime, weekday } from './time';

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

  it('lays a month out in whole weeks from Sunday to Saturday', () => {
    for (const month of ['2026-02', '2027-01', '2027-02', '2027-05', '2027-08', '2028-02', '2027-12']) {
      const days = monthGrid(month);
      expect(days.length % 7).toBe(0);
      expect([weekday(days[0]), weekday(days[days.length - 1])]).toEqual([0, 6]);
      const last = addDays(addDays(`${month}-28`, 4).slice(0, 8) + '01', -1);
      expect(days).toContain(`${month}-01`);
      expect(days).toContain(last);
      // No week without a day of the month itself.
      expect(days[6] >= `${month}-01` && days[days.length - 7] <= last).toBe(true);
    }
    expect(monthGrid('2026-02')).toHaveLength(28);
  });

  it('suggests six in the evening, or an hour from now when that is later', () => {
    const noon = new Date('2027-01-05T17:00:00Z');
    expect(suggestTime('2027-01-05', noon).toISOString()).toBe('2027-01-05T23:00:00.000Z');
    expect(suggestTime('2027-01-06', noon).toISOString()).toBe('2027-01-06T23:00:00.000Z');
    expect(suggestTime('2027-01-05', new Date('2027-01-05T22:50:00Z')).toISOString()).toBe('2027-01-06T00:00:00.000Z');
  });

  it('counts days and shows a moment', () => {
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
    expect(formatWhen('2027-01-05T23:00:00Z').replace(/\s/g, ' ')).toBe('Tue, Jan 5, 6:00 PM');
    expect(torontoDay('2027-01-02T04:59:00Z')).toBe('2027-01-01');
  });
});
