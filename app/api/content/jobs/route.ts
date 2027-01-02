import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { failure } from '@/lib/content/access';

export const dynamic = 'force-dynamic';

const COLUMNS = `id, job_number, scheduled_date, service_type,
  customer:customers(full_name, company_name), consent:job_media_consent(allowed, note)`;
const LIMIT = 20;

/** Jobs to link footage to, by job number or client name. Newest first. */
export async function GET(request: Request) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;

  const text = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 100);
  const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  try {
    const service = await createServiceClient();
    const newest = () =>
      service.from('jobs').select(COLUMNS).order('scheduled_date', { ascending: false, nullsFirst: false }).limit(LIMIT);

    const clients = text
      ? await Promise.all(
          ['full_name', 'company_name'].map((column) =>
            service.from('customers').select('id').ilike(column, pattern).limit(50)
          )
        )
      : [];
    const clientIds = clients.flatMap((found) => (found.data ?? []).map((row) => row.id));
    const answers = await Promise.all([
      text ? newest().ilike('job_number', pattern) : newest(),
      ...(clientIds.length ? [newest().in('customer_id', clientIds)] : []),
    ]);
    const failed = [...clients, ...answers].find((answer) => answer.error);
    if (failed) throw failed.error;

    const jobs = new Map(
      answers
        .flatMap((answer) => (answer.data ?? []) as any[])
        .map((job) => [
          job.id,
          {
            id: job.id,
            job_number: job.job_number,
            job_date: job.scheduled_date,
            service: String(job.service_type ?? '').replace(/_/g, ' '),
            customer_name: job.customer?.company_name || job.customer?.full_name || null,
            consent: job.consent?.allowed ?? false,
          },
        ])
    );
    return NextResponse.json({ jobs: Array.from(jobs.values()).slice(0, LIMIT) });
  } catch (error) {
    return failure(error, 'Could not search the jobs');
  }
}
