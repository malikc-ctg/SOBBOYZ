/** Who may use the content library. Admins and sales see all; cleaners see their own. */
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { crewJobIds, findEmployeeId } from '@/lib/employee-access';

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

export const STORAGE_MISSING = () =>
  NextResponse.json({ error: 'File storage is not set up yet' }, { status: 503 });

export const NOT_FOUND = () => NextResponse.json({ error: 'Not found' }, { status: 404 });
