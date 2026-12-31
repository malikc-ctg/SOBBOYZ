import { createServiceClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, requireRole } from '@/lib/api-auth';
import { canEmployeeViewJob, findEmployeeId, redactJobForEmployee } from '@/lib/employee-access';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const supabase = await createServiceClient();
    const isAdmin = auth.role === 'admin';

    const { data, error } = await supabase
      .from('jobs')
      .select('*, customer:customers(*), employee:employees(*), zone:zones(*)')
      .eq('id', params.id)
      .single();

    if (error) throw error;

    // Employees may open jobs they are assigned to or have been offered.
    if (!isAdmin) {
      const employeeId = await findEmployeeId(supabase, auth);
      if (!employeeId || !(await canEmployeeViewJob(supabase, employeeId, data))) {
        return NextResponse.json({ error: 'Forbidden: insufficient permissions' }, { status: 403 });
      }
    }

    // Fetch photos attached to this job
    const { data: photos } = await supabase
      .from('job_photos')
      .select('*, employee:employees(id, full_name, phone)')
      .eq('job_id', params.id)
      .order('uploaded_at', { ascending: true });

    data.photos = photos || [];

    // Fetch checklists attached to this job
    const { data: checklists } = await supabase
      .from('job_checklists')
      .select('*, employee:employees(id, full_name)')
      .eq('job_id', params.id)
      .order('submitted_at', { ascending: false });

    data.checklists = checklists || [];

    if (data?.assigned_employee_ids && Array.isArray(data.assigned_employee_ids) && data.assigned_employee_ids.length > 0) {
      const { data: crew } = await supabase
        .from('employees')
        .select('*')
        .in('id', data.assigned_employee_ids);
      data.assigned_employees = crew || [];
    } else if (data?.employee) {
      data.assigned_employees = [data.employee];
    }
    
    return NextResponse.json(isAdmin ? data : redactJobForEmployee(data));
  } catch (err: unknown) {
    console.error(`Error fetching job ${params.id}:`, err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
  // Admin-only
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;

    const supabase = await createServiceClient();
    const body = await request.json();
    const { customer, employee, zone, ...updateData } = body;

    const { data, error } = await supabase
      .from('jobs')
      .update({ ...updateData, updated_at: new Date().toISOString() })
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    // Cascade relevant updates to Customer
    if (data.customer_id) {
      const custUpdate: any = {};
      if (body.city !== undefined) custUpdate.city = body.city;
      // You can expand this if jobs start tracking customer name/phone directly
      
      if (Object.keys(custUpdate).length > 0) {
        await supabase.from('customers').update(custUpdate).eq('id', data.customer_id);
      }
    }

    // Refresh finance PnL if price or status might have changed
    try {
      await supabase.rpc('refresh_zone_monthly_pnl');
    } catch (pnlError) {
      console.error('Failed to refresh PnL view:', pnlError);
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    console.error(`Error updating job ${params.id}:`, err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
