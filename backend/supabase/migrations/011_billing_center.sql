-- 011_billing_center.sql
-- Complete Plan & Billing Center schema: billing profiles, masked payment methods, invoices, and org subscription metadata

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS billing_interval text NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS auto_renew boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS next_billing_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;

CREATE TABLE IF NOT EXISTS public.billing_profiles (
  org_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  billing_name text NOT NULL DEFAULT '',
  company_name text NOT NULL DEFAULT '',
  billing_email text NOT NULL DEFAULT '',
  address_line1 text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  postal_code text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'India',
  gstin text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.billing_payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'razorpay',
  provider_method_id text,
  method_type text NOT NULL DEFAULT 'card',
  brand text NOT NULL DEFAULT 'Card',
  last4 text NOT NULL,
  exp_month integer,
  exp_year integer,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_payment_methods_org
  ON public.billing_payment_methods(org_id);

CREATE TABLE IF NOT EXISTS public.billing_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_tier text NOT NULL,
  billing_interval text NOT NULL DEFAULT 'monthly',
  currency text NOT NULL DEFAULT 'INR',
  amount_major numeric(12,2) NOT NULL,
  tax_major numeric(12,2) NOT NULL DEFAULT 0,
  total_major numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'paid',
  razorpay_order_id text,
  razorpay_payment_id text,
  failure_reason text,
  refund_amount_major numeric(12,2),
  issued_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_invoices_org_issued
  ON public.billing_invoices(org_id, issued_at DESC);

ALTER TABLE public.billing_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS billing_profiles_select ON public.billing_profiles;
CREATE POLICY billing_profiles_select ON public.billing_profiles
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS billing_profiles_admin_write ON public.billing_profiles;
CREATE POLICY billing_profiles_admin_write ON public.billing_profiles
  FOR ALL USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS billing_payment_methods_select ON public.billing_payment_methods;
CREATE POLICY billing_payment_methods_select ON public.billing_payment_methods
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS billing_payment_methods_admin_write ON public.billing_payment_methods;
CREATE POLICY billing_payment_methods_admin_write ON public.billing_payment_methods
  FOR ALL USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS billing_invoices_select ON public.billing_invoices;
CREATE POLICY billing_invoices_select ON public.billing_invoices
  FOR SELECT USING (public.is_org_member(org_id));
