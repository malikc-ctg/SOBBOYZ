-- ============================================================
-- Security lockdown
--
-- Closes direct database access that bypassed the app:
--   * users could set their own role to admin
--   * leads, sales activity and applicant details were open to the public key
--   * profit and loss functions could be called by anyone
--   * cleaners could edit their own pay, hours and expense status
--
-- BEFORE RUNNING: sales tables become readable only by roles 'admin' and
-- 'sales'. List accounts with sales activity that would lose access:
--
--   SELECT DISTINCT p.id, p.email, p.full_name, p.role
--   FROM public.profiles p JOIN public.events e ON e.rep_id = p.id
--   WHERE p.role::text NOT IN ('admin', 'sales');
--
-- AFTER RUNNING, give each genuine rep access (check every email first,
-- because the events table was writable by anyone):
--
--   UPDATE public.profiles SET role = 'sales' WHERE email = 'rep@example.com';
-- ============================================================

-- Compared as text below, so this new value is safe to add in one transaction.
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'sales';

CREATE OR REPLACE FUNCTION public.is_sales_staff()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role::text IN ('admin', 'sales')
  );
$$;

-- True for requests made with a user's own key, false for the server and SQL editor.
CREATE OR REPLACE FUNCTION public.is_restricted_caller()
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT COALESCE(auth.role(), '') IN ('anon', 'authenticated') AND NOT public.is_admin();
$$;

-- ------------------------------------------------------------
-- 1. Profiles: users keep editing their name and phone, never their role
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_select" ON public.profiles;
CREATE POLICY "profiles_own_select" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;
CREATE POLICY "profiles_own_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Sales staff need each other's names for the leaderboard and team radar.
DROP POLICY IF EXISTS "profiles_sales_team_select" ON public.profiles;
CREATE POLICY "profiles_sales_team_select" ON public.profiles
  FOR SELECT USING (role::text IN ('admin', 'sales') AND public.is_sales_staff());

CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.is_restricted_caller() AND (
    NEW.id IS DISTINCT FROM OLD.id
    OR NEW.role IS DISTINCT FROM OLD.role
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.email IS DISTINCT FROM OLD.email
  ) THEN
    RAISE EXCEPTION 'Only an admin can change role, title or email'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile_columns ON public.profiles;
CREATE TRIGGER guard_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_columns();

