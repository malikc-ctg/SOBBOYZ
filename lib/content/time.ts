/** Posting times are always shown and typed in Toronto time, whatever the device says. */

export const ZONE = 'America/Toronto';

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function wallClock(date: Date) {
  const found = Object.fromEntries(parts.formatToParts(date).map((part) => [part.type, part.value]));
  return { day: `${found.year}-${found.month}-${found.day}`, time: `${found.hour}:${found.minute}` };
}

/** YYYY-MM-DD in Toronto. */
export const torontoDay = (date: Date | string) => wallClock(new Date(date)).day;

/** HH:mm in Toronto, 24-hour, as time inputs want it. */
export const torontoTime = (date: Date | string) => wallClock(new Date(date)).time;

/** The instant a Toronto wall clock shows this day and time. */
export function fromToronto(day: string, time: string): Date {
  const wanted = Date.parse(`${day}T${time}:00Z`);
  const offsetAt = (instant: number) => {
    const shown = wallClock(new Date(instant));
    return Date.parse(`${shown.day}T${shown.time}:00Z`) - instant;
  };
  // The offset can differ between the guess and the answer on the days the clocks change.
  const guess = wanted - offsetAt(wanted);
  return new Date(wanted - offsetAt(guess));
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** 0 for Sunday to 6 for Saturday. */
export const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

/** Every day of the weeks a YYYY-MM month touches, from a Sunday to a Saturday. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const start = addDays(first, -weekday(first));
  const days: string[] = [];
  for (let day = start; day.slice(0, 7) <= month || weekday(day) !== 0; day = addDays(day, 1)) days.push(day);
  return days;
}

/** When a post for this day goes out unless someone says otherwise: 6 PM, or in an hour if that is later. */
export function suggestTime(day: string, now = new Date()): Date {
  const quarter = 15 * 60_000;
  const soon = new Date(Math.ceil((now.getTime() + 60 * 60_000) / quarter) * quarter);
  const evening = fromToronto(day, '18:00');
  return evening > soon ? evening : soon;
}

/** Formats a YYYY-MM-DD day, for example "Mon, Jan 5". */
export const formatDay = (
  day: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
) => new Intl.DateTimeFormat('en-CA', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));

/** For example "6:00 PM", which never breaks over two lines. */
export const formatTime = (date: Date | string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' })
    .format(new Date(date))
    .replace(/\s/, '\u00a0');

/** For tight places: 6 PM instead of 6:00 PM. */
export const formatTimeShort = (date: Date | string) => formatTime(date).replace(':00', '');

/** For example "Mon, Jan 5, 6:00 PM". */
export const formatWhen = (date: Date | string) => `${formatDay(torontoDay(date))}, ${formatTime(date)}`;
