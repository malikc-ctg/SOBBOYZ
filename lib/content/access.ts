/** Who may use the content library. Admins and sales see all; cleaners see their own. */
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { crewJobIds, findEmployeeId } from '@/lib/employee-access';
import { ZernioError } from './zernio';

export const CONTENT_ROLES = ['admin', 'sales', 'employee', 'contractor'];

export function isContentStaff(role: string): boolean {
  return role === 'admin' || role === 'sales';
}

/** True when the cleaner works this job. An offer they have not accepted does not count. */
export async function isAssignedToJob(
  service: SupabaseClient,
  user: { id: string; email?: string | null },
  jobId: string
): Promise<boolean> {
  const employeeId = await findEmployeeId(service, user);
  if (!employeeId) return false;

  const { data: job } = await service
    .from('jobs')
    .select('id, assigned_employee_id, assigned_employee_ids')
    .eq('id', jobId)
    .maybeSingle();
  if (!job) return false;
  if (job.assigned_employee_id === employeeId) return true;
  if (job.assigned_employee_ids?.includes(employeeId)) return true;
  if ((await crewJobIds(service, employeeId)).includes(jobId)) return true;

  const { data: offer } = await service
    .from('job_offers')
    .select('id')
    .eq('job_id', jobId)
    .eq('employee_id', employeeId)
    .eq('status', 'accepted')
    .limit(1)
    .maybeSingle();
  return Boolean(offer);
}

/** An expected refusal, worded for the person on screen. */
export class ContentError extends Error {
  constructor(
    message: string,
    readonly status = 422,
    readonly problems?: string[]
  ) {
    super(message);
    this.name = 'ContentError';
  }
}

/** True for a refusal by the rules in the database (see the content library migration). */
export const isRuleError = (error: unknown) => (error as { code?: string })?.code === 'P0001';

/** Turns a caught error into an answer: refusals keep their wording, anything else is logged. */
export function failure(error: unknown, fallback: string): NextResponse {
  if (error instanceof ContentError) {
    return NextResponse.json({ error: error.message, problems: error.problems }, { status: error.status });
  }
  if (isRuleError(error)) return NextResponse.json({ error: (error as Error).message }, { status: 422 });
  if (error instanceof ZernioError) return NextResponse.json({ error: `Zernio: ${error.message}` }, { status: 502 });
  console.error(fallback, error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export const STORAGE_MISSING = () => NextResponse.json({ error: 'File storage is not set up yet' }, { status: 503 });

export const ZERNIO_MISSING = () => NextResponse.json({ error: 'Zernio is not connected yet' }, { status: 503 });

export const NOT_FOUND = () => NextResponse.json({ error: 'Not found' }, { status: 404 });

export const isId = (value: string | null | undefined): value is string =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value ?? '');
