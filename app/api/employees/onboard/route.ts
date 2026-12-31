import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      invite_id, 
      password, 
      fullName, 
      phone, 
      hqAddress, 
      hqCoords, 
      maxRadius, 
      primaryZoneId, 
      additionalZoneIds, 
      bringsOwnSupplies, 
      hasVehicle 
    } = body;

    if (!invite_id || !password || !fullName || !phone || !primaryZoneId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // 1. Verify Invite
    const { data: employee, error: inviteError } = await supabase
      .from('employees')
      .select('*')
      .eq('id', invite_id)
      .maybeSingle();

    if (inviteError) {
      throw new Error(`Failed to verify invite: ${inviteError.message}`);
    }

    if (!employee) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
    }

    if (employee.status !== 'invited') {
      return NextResponse.json({ error: 'This invite has already been accepted or is no longer valid.' }, { status: 400 });
    }

    // 2. Create the Auth User
    let authUserId: string;
    let linkedExistingAccount = false;
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: employee.email,
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: phone
      }
    });

    if (authError) {
      if (authError.code !== 'email_exists' && !/already.*registered/i.test(authError.message)) {
        throw new Error(`Failed to create account: ${authError.message}`);
      }
      // An invite link must never reset the password of an existing account.
      // Its owner proves who they are by being signed in to it.
      const sessionClient = await createClient();
      const { data: { user: sessionUser } } = await sessionClient.auth.getUser();
      if (!sessionUser || sessionUser.email?.toLowerCase() !== employee.email.toLowerCase()) {
        return NextResponse.json(
          { error: 'An account with this email already exists. Log in to it first, then open your invite link again.' },
          { status: 409 }
        );
      }
      authUserId = sessionUser.id;
      linkedExistingAccount = true;
    } else {
      authUserId = authData.user.id;
    }

    // 3. Ensure Profile Exists, without downgrading staff such as admins
    const { data: existingProfile, error: roleError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUserId)
      .maybeSingle();
    if (roleError) {
      throw new Error(`Failed to read profile: ${roleError.message}`);
    }
    const role =
      existingProfile && existingProfile.role !== 'customer' ? existingProfile.role : 'employee';

    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({ 
        id: authUserId, 
        email: employee.email,
        role, 
        full_name: fullName, 
        phone: phone 
      }, { onConflict: 'id' });

    if (profileError) {
      throw new Error(`Failed to create profile: ${profileError.message}`);
    }

    // 4. Update Employee Record
    let existingNotes: any = {};
    if (employee.notes) {
      try {
        existingNotes = typeof employee.notes === 'string' ? JSON.parse(employee.notes) : employee.notes;
      } catch {
        existingNotes = { text: employee.notes };
      }
    }
    const updatedNotes = {
        ...existingNotes,
        hq_address: hqAddress,
        hq_coords: hqCoords,
        max_radius: maxRadius
    };

    const { error: updateError } = await supabase
      .from('employees')
      .update({
        profile_id: authUserId,
        full_name: fullName,
        phone: phone,
        status: 'active',
        zone_id: primaryZoneId,
        brings_own_supplies: bringsOwnSupplies,
        has_vehicle: hasVehicle,
        notes: JSON.stringify(updatedNotes)
      })
      .eq('id', invite_id);

    if (updateError) {
      throw new Error(`Failed to link employee record: ${updateError.message}`);
    }

    // 5. Insert Additional Zones
    if (additionalZoneIds && additionalZoneIds.length > 0) {
      await supabase.from('contractor_zones').delete().eq('contractor_id', invite_id);
      const zoneInserts = additionalZoneIds.map((zId: string) => ({
        contractor_id: invite_id,
        zone_id: zId
      }));
      await supabase.from('contractor_zones').insert(zoneInserts);
    }

    return NextResponse.json({ success: true, email: employee.email, linkedExistingAccount });

  } catch (err: any) {
    console.error('Onboard error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
