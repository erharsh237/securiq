-- 013_payment_idempotency.sql
-- Durable payment, order, and refund idempotency constraints

CREATE UNIQUE INDEX IF NOT EXISTS uq_billing_invoices_razorpay_payment_id
  ON public.billing_invoices(razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.billing_idempotency_keys (
  idempotency_key text NOT NULL,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  action text NOT NULL,
  response_body jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, action, idempotency_key)
);

ALTER TABLE public.billing_idempotency_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS billing_idempotency_admin_select ON public.billing_idempotency_keys;
CREATE POLICY billing_idempotency_admin_select ON public.billing_idempotency_keys
  FOR SELECT USING (public.is_org_admin(org_id));
