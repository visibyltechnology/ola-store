-- Bank-transfer checkout and payment receipt storage for Olas & Bs.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_name TEXT,
  ADD COLUMN IF NOT EXISTS delivery_phone TEXT,
  ADD COLUMN IF NOT EXISTS delivery_address TEXT;

-- Private receipt bucket: customers upload only into their own user-id folder.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-receipts', 'payment-receipts', false, 10485760,
  ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Customers upload own payment receipts" ON storage.objects;
CREATE POLICY "Customers upload own payment receipts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'payment-receipts'
  AND split_part(name, '/', 1) = auth.uid()::text
);

DROP POLICY IF EXISTS "Customers view own payment receipts" ON storage.objects;
CREATE POLICY "Customers view own payment receipts"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'payment-receipts'
  AND (
    split_part(name, '/', 1) = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin')
  )
);

DROP POLICY IF EXISTS "Admins update payment receipts" ON storage.objects;
CREATE POLICY "Admins update payment receipts"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'payment-receipts' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'payment-receipts' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update payment records" ON public.payments;
CREATE POLICY "Admins update payment records"
ON public.payments FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
