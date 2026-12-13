-- Smart Reception: Row Level Security & Atomic Booking Functions
-- Migration 0002

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_platform_admin = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_member(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = p_business_id AND b.owner_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = p_business_id
      AND bm.user_id = auth.uid()
      AND bm.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_business_role(p_business_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = p_business_id AND b.owner_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = p_business_id
      AND bm.user_id = auth.uid()
      AND bm.is_active = TRUE
      AND bm.role = ANY(p_roles)
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_platform_admin());
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Businesses policies
CREATE POLICY businesses_public_read_active ON public.businesses
  FOR SELECT USING (status = 'ACTIVE' OR public.is_business_member(id) OR public.is_platform_admin());
CREATE POLICY businesses_owner_insert ON public.businesses
  FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY businesses_member_update ON public.businesses
  FOR UPDATE USING (public.has_business_role(id, ARRAY['OWNER', 'ADMIN']) OR public.is_platform_admin());
CREATE POLICY businesses_owner_delete ON public.businesses
  FOR DELETE USING (owner_id = auth.uid() OR public.is_platform_admin());

-- Subscriptions policies
CREATE POLICY subscriptions_select ON public.subscriptions
  FOR SELECT USING (public.is_business_member(business_id) OR public.is_platform_admin());
CREATE POLICY subscriptions_admin_manage ON public.subscriptions
  FOR ALL USING (public.is_platform_admin());

-- Business Members policies
CREATE POLICY members_select ON public.business_members
  FOR SELECT USING (public.is_business_member(business_id) OR public.is_platform_admin());
CREATE POLICY members_manage ON public.business_members
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN']) OR public.is_platform_admin());

-- Publicly readable business configuration tables (only for ACTIVE businesses or members)
CREATE POLICY hours_public_read ON public.business_hours
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE')
    OR public.is_business_member(business_id)
  );
CREATE POLICY hours_member_manage ON public.business_hours
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY settings_select ON public.business_settings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE')
    OR public.is_business_member(business_id)
    OR public.is_platform_admin()
  );
CREATE POLICY settings_manage ON public.business_settings
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY services_select ON public.services
  FOR SELECT USING (
    (is_active = TRUE AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE'))
    OR public.is_business_member(business_id)
  );
CREATE POLICY services_manage ON public.services
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY staff_select ON public.staff
  FOR SELECT USING (
    (is_active = TRUE AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE'))
    OR public.is_business_member(business_id)
  );
CREATE POLICY staff_manage ON public.staff
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY resources_select ON public.resources
  FOR SELECT USING (
    (is_active = TRUE AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE'))
    OR public.is_business_member(business_id)
  );
CREATE POLICY resources_manage ON public.resources
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY resource_services_select ON public.resource_services
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE')
    OR public.is_business_member(business_id)
  );
CREATE POLICY resource_services_manage ON public.resource_services
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY availability_rules_select ON public.availability_rules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE')
    OR public.is_business_member(business_id)
  );
CREATE POLICY availability_rules_manage ON public.availability_rules
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY availability_exceptions_select ON public.availability_exceptions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE')
    OR public.is_business_member(business_id)
  );
CREATE POLICY availability_exceptions_manage ON public.availability_exceptions
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

CREATE POLICY faqs_select ON public.business_faqs
  FOR SELECT USING (
    (is_active = TRUE AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.status = 'ACTIVE'))
    OR public.is_business_member(business_id)
  );
CREATE POLICY faqs_manage ON public.business_faqs
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER']));

-- Strictly Tenant-Isolated Private Operational Tables (NEVER publicly readable)
CREATE POLICY customers_member_all ON public.customers
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY bookings_member_select ON public.bookings
  FOR SELECT USING (public.is_business_member(business_id) OR public.is_platform_admin());
CREATE POLICY bookings_member_manage ON public.bookings
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN', 'MANAGER', 'RECEPTIONIST', 'STAFF']));

CREATE POLICY booking_items_member_all ON public.booking_items
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY booking_holds_member_all ON public.booking_holds
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY conversations_member_all ON public.conversations
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY messages_member_all ON public.messages
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY notifications_member_all ON public.notifications
  FOR ALL USING (public.is_business_member(business_id) OR public.is_platform_admin());

