-- Add a dedicated editorial kind. Existing stories and homepage settings stay intact.
BEGIN;
ALTER TABLE public.editorial_entries DROP CONSTRAINT IF EXISTS editorial_entries_kind_check;
ALTER TABLE public.editorial_entries ADD CONSTRAINT editorial_entries_kind_check
  CHECK(kind IN ('question','testimony','path','reading-plan','action'));
CREATE OR REPLACE VIEW public.faith_actions WITH (security_invoker=true) AS
  SELECT * FROM public.editorial_entries WHERE kind='action';
INSERT INTO public.redirects(from_path,to_path) VALUES
('/testimonianze','/fede-in-azione'),
('/testimonianze/la-mia-storia','/la-mia-storia')
ON CONFLICT(from_path) DO NOTHING;
COMMIT;
