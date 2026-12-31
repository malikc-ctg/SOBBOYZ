import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Builds a case-insensitive exact-match pattern for `.ilike('email', ...)`.
 * Without this, an account registered as `%@example.com` or `j_n@example.com`
 * would match other people's records. `*` and `%` cannot be escaped reliably
 * through PostgREST, so those addresses match nothing.
 */
export function exactEmailPattern(email: string): string {
  if (/[*%]/.test(email)) return '';
  return email.trim().replace(/([\\_])/g, '\\$1');
}

/** Finds the employee record of a signed-in user. Needs the service client. */
export async function findEmployeeId(
  service: SupabaseClient,
  user: { id: string; email?: string | null }
): Promise<string | null> {
  const { data: linked } = await service
    .from('employees')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle();
  if (linked) return linked.id;
  if (!user.email) return null;

  // Records created by an admin may not be linked to the login yet.
  const { data: byEmail } = await service
    .from('employees')
    .select('id')
    .is('profile_id', null)
    .ilike('email', exactEmailPattern(user.email))
    .maybeSingle();
  return byEmail?.id ?? null;
}

/** Ids of jobs the employee was added to through the multi-cleaner table. */
export async function crewJobIds(service: SupabaseClient, employeeId: string): Promise<string[]> {
  const { data } = await service.from('job_cleaners').select('job_id').eq('employee_id', employeeId);
  return (data ?? []).map((row: { job_id: string }) => row.job_id);
}

/** True when the employee is assigned to the job or holds a live offer for it. */
export async function canEmployeeViewJob(
  service: SupabaseClient,
  employeeId: string,
  job: { id: string; assigned_employee_id?: string | null; assigned_employee_ids?: string[] | null }
): Promise<boolean> {
  if (job.assigned_employee_id === employeeId) return true;
  if (job.assigned_employee_ids?.includes(employeeId)) return true;
  if ((await crewJobIds(service, employeeId)).includes(job.id)) return true;

  const { data: offer } = await service
    .from('job_offers')
    .select('id')
    .eq('job_id', job.id)
    .eq('employee_id', employeeId)
    .in('status', ['pending', 'accepted'])
    .limit(1)
    .maybeSingle();
  return Boolean(offer);
}

const COWORKER_FIELDS = ['id', 'full_name', 'phone'];
const CUSTOMER_BILLING_FIELDS = [
  'stripe_customer_id',
  'qbo_customer_id',
  'credit_balance',
  'tax_id',
  'tax_exempt',
  'billing_terms',
  'accounts_payable_name',
  'accounts_payable_email',
  'accounts_payable_phone',
  'referral_code',
];

function pick(record: any, fields: string[]): any {
  if (!record) return record;
  return Object.fromEntries(fields.filter((f) => f in record).map((f) => [f, record[f]]));
}

/** Removes coworkers' pay and private notes, and client billing details. */
export function redactJobForEmployee<T extends Record<string, any>>(job: T): T {
  const out: Record<string, any> = { ...job };
  if (out.employee) out.employee = pick(out.employee, COWORKER_FIELDS);
  if (Array.isArray(out.assigned_employees)) {
    out.assigned_employees = out.assigned_employees.map((e: any) => pick(e, COWORKER_FIELDS));
  }
  if (out.customer) {
    out.customer = Object.fromEntries(
      Object.entries(out.customer).filter(([key]) => !CUSTOMER_BILLING_FIELDS.includes(key))
    );
  }
  return out as T;
}