CREATE POLICY external_sources_member_all ON public.external_sources
  FOR ALL USING (public.has_business_role(business_id, ARRAY['OWNER', 'ADMIN']) OR public.is_platform_admin());

CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT USING ((business_id IS NOT NULL AND public.is_business_member(business_id)) OR public.is_platform_admin());

CREATE POLICY support_requests_select ON public.support_requests
  FOR SELECT USING (user_id = auth.uid() OR public.is_platform_admin());
CREATE POLICY support_requests_insert ON public.support_requests
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY support_requests_admin_update ON public.support_requests
  FOR UPDATE USING (public.is_platform_admin());

-- =====================================================================
-- ATOMIC BOOKING ENGINE FUNCTIONS (Concurrency-Safe Transactions)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.expire_stale_booking_holds(p_business_id UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  UPDATE public.booking_holds
  SET released_at = NOW()
  WHERE released_at IS NULL
    AND booking_id IS NULL
    AND expires_at <= NOW()
    AND (p_business_id IS NULL OR business_id = p_business_id);

  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.bookings
  SET status = 'EXPIRED'
  WHERE status = 'HOLD'
    AND created_at <= NOW() - INTERVAL '30 minutes'
    AND (p_business_id IS NULL OR business_id = p_business_id);

  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_booking_hold_atomic(
  p_business_id UUID,
  p_resource_id UUID,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_party_size INTEGER DEFAULT 1,
  p_customer_phone TEXT DEFAULT NULL,
  p_ttl_minutes INTEGER DEFAULT 10
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lock_key BIGINT;
  v_settings RECORD;
  v_resource RECORD;
  v_booking_count INTEGER := 0;
  v_hold_count INTEGER := 0;
  v_allowed_units INTEGER := 1;
  v_hold RECORD;
BEGIN
  IF p_end_at <= p_start_at THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'INVALID_TIME_RANGE', 'message', 'End time must be after start time.');
  END IF;

  IF p_party_size < 1 THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'INVALID_PARTY_SIZE', 'message', 'Party size must be at least 1.');
  END IF;

  v_lock_key := hashtext(p_business_id::TEXT || ':' || COALESCE(p_resource_id::TEXT, 'global'));
  PERFORM pg_advisory_xact_lock(v_lock_key);

  PERFORM public.expire_stale_booking_holds(p_business_id);

  SELECT * INTO v_settings FROM public.business_settings WHERE business_id = p_business_id;
  IF FOUND AND v_settings.emergency_closed THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'error', 'BUSINESS_EMERGENCY_CLOSED',
      'message', COALESCE(v_settings.emergency_closure_reason, 'Business is temporarily closed for bookings.')
    );
  END IF;

  IF p_resource_id IS NOT NULL THEN
    SELECT * INTO v_resource
    FROM public.resources
    WHERE id = p_resource_id AND business_id = p_business_id AND is_active = TRUE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'RESOURCE_NOT_FOUND', 'message', 'Requested resource is unavailable.');
    END IF;

    IF v_resource.resource_type = 'TABLE' AND p_party_size > v_resource.capacity THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'CAPACITY_EXCEEDED', 'message', 'Party size exceeds table capacity.');
    END IF;

    v_allowed_units := GREATEST(v_resource.quantity, 1);

    SELECT COUNT(*) INTO v_booking_count
    FROM public.bookings
    WHERE business_id = p_business_id
      AND resource_id = p_resource_id
      AND status IN ('CONFIRMED', 'PENDING', 'HOLD')
      AND start_at < p_end_at
      AND end_at > p_start_at;

    SELECT COUNT(*) INTO v_hold_count
    FROM public.booking_holds
    WHERE business_id = p_business_id
      AND resource_id = p_resource_id
      AND released_at IS NULL
      AND booking_id IS NULL
      AND expires_at > NOW()
      AND start_at < p_end_at
      AND end_at > p_start_at;

    IF (v_booking_count + v_hold_count) >= v_allowed_units THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'SLOT_UNAVAILABLE', 'message', 'This resource is already booked or held for the requested time.');
    END IF;
  END IF;

  INSERT INTO public.booking_holds (
    business_id, resource_id, customer_phone, start_at, end_at, party_size, expires_at
  )
  VALUES (
    p_business_id,
    p_resource_id,
    p_customer_phone,
    p_start_at,
    p_end_at,
    p_party_size,
    NOW() + make_interval(mins => GREATEST(COALESCE(p_ttl_minutes, v_settings.hold_ttl_minutes, 10), 2))
  )
  RETURNING * INTO v_hold;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'hold_id', v_hold.id,
    'hold_token', v_hold.hold_token,
    'expires_at', v_hold.expires_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_or_confirm_booking_atomic(
  p_business_id UUID,
  p_resource_id UUID,
  p_staff_id UUID,
  p_source TEXT,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_check_in_date DATE DEFAULT NULL,
  p_check_out_date DATE DEFAULT NULL,
  p_party_size INTEGER DEFAULT 1,
  p_customer_name TEXT DEFAULT '',
  p_customer_phone TEXT DEFAULT '',
  p_customer_email TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_special_requests TEXT DEFAULT NULL,
  p_hold_token UUID DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb,
  p_created_by UUID DEFAULT NULL,
  p_force_status TEXT DEFAULT NULL,
  p_verification_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lock_key BIGINT;
  v_settings RECORD;
  v_resource RECORD;
  v_hold RECORD;
  v_customer_id UUID;
  v_booking_count INTEGER := 0;
  v_hold_count INTEGER := 0;
  v_allowed_units INTEGER := 1;
  v_effective_mode TEXT := 'AUTO_CONFIRM';
  v_final_status TEXT := 'CONFIRMED';
  v_approval_required BOOLEAN := FALSE;
  v_total_amount NUMERIC(10, 2) := 0;
  v_item JSONB;
  v_service RECORD;
  v_booking_ref TEXT;
  v_booking RECORD;
  v_currency TEXT := 'INR';
BEGIN
  IF p_end_at <= p_start_at THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'INVALID_TIME_RANGE', 'message', 'End time must be after start time.');
  END IF;

  IF COALESCE(TRIM(p_customer_name), '') = '' OR COALESCE(TRIM(p_customer_phone), '') = '' THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'MISSING_CUSTOMER_DETAILS', 'message', 'Customer name and phone are required.');
  END IF;

  v_lock_key := hashtext(p_business_id::TEXT || ':' || COALESCE(p_resource_id::TEXT, 'global'));
  PERFORM pg_advisory_xact_lock(v_lock_key);

  PERFORM public.expire_stale_booking_holds(p_business_id);

  SELECT * INTO v_settings FROM public.business_settings WHERE business_id = p_business_id;
  IF FOUND THEN
    v_currency := v_settings.currency;
    IF v_settings.emergency_closed THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'error', 'BUSINESS_EMERGENCY_CLOSED',
        'message', COALESCE(v_settings.emergency_closure_reason, 'Business is temporarily closed for bookings.')
      );
    END IF;
    v_effective_mode := v_settings.default_booking_mode;
  END IF;

  IF p_hold_token IS NOT NULL THEN
    SELECT * INTO v_hold
    FROM public.booking_holds
    WHERE hold_token = p_hold_token
      AND business_id = p_business_id
      AND released_at IS NULL
      AND booking_id IS NULL
      AND expires_at > NOW();

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'HOLD_EXPIRED_OR_INVALID', 'message', 'Temporary slot hold has expired. Please re-check availability.');
    END IF;
  END IF;

  IF p_resource_id IS NOT NULL THEN
    SELECT * INTO v_resource
    FROM public.resources
    WHERE id = p_resource_id AND business_id = p_business_id AND is_active = TRUE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'RESOURCE_NOT_FOUND', 'message', 'Selected resource is not active or does not exist.');
    END IF;

    IF v_resource.resource_type = 'TABLE' AND p_party_size > v_resource.capacity THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'CAPACITY_EXCEEDED', 'message', 'Party size exceeds table capacity.');
    END IF;

    v_allowed_units := GREATEST(v_resource.quantity, 1);

    SELECT COUNT(*) INTO v_booking_count
    FROM public.bookings
    WHERE business_id = p_business_id
      AND resource_id = p_resource_id
      AND status IN ('CONFIRMED', 'PENDING', 'HOLD')
      AND start_at < p_end_at
      AND end_at > p_start_at;

    SELECT COUNT(*) INTO v_hold_count
    FROM public.booking_holds
    WHERE business_id = p_business_id
      AND resource_id = p_resource_id
      AND (p_hold_token IS NULL OR hold_token <> p_hold_token)
      AND released_at IS NULL
      AND booking_id IS NULL
      AND expires_at > NOW()
      AND start_at < p_end_at
      AND end_at > p_start_at;

    IF (v_booking_count + v_hold_count) >= v_allowed_units THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'SLOT_CONFLICT', 'message', 'Selected slot or date range conflicts with an existing booking.');
    END IF;

    IF v_effective_mode = 'HYBRID' AND v_resource.booking_mode_override IS NOT NULL THEN
      v_effective_mode := v_resource.booking_mode_override;
    END IF;
  END IF;

  -- Calculate authoritative price & check service mode override
  IF jsonb_array_length(p_items) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      SELECT * INTO v_service
      FROM public.services
      WHERE id = (v_item->>'service_id')::UUID
        AND business_id = p_business_id
        AND is_active = TRUE;

      IF FOUND THEN
        v_total_amount := v_total_amount + (v_service.price_amount * GREATEST(COALESCE((v_item->>'quantity')::INTEGER, 1), 1));
        IF v_effective_mode = 'HYBRID' AND v_service.booking_mode_override IS NOT NULL THEN
          v_effective_mode := v_service.booking_mode_override;
        END IF;
      END IF;
    END LOOP;
  ELSIF p_resource_id IS NOT NULL AND v_resource.base_price_override IS NOT NULL THEN
    v_total_amount := v_resource.base_price_override;
  END IF;

  IF p_force_status IN ('CONFIRMED', 'PENDING') THEN
    v_final_status := p_force_status;
    v_approval_required := (p_force_status = 'PENDING');
  ELSIF v_effective_mode = 'OWNER_APPROVAL' THEN
    v_final_status := 'PENDING';
    v_approval_required := TRUE;
  ELSE
    v_final_status := 'CONFIRMED';
    v_approval_required := FALSE;
  END IF;

  -- Upsert customer
  INSERT INTO public.customers (business_id, full_name, phone, email)
  VALUES (p_business_id, TRIM(p_customer_name), TRIM(p_customer_phone), NULLIF(TRIM(COALESCE(p_customer_email, '')), ''))
  ON CONFLICT (business_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email)
  RETURNING id INTO v_customer_id;

  -- Unique booking ref
  v_booking_ref := 'SR-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 6));

  INSERT INTO public.bookings (
    business_id, booking_ref, customer_id, resource_id, staff_id, source, status,
    approval_required, start_at, end_at, check_in_date, check_out_date, party_size,
    total_amount, currency, customer_name, customer_phone, customer_email,
    notes, special_requests, verification_code_hash,
    confirmed_at, created_by
  )
  VALUES (
    p_business_id, v_booking_ref, v_customer_id, p_resource_id,
    COALESCE(p_staff_id, v_resource.staff_id), p_source, v_final_status,
    v_approval_required, p_start_at, p_end_at, p_check_in_date, p_check_out_date,
    GREATEST(p_party_size, 1), v_total_amount, v_currency,
    TRIM(p_customer_name), TRIM(p_customer_phone),
    NULLIF(TRIM(COALESCE(p_customer_email, '')), ''),
    p_notes, p_special_requests, p_verification_hash,
    CASE WHEN v_final_status = 'CONFIRMED' THEN NOW() ELSE NULL END,
    p_created_by
  )
  RETURNING * INTO v_booking;

  -- Insert booking items
  IF jsonb_array_length(p_items) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      SELECT * INTO v_service
      FROM public.services
      WHERE id = (v_item->>'service_id')::UUID AND business_id = p_business_id;

      IF FOUND THEN
        INSERT INTO public.booking_items (
          business_id, booking_id, service_id, service_name, duration_minutes, unit_price, quantity
        )
        VALUES (
          p_business_id, v_booking.id, v_service.id, v_service.name,
          v_service.duration_minutes, v_service.price_amount,
          GREATEST(COALESCE((v_item->>'quantity')::INTEGER, 1), 1)
        );
      END IF;
    END LOOP;
  END IF;

  -- Consume hold if used
  IF p_hold_token IS NOT NULL THEN
    UPDATE public.booking_holds
    SET booking_id = v_booking.id,
        released_at = NOW()
    WHERE hold_token = p_hold_token;
  END IF;

  INSERT INTO public.audit_logs (
    business_id, actor_id, actor_type, action, entity_type, entity_id, details
  )
  VALUES (
    p_business_id,
    p_created_by,
    CASE WHEN p_source = 'AI' THEN 'AI' WHEN p_created_by IS NOT NULL THEN 'USER' ELSE 'CUSTOMER' END,
    'BOOKING_CREATED',
    'booking',
    v_booking.id,
    jsonb_build_object('booking_ref', v_booking.booking_ref, 'source', p_source, 'status', v_final_status)
  );

  RETURN jsonb_build_object(
    'ok', TRUE,
    'booking', row_to_json(v_booking)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reschedule_booking_atomic(
  p_business_id UUID,
  p_booking_id UUID,
  p_new_start_at TIMESTAMPTZ,
  p_new_end_at TIMESTAMPTZ,
  p_new_resource_id UUID DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_actor_type TEXT DEFAULT 'USER'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_target_resource UUID;
  v_resource RECORD;
  v_lock_key BIGINT;
  v_booking_count INTEGER := 0;
  v_hold_count INTEGER := 0;
  v_allowed_units INTEGER := 1;
  v_updated RECORD;
BEGIN
  IF p_new_end_at <= p_new_start_at THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'INVALID_TIME_RANGE', 'message', 'New end time must be after start time.');
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id AND business_id = p_business_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'BOOKING_NOT_FOUND', 'message', 'Booking not found.');
  END IF;

  IF v_booking.status IN ('CANCELLED', 'REJECTED', 'EXPIRED', 'COMPLETED') THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'BOOKING_IMMUTABLE', 'message', 'This booking can no longer be rescheduled.');
  END IF;

  v_target_resource := COALESCE(p_new_resource_id, v_booking.resource_id);
  v_lock_key := hashtext(p_business_id::TEXT || ':' || COALESCE(v_target_resource::TEXT, 'global'));
  PERFORM pg_advisory_xact_lock(v_lock_key);

  PERFORM public.expire_stale_booking_holds(p_business_id);

  IF v_target_resource IS NOT NULL THEN
    SELECT * INTO v_resource FROM public.resources WHERE id = v_target_resource AND business_id = p_business_id AND is_active = TRUE;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'RESOURCE_NOT_FOUND', 'message', 'Target resource unavailable.');
    END IF;
    v_allowed_units := GREATEST(v_resource.quantity, 1);

    SELECT COUNT(*) INTO v_booking_count
    FROM public.bookings
    WHERE business_id = p_business_id
      AND id <> p_booking_id
      AND resource_id = v_target_resource
      AND status IN ('CONFIRMED', 'PENDING', 'HOLD')
      AND start_at < p_new_end_at
      AND end_at > p_new_start_at;

    SELECT COUNT(*) INTO v_hold_count
    FROM public.booking_holds
    WHERE business_id = p_business_id
      AND resource_id = v_target_resource
      AND released_at IS NULL
      AND booking_id IS NULL
      AND expires_at > NOW()
      AND start_at < p_new_end_at
      AND end_at > p_new_start_at;

    IF (v_booking_count + v_hold_count) >= v_allowed_units THEN
      RETURN jsonb_build_object('ok', FALSE, 'error', 'SLOT_CONFLICT', 'message', 'Requested new time conflicts with another booking.');
    END IF;
  END IF;

  UPDATE public.bookings
  SET start_at = p_new_start_at,
      end_at = p_new_end_at,
      resource_id = v_target_resource
  WHERE id = p_booking_id
  RETURNING * INTO v_updated;

  INSERT INTO public.audit_logs (
    business_id, actor_id, actor_type, action, entity_type, entity_id, details
  )
  VALUES (
    p_business_id, p_actor_id, p_actor_type, 'BOOKING_RESCHEDULED', 'booking', p_booking_id,
    jsonb_build_object('old_start', v_booking.start_at, 'new_start', p_new_start_at, 'new_end', p_new_end_at)
  );

  RETURN jsonb_build_object('ok', TRUE, 'booking', row_to_json(v_updated));
END;
$$;
