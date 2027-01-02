/**
 * For tests: takes the place of @/lib/supabase/server. Requests come from
 * whoever `signIn` named and reach the in-process database.
 */
import { openTestDatabase, type TestDatabase } from './database';

const id = (n: number) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;

export const PEOPLE = {
  boss: { id: id(1), role: 'admin', full_name: 'Bo Boss', email: 'boss@test.local' },
  second: { id: id(2), role: 'admin', full_name: 'Sam Second', email: 'second@test.local' },
  rep: { id: id(3), role: 'sales', full_name: 'Ria Rep', email: 'rep@test.local' },
  cleaner: { id: id(4), role: 'employee', full_name: 'Cleo Cleaner', email: 'cleaner@test.local' },
  shopper: { id: id(5), role: 'customer', full_name: 'Shay Shopper', email: 'shopper@test.local' },
};
export type Person = keyof typeof PEOPLE;

/** allowed: its client agreed to marketing use. silent: nobody asked yet. offered: not the cleaner's, only offered. */
export const JOBS = { allowed: id(11), silent: id(12), offered: id(13) };

let user: { id: string; email: string } | null = null;
let database: Promise<TestDatabase> | undefined;

export const testDatabase = () => (database ??= openTestDatabase());
export const signIn = (person: Person | null) => void (user = person && PEOPLE[person]);

export const createServiceClient = async () => (await testDatabase()).service;
export const createClient = async () => ({
  auth: { getUser: async () => ({ data: { user }, error: null }) },
});

/** Empties the database and puts the people and jobs back. */
export async function resetScene() {
  const { sql, reset } = await testDatabase();
  await reset();
  for (const person of Object.values(PEOPLE)) {
    await sql('insert into auth.users (id) values ($1)', [person.id]);
    await sql('insert into profiles (id, role, full_name, email) values ($1, $2, $3, $4)', [
      person.id,
      person.role,
      person.full_name,
      person.email,
    ]);
  }
  await sql(
    `insert into customers (id, full_name, company_name) values
       ($1, 'Ava Sample', null), ($2, 'Ben Example', 'Example Offices')`,
    [id(21), id(22)]
  );
  await sql('insert into employees (id, profile_id, email) values ($1, $2, $3)', [
    id(31),
    PEOPLE.cleaner.id,
    PEOPLE.cleaner.email,
  ]);
  await sql(
    `insert into jobs (id, job_number, customer_id, service_type, address_line1, city, scheduled_date, assigned_employee_id)
     values ($1, 'SOB-1', $4, 'deep_clean', '12 King St', 'Toronto', '2027-01-04', $6),
            ($2, 'SOB-2', $5, 'office_clean', '5 Bay St', 'Toronto', '2027-01-05', $6),
            ($3, 'SOB-3', $5, 'office_clean', '7 Bay St', 'Toronto', '2027-01-06', null)`,
    [JOBS.allowed, JOBS.silent, JOBS.offered, id(21), id(22), id(31)]
  );
  await sql(`insert into job_offers (job_id, employee_id, status) values ($1, $2, 'pending')`, [JOBS.offered, id(31)]);
  await sql('insert into job_media_consent (job_id, allowed) values ($1, true)', [JOBS.allowed]);
  signIn('boss');
}

interface Call {
  method?: string;
  body?: unknown;
  id?: string;
  query?: string;
}

/** Calls a route handler the way the browser would and returns its status with the answer. */
export async function call(
  handler: (request: Request, context: { params: { id: string } }) => Promise<Response>,
  { method, body, id: param = '', query = '' }: Call = {}
): Promise<{ status: number } & Record<string, any>> {
  const request = new Request(`http://app.test/${query}`, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const response = await handler(request, { params: { id: param } });
  return { ...(await response.json().catch(() => ({}))), status: response.status };
}
