/**
 * For tests: ./server with a hook around every call to the database and to Zernio,
 * so that a test can do something else, or stop the server for good, at each step
 * of a longer piece of work.
 */
import { AsyncLocalStorage } from 'async_hooks';
import { createClient as createSupabase, type SupabaseClient } from '@supabase/supabase-js';
import { testDatabase } from './server';

export * from './server';

export interface Moment {
  step: number;
  when: 'before' | 'after';
}

interface Run {
  count: number;
  at?: Moment;
  action?: () => Promise<unknown>;
}

const current = new AsyncLocalStorage<Run>();

async function through(real: () => Promise<Response>): Promise<Response> {
  const run = current.getStore();
  if (!run) return real();
  const step = run.count++;
  const act = async (when: Moment['when']) => {
    if (run.at?.step === step && run.at.when === when) await current.exit(run.action!);
  };
  await act('before');
  const answer = await real();
  await act('after');
  return answer;
}

let hooked: Promise<SupabaseClient> | undefined;
export const createServiceClient = () =>
  (hooked ??= testDatabase().then(({ rest }) =>
    createSupabase('http://database.test', 'service-key', {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => through(() => rest(new Request(input, init))) },
    })
  ));

const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => through(() => realFetch(input, init));

/** Every moment of a piece of work: before and after each of its calls. */
export async function momentsOf(work: () => Promise<unknown>): Promise<Moment[]> {
  const run: Run = { count: 0 };
  await current.run(run, work);
  return Array.from({ length: run.count }, (_, step) => [
    { step, when: 'before' as const },
    { step, when: 'after' as const },
  ]).flat();
}

/** Does `work`, and at that moment all of `other` in between. */
export const meanwhile = <T>(work: () => Promise<T>, at: Moment, other: () => Promise<unknown>): Promise<T> =>
  current.run({ count: 0, at, action: other }, work);

/** Does `work` until that moment, where the server stops for good. */
export function stopAt(work: () => Promise<unknown>, at: Moment): Promise<void> {
  return new Promise((stopped, failed) => {
    const action = () => {
      stopped();
      return new Promise(() => {});
    };
    current.run({ count: 0, at, action }, work).then(() => failed(new Error('The work was done before that moment')), failed);
  });
}