-- ------------------------------------------------------------
-- 2. Employees: self-service cannot touch pay, tier or clearance
-- ------------------------------------------------------------
-- Hourly wage is also kept inside the notes JSON and used as a fallback.
CREATE OR REPLACE FUNCTION public.notes_hourly_wage(p_notes text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE
AS $$
BEGIN
  RETURN p_notes::jsonb ->> 'hourly_wage';
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_employee_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.is_restricted_caller() AND (
    NEW.id IS DISTINCT FROM OLD.id
    OR NEW.profile_id IS DISTINCT FROM OLD.profile_id
    OR NEW.email IS DISTINCT FROM OLD.email
    OR NEW.tier IS DISTINCT FROM OLD.tier
    OR NEW.score IS DISTINCT FROM OLD.score
    OR NEW.payout_rate IS DISTINCT FROM OLD.payout_rate
    OR NEW.hourly_wage IS DISTINCT FROM OLD.hourly_wage
    OR public.notes_hourly_wage(NEW.notes) IS DISTINCT FROM public.notes_hourly_wage(OLD.notes)
    OR NEW.background_check_cleared IS DISTINCT FROM OLD.background_check_cleared
    OR NEW.insurance_on_file IS DISTINCT FROM OLD.insurance_on_file
    OR NEW.insurance_details IS DISTINCT FROM OLD.insurance_details
    OR NEW.stripe_account_id IS DISTINCT FROM OLD.stripe_account_id
    OR NEW.stripe_onboarding_complete IS DISTINCT FROM OLD.stripe_onboarding_complete
    OR NEW.stripe_payouts_enabled IS DISTINCT FROM OLD.stripe_payouts_enabled
    -- Finishing onboarding is the one status change an employee makes.
    OR (NEW.status IS DISTINCT FROM OLD.status
        AND NOT (OLD.status = 'invited' AND NEW.status = 'active'))
  ) THEN
    RAISE EXCEPTION 'Only an admin can change pay, status or clearance fields'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_employee_columns ON public.employees;
CREATE TRIGGER guard_employee_columns
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.guard_employee_columns();

-- The app writes hours, expenses, offers and partner records through the
-- server, so these direct write paths only served to bypass its checks.
DROP POLICY IF EXISTS "Employees can insert their own timesheets" ON public.employee_timesheets;
DROP POLICY IF EXISTS "Employees can update their own open timesheets" ON public.employee_timesheets;

DROP POLICY IF EXISTS "contractors_insert_own_expenses" ON public.contractor_expenses;
DROP POLICY IF EXISTS "contractors_update_own_expenses" ON public.contractor_expenses;
DROP POLICY IF EXISTS "contractors_delete_own_expenses" ON public.contractor_expenses;

DROP POLICY IF EXISTS "offers_employee" ON public.job_offers;
CREATE POLICY "offers_employee" ON public.job_offers FOR SELECT USING (
  employee_id IN (SELECT id FROM public.employees WHERE profile_id = auth.uid())
);

DROP POLICY IF EXISTS "partners_own_update" ON public.partners;
DROP POLICY IF EXISTS "partner_bookings_own" ON public.partner_bookings;
CREATE POLICY "partner_bookings_own" ON public.partner_bookings FOR SELECT USING (
  partner_id IN (SELECT id FROM public.partners WHERE profile_id = auth.uid())
);

DROP POLICY IF EXISTS "dispute_messages_insert" ON public.dispute_messages;

-- Live staff GPS was readable by anyone with the public key.
DROP POLICY IF EXISTS "contractor_locations_public_read" ON public.contractor_locations;

-- ------------------------------------------------------------
-- 3. Leads and Sales OS: admins and sales staff only
--    The website and booking forms write leads through the server.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "leads_insert_all" ON public.leads;
DROP POLICY IF EXISTS "leads_select_all" ON public.leads;
DROP POLICY IF EXISTS "leads_update_admin" ON public.leads;
DROP POLICY IF EXISTS "leads_staff_select" ON public.leads;
DROP POLICY IF EXISTS "leads_staff_insert" ON public.leads;
DROP POLICY IF EXISTS "leads_staff_update" ON public.leads;
CREATE POLICY "leads_staff_select" ON public.leads FOR SELECT TO authenticated
  USING (public.is_sales_staff());
CREATE POLICY "leads_staff_insert" ON public.leads FOR INSERT TO authenticated
  WITH CHECK (public.is_sales_staff());
CREATE POLICY "leads_staff_update" ON public.leads FOR UPDATE TO authenticated
  USING (public.is_sales_staff()) WITH CHECK (public.is_sales_staff());
-- leads_delete_admin stays as is.

DROP POLICY IF EXISTS "events_insert_all" ON public.events;
DROP POLICY IF EXISTS "events_select_all" ON public.events;
DROP POLICY IF EXISTS "events_update_all" ON public.events;
DROP POLICY IF EXISTS "sessions_all_rw" ON public.day_sessions;
DROP POLICY IF EXISTS "break_sessions_all_rw" ON public.break_sessions;
DROP POLICY IF EXISTS "knock_events_all_rw" ON public.knock_events;
DROP POLICY IF EXISTS "street_claims_all_rw" ON public.street_claims;
DROP POLICY IF EXISTS "comm_opps_all_rw" ON public.commercial_opportunities;
DROP POLICY IF EXISTS "commercial_opportunities_all" ON public.commercial_opportunities;
DROP POLICY IF EXISTS "outreach_tasks_select_policy" ON public.outreach_tasks;
DROP POLICY IF EXISTS "outreach_tasks_insert_policy" ON public.outreach_tasks;
DROP POLICY IF EXISTS "outreach_tasks_update_policy" ON public.outreach_tasks;
DROP POLICY IF EXISTS "outreach_tasks_delete_policy" ON public.outreach_tasks;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'events', 'day_sessions', 'break_sessions', 'knock_events',
    'street_claims', 'commercial_opportunities', 'outreach_tasks'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "sales_staff_all" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "sales_staff_all" ON public.%I FOR ALL TO authenticated
         USING (public.is_sales_staff()) WITH CHECK (public.is_sales_staff())', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
  END LOOP;
END $$;
REVOKE ALL ON public.leads FROM anon;

-- Knock history stays append and edit only, as before: no direct deletes.
DROP POLICY IF EXISTS "sales_staff_all" ON public.events;
DROP POLICY IF EXISTS "events_staff_select" ON public.events;
DROP POLICY IF EXISTS "events_staff_insert" ON public.events;
DROP POLICY IF EXISTS "events_staff_update" ON public.events;
CREATE POLICY "events_staff_select" ON public.events FOR SELECT TO authenticated
  USING (public.is_sales_staff());
CREATE POLICY "events_staff_insert" ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.is_sales_staff());
CREATE POLICY "events_staff_update" ON public.events FOR UPDATE TO authenticated
  USING (public.is_sales_staff()) WITH CHECK (public.is_sales_staff());

-- ------------------------------------------------------------
-- 4. Public inserts and updates the server already performs
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_service_insert" ON public.audit_logs;
DROP POLICY IF EXISTS "booking_sessions_service_only" ON public.booking_sessions;
DROP POLICY IF EXISTS "booking_sessions_update" ON public.booking_sessions;
DROP POLICY IF EXISTS "Public can insert applications" ON public.contractor_applications;

-- ------------------------------------------------------------
-- 5. Views ran with owner rights and skipped the rules on their tables
-- ------------------------------------------------------------
ALTER VIEW public.employee_applications SET (security_invoker = true);
ALTER VIEW public.employee_zones SET (security_invoker = true);
ALTER VIEW public.team_property_coverage SET (security_invoker = true);
ALTER VIEW public.reps SET (security_invoker = true);
REVOKE ALL ON public.employee_applications, public.employee_zones,
  public.team_property_coverage, public.reps FROM anon;

-- ------------------------------------------------------------
-- 6. Financial figures: server only
-- ------------------------------------------------------------
REVOKE ALL ON public.zone_monthly_pnl FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_dynamic_pnl(date, date, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_weekly_pnl(date, date, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.refresh_zone_monthly_pnl() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_zone_monthly_pnl() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.calculate_dynamic_pnl(date, date, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_weekly_pnl(date, date, uuid) TO service_role;

-- ------------------------------------------------------------
-- 7. Storage: tender documents and rep day exports are for staff
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can insert documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can select documents" ON storage.objects;
DROP POLICY IF EXISTS "Sales staff manage sales files" ON storage.objects;
CREATE POLICY "Sales staff manage sales files" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id IN ('documents', 'exports') AND public.is_sales_staff())
  WITH CHECK (bucket_id IN ('documents', 'exports') AND public.is_sales_staff());
