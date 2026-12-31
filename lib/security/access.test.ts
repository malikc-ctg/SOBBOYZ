import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, any>;
const state: { user: Row | null; tables: Record<string, Row[]>; log: string[] } = {
  user: null,
  tables: {},
  log: [],
};

/** Small stand-in for the Supabase query builder: eq, in, is and ilike filter rows. */
function query(table: string) {
  let rows = [...(state.tables[table] ?? [])];
  const q: any = {
    select: () => q,
    order: () => q,
    limit: () => q,
    gte: () => q,
    lte: () => q,
    eq: (k: string, v: any) => ((rows = rows.filter((r) => r[k] === v)), q),
    neq: (k: string, v: any) => ((rows = rows.filter((r) => r[k] !== v)), q),
    is: (k: string, v: any) => ((rows = rows.filter((r) => (r[k] ?? null) === v)), q),
    in: (k: string, v: any[]) => ((rows = rows.filter((r) => v.includes(r[k]))), q),
    ilike: (k: string, v: string) =>
      ((rows = rows.filter((r) => String(r[k]).toLowerCase() === v.replace(/\\/g, '').toLowerCase())), q),
    or: (filter: string) => (state.log.push(`${table}.or:${filter}`), q),
    update: () => (state.log.push(`${table}.update`), q),
    maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
    single: async () => ({ data: rows[0] ?? null, error: rows[0] ? null : new Error('not found') }),
    then: (resolve: any) => resolve({ data: rows, error: null }),
  };
  return q;
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user }, error: null }) } }),
  createServiceClient: async () => ({ from: query }),
}));

import { isCronRequest, requireRole } from '@/lib/api-auth';
import { exactEmailPattern, redactJobForEmployee } from '@/lib/employee-access';
import { GET as listJobs } from '@/app/api/jobs/route';
import { GET as getJob } from '@/app/api/jobs/[id]/route';
import { POST as respond } from '@/app/api/offers/[id]/respond/route';

const get = (url: string) => {
  const request: any = new Request(url);
  request.nextUrl = new URL(url);
  return request;
};
const signIn = (id: string, role: string, extra: Row = {}) => {
  state.user = { id, email: `${id}@test.ca`, ...extra };
  state.tables.profiles = [{ id, role }];
};

beforeEach(() => {
  state.user = null;
  state.log = [];
  state.tables = {
    employees: [
      { id: 'emp1', profile_id: 'u1', email: 'u1@test.ca' },
      { id: 'emp2', profile_id: 'u2', email: 'u2@test.ca' },
    ],
    jobs: [
      {
        id: 'job1',
        assigned_employee_id: 'emp1',
        employee: { id: 'emp1', full_name: 'A', phone: '1', hourly_wage: 30, notes: '{"hourly_wage":30}' },
        customer: { full_name: 'C', phone: '2', notes: '{}', access_code: '9', stripe_customer_id: 'cus_1' },
      },
    ],
    job_offers: [{ id: 'offer1', job_id: 'job1', employee_id: 'emp1', status: 'pending' }],
  };
});

describe('requireRole', () => {
  it('rejects visitors and ordinary customers', async () => {
    expect(((await requireRole(['admin'])) as Response).status).toBe(401);
    signIn('c1', 'customer');
    expect(((await requireRole(['admin'])) as Response).status).toBe(403);
  });

  it('ignores a role that users can write into their own metadata', async () => {
    state.user = { id: 'x', user_metadata: { role: 'admin' } };
    state.tables.profiles = [];
    expect(((await requireRole(['admin'])) as Response).status).toBe(403);
  });

  it('lets admins through', async () => {
    signIn('a1', 'admin');
    expect(await requireRole(['admin'])).toMatchObject({ id: 'a1', role: 'admin' });
  });
});

describe('isCronRequest', () => {
  afterEach(() => vi.unstubAllEnvs());
  const call = (auth?: string) =>
    isCronRequest(new Request('http://x', { headers: auth ? { authorization: auth } : {} }));

  it('accepts only the exact secret', () => {
    vi.stubEnv('CRON_SECRET', 's3cret');
    expect(call('Bearer s3cret')).toBe(true);
    expect(call('Bearer wrong!')).toBe(false);
    expect(call()).toBe(false);
  });

  it('fails closed when no secret is configured', () => {
    vi.stubEnv('CRON_SECRET', '');
    expect(call('Bearer undefined')).toBe(false);
    expect(call('Bearer ')).toBe(false);
  });
});

describe('job access', () => {
  it('blocks visitors and customers', async () => {
    expect((await listJobs(get('http://x/api/jobs'))).status).toBe(401);
    signIn('c1', 'customer');
    expect((await listJobs(get('http://x/api/jobs'))).status).toBe(403);
    expect((await getJob(get('http://x'), { params: { id: 'job1' } })).status).toBe(403);
  });

  it('scopes the list to the signed-in cleaner, whatever employee_id is sent', async () => {
    signIn('u2', 'employee');
    await listJobs(get('http://x/api/jobs?employee_id=emp1'));
    expect(state.log).toEqual([
      'jobs.or:assigned_employee_id.eq.emp2,assigned_employee_ids.cs.{emp2}',
    ]);
  });

  it('opens a job only for its cleaner, without pay or billing data', async () => {
    signIn('u2', 'employee');
    expect((await getJob(get('http://x'), { params: { id: 'job1' } })).status).toBe(403);
    signIn('u1', 'employee');
    const res = await getJob(get('http://x'), { params: { id: 'job1' } });
    expect(res.status).toBe(200);
    const job = await res.json();
    expect(job.employee).toEqual({ id: 'emp1', full_name: 'A', phone: '1' });
    expect(job.customer).toEqual({ full_name: 'C', phone: '2', notes: '{}', access_code: '9' });
  });

  it('gives admins the full record', async () => {
    signIn('a1', 'admin');
    const job = await (await getJob(get('http://x'), { params: { id: 'job1' } })).json();
    expect(job.employee.hourly_wage).toBe(30);
  });
});

describe('job offers', () => {
  const answer = () =>
    respond(
      new Request('http://x', { method: 'POST', body: JSON.stringify({ action: 'accept' }) }) as any,
      { params: { id: 'offer1' } }
    );

  it('can only be answered by the employee who received them', async () => {
    signIn('u2', 'employee');
    expect((await answer()).status).toBe(404);
    expect(state.log).toEqual([]);
    signIn('u1', 'employee');
    expect((await answer()).status).toBe(200);
  });
});

describe('email matching', () => {
  it('treats wildcard characters literally', () => {
    expect(exactEmailPattern('j_n@test.ca')).toBe('j\\_n@test.ca');
    expect(exactEmailPattern('%@test.ca')).toBe('');
    expect(exactEmailPattern('*@test.ca')).toBe('');
  });
});

describe('redactJobForEmployee', () => {
  it('leaves the original untouched', () => {
    const job = state.tables.jobs[0];
    redactJobForEmployee(job);
    expect(job.employee.hourly_wage).toBe(30);
  });
});
