ALTER TABLE public.orders
  ADD COLUMN brief jsonb,
  ADD COLUMN reference_file_path text,
  ADD COLUMN draft_file_path text,
  ADD COLUMN draft_file_name text,
  ADD COLUMN draft_prompt text,
  ADD COLUMN admin_note text,
  ADD COLUMN client_change_request text,
  ADD COLUMN revision_count integer NOT NULL DEFAULT 0;

CREATE TABLE public.order_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  file_path text NOT NULL,
  file_name text NOT NULL,
  prompt text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_drafts TO authenticated;
GRANT ALL ON public.order_drafts TO service_role;

ALTER TABLE public.order_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage order drafts"
  ON public.order_drafts
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));