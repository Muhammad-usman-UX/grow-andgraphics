REVOKE ALL ON TABLE public.service_prices FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.service_prices TO authenticated;
GRANT ALL ON TABLE public.service_prices TO service_role;

DROP POLICY IF EXISTS "Public draft prices" ON public.service_prices;
CREATE POLICY "Admins read draft service prices"
ON public.service_prices
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));