-- Apply only after a tested backup, in staging first. No table/data is dropped.
BEGIN;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin');
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Remove legacy recursive/permissive policies, preserve all rows.
DO $$ DECLARE p record; BEGIN
 FOR p IN SELECT schemaname,tablename,policyname FROM pg_policies WHERE schemaname='public' AND tablename IN ('users','articles','videos','feelings','learning_paths','newsletter_subscribers','bible_books','bible_verses') LOOP
 EXECUTE format('DROP POLICY %I ON %I.%I',p.policyname,p.schemaname,p.tablename);
 END LOOP;
END $$;
CREATE POLICY profile_read ON public.users FOR SELECT USING (id=auth.uid() OR public.is_admin());
CREATE POLICY profile_insert ON public.users FOR INSERT WITH CHECK (id=auth.uid() AND role='user');
CREATE POLICY profile_update ON public.users FOR UPDATE USING (id=auth.uid()) WITH CHECK (id=auth.uid());
CREATE OR REPLACE FUNCTION public.guard_profile_role() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF NEW.role IS DISTINCT FROM OLD.role AND current_user NOT IN ('postgres','supabase_admin','service_role') THEN RAISE EXCEPTION 'Role changes require the admin_set_role function'; END IF;
 RETURN NEW; END $$;
DROP TRIGGER IF EXISTS guard_profile_role ON public.users;
CREATE TRIGGER guard_profile_role BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();
CREATE OR REPLACE FUNCTION public.admin_set_role(target_id uuid,new_role text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NOT public.is_admin() OR target_id=auth.uid() OR new_role NOT IN ('admin','user') THEN RAISE EXCEPTION 'Not authorized'; END IF;
 UPDATE public.users SET role=new_role WHERE id=target_id;
END $$;
REVOKE ALL ON FUNCTION public.admin_set_role(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid,text) TO authenticated;
-- Auth trigger preserves email-confirmation flows, no browser-generated admin profiles.
CREATE OR REPLACE FUNCTION public.create_auth_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 INSERT INTO public.users(id,name,email,role) VALUES(NEW.id,coalesce(NEW.raw_user_meta_data->>'name',split_part(NEW.email,'@',1)),NEW.email,'user') ON CONFLICT(id) DO NOTHING; RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS victoria_auth_profile ON auth.users;
CREATE TRIGGER victoria_auth_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_auth_profile();

ALTER TABLE public.articles DROP CONSTRAINT IF EXISTS articles_status_check;
ALTER TABLE public.articles ADD CONSTRAINT articles_status_check CHECK(status IN ('draft','published','archived'));
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS author_name text NOT NULL DEFAULT 'Victoria in Cristo';
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS cover_alt text NOT NULL DEFAULT '';
CREATE POLICY article_read ON public.articles FOR SELECT USING ((status='published' AND published_at<=now()) OR public.is_admin());
CREATE POLICY article_admin ON public.articles FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE INDEX IF NOT EXISTS articles_search ON public.articles USING gin(to_tsvector('italian',title||' '||seo_description||' '||content));
CREATE INDEX IF NOT EXISTS articles_public_date ON public.articles(published_at DESC) WHERE status='published';
CREATE TABLE IF NOT EXISTS public.article_versions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,snapshot jsonb NOT NULL,created_by uuid,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS article_versions_history ON public.article_versions(article_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.snapshot_article() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 INSERT INTO public.article_versions(article_id,snapshot,created_by) VALUES(OLD.id,to_jsonb(OLD),auth.uid());
 IF NEW.slug IS DISTINCT FROM OLD.slug THEN INSERT INTO public.redirects(from_path,to_path) VALUES('/articoli/'||OLD.slug,'/articoli/'||NEW.slug) ON CONFLICT(from_path) DO UPDATE SET to_path=EXCLUDED.to_path; END IF; RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS snapshot_article ON public.articles;
CREATE TRIGGER snapshot_article BEFORE UPDATE ON public.articles FOR EACH ROW WHEN(OLD.* IS DISTINCT FROM NEW.*) EXECUTE FUNCTION public.snapshot_article();

ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'recommended' CHECK(source IN ('original','recommended'));
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published' CHECK(status IN ('draft','published','archived'));
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS preacher text NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS reflection text NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS related_article_ids uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS playlist text NOT NULL DEFAULT '';
CREATE POLICY video_read ON public.videos FOR SELECT USING(status='published' OR public.is_admin());
CREATE POLICY video_admin ON public.videos FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE TABLE IF NOT EXISTS public.categories(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL UNIQUE,slug text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS public.tags(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL UNIQUE,slug text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS public.article_categories(article_id uuid REFERENCES public.articles(id) ON DELETE CASCADE,category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,PRIMARY KEY(article_id,category_id));
CREATE TABLE IF NOT EXISTS public.article_tags(article_id uuid REFERENCES public.articles(id) ON DELETE CASCADE,tag_id uuid REFERENCES public.tags(id) ON DELETE RESTRICT,PRIMARY KEY(article_id,tag_id));
CREATE TABLE IF NOT EXISTS public.editorial_entries(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL CHECK(kind IN ('question','testimony','path','reading-plan')),title text NOT NULL CHECK(length(trim(title))>0),slug text NOT NULL CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),summary text NOT NULL DEFAULT '',content text NOT NULL DEFAULT '',"references" text[] NOT NULL DEFAULT '{}',article_ids uuid[] NOT NULL DEFAULT '{}',video_ids uuid[] NOT NULL DEFAULT '{}',cover_image text NOT NULL DEFAULT '',status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(kind,slug));
CREATE INDEX IF NOT EXISTS editorial_kind_status ON public.editorial_entries(kind,status);
CREATE TABLE IF NOT EXISTS public.site_settings(key text PRIMARY KEY,value jsonb NOT NULL DEFAULT '{}',updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.redirects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_path text NOT NULL UNIQUE CHECK(from_path LIKE '/%' AND from_path NOT LIKE '//%'),to_path text NOT NULL CHECK(to_path LIKE '/%' AND to_path NOT LIKE '//%'),CHECK(from_path<>to_path));
CREATE TABLE IF NOT EXISTS public.audit_logs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),actor_id uuid,action text NOT NULL,entity text NOT NULL,entity_id text,created_at timestamptz NOT NULL DEFAULT now());
CREATE OR REPLACE FUNCTION public.audit_content_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 INSERT INTO public.audit_logs(actor_id,action,entity,entity_id) VALUES(auth.uid(),TG_OP,TG_TABLE_NAME,coalesce(to_jsonb(NEW)->>'id',to_jsonb(OLD)->>'id',to_jsonb(NEW)->>'key')); RETURN coalesce(NEW,OLD);
END $$;
-- Typed editorial views share a single publication/revision contract.
CREATE OR REPLACE VIEW public.questions WITH (security_invoker=true) AS SELECT * FROM public.editorial_entries WHERE kind='question';
CREATE OR REPLACE VIEW public.testimonials WITH (security_invoker=true) AS SELECT * FROM public.editorial_entries WHERE kind='testimony';
CREATE OR REPLACE VIEW public.reading_plans WITH (security_invoker=true) AS SELECT * FROM public.editorial_entries WHERE kind='reading-plan';
CREATE OR REPLACE VIEW public.homepage_sections WITH (security_invoker=true) AS SELECT value->'sections' AS sections FROM public.site_settings WHERE key='homepage';
CREATE OR REPLACE VIEW public.authors WITH (security_invoker=true) AS SELECT DISTINCT author_name AS name FROM public.articles WHERE status='published' AND published_at<=now();
CREATE OR REPLACE VIEW public.video_channels WITH (security_invoker=true) AS SELECT DISTINCT channel AS name,source FROM public.videos WHERE channel<>'';
CREATE OR REPLACE VIEW public.video_playlists WITH (security_invoker=true) AS SELECT playlist AS name,array_agg(id) AS video_ids FROM public.videos WHERE playlist<>'' GROUP BY playlist;
CREATE TABLE IF NOT EXISTS public.bible_references(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),article_id uuid REFERENCES public.articles(id) ON DELETE CASCADE,entry_id uuid REFERENCES public.editorial_entries(id) ON DELETE CASCADE,book_slug text NOT NULL,chapter int NOT NULL CHECK(chapter>0),verse_start int CHECK(verse_start>0),verse_end int CHECK(verse_end>=verse_start),CHECK(num_nonnulls(article_id,entry_id)=1));
CREATE INDEX IF NOT EXISTS bible_references_lookup ON public.bible_references(book_slug,chapter);
CREATE POLICY editorial_public ON public.editorial_entries FOR SELECT USING(status='published' OR public.is_admin());
-- Policies for new tables (RLS enabled below).
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['categories','tags','site_settings','redirects'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY public_read ON public.%I FOR SELECT USING (true)',t);
 EXECUTE format('CREATE POLICY admin_write ON public.%I FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin())',t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['article_versions','audit_logs'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY admin_read ON public.%I FOR SELECT TO authenticated USING(public.is_admin())',t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['editorial_entries','article_categories','article_tags','bible_references'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY admin_write ON public.%I FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin())',t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['articles','videos','editorial_entries','site_settings','users','categories','tags','redirects'] LOOP
 EXECUTE format('CREATE TRIGGER editorial_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_content_change()',t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['feelings','learning_paths','bible_books','bible_verses'] LOOP
 EXECUTE format('CREATE POLICY public_read ON public.%I FOR SELECT USING(true)',t);
 EXECUTE format('CREATE POLICY admin_write ON public.%I FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin())',t);
 END LOOP;
END $$;
-- Association reads must never reveal unpublished content IDs.
CREATE POLICY article_categories_read ON public.article_categories FOR SELECT USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.status='published' AND a.published_at<=now()));
CREATE POLICY article_tags_read ON public.article_tags FOR SELECT USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.status='published' AND a.published_at<=now()));
CREATE POLICY bible_references_read ON public.bible_references FOR SELECT USING(EXISTS(SELECT 1 FROM public.articles a WHERE a.id=article_id AND a.status='published' AND a.published_at<=now()) OR EXISTS(SELECT 1 FROM public.editorial_entries e WHERE e.id=entry_id AND e.status='published'));
CREATE POLICY newsletter_admin ON public.newsletter_subscribers FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
-- Newsletter inserts only through the rate-limited server using service role.
REVOKE INSERT ON public.newsletter_subscribers FROM anon,authenticated;
GRANT SELECT,DELETE ON public.newsletter_subscribers TO authenticated;
ALTER TABLE public.newsletter_subscribers ADD CONSTRAINT subscriber_email_format CHECK(email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') NOT VALID;
ALTER TABLE public.newsletter_subscribers ADD CONSTRAINT subscriber_consent CHECK(consent) NOT VALID;
-- NOT VALID preserves legacy data while validating all new writes.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('images','images',true,8388608,ARRAY['image/jpeg','image/png','image/webp']) ON CONFLICT(id) DO UPDATE SET file_size_limit=8388608,allowed_mime_types=EXCLUDED.allowed_mime_types;
CREATE POLICY images_public_read ON storage.objects FOR SELECT USING(bucket_id='images');
CREATE POLICY images_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='images' AND public.is_admin());
CREATE POLICY images_admin_update ON storage.objects FOR UPDATE TO authenticated USING(bucket_id='images' AND public.is_admin()) WITH CHECK(bucket_id='images' AND public.is_admin());
CREATE POLICY images_admin_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='images' AND public.is_admin());
CREATE OR REPLACE VIEW public.media_assets WITH (security_invoker=true) AS SELECT id,name,metadata,created_at FROM storage.objects WHERE bucket_id='images';
-- URL compatibility. No redirects for live routes.
INSERT INTO public.redirects(from_path,to_path) VALUES('/blog','/articoli'),('/faq','/domande'),('/inizia-da-qui','/scopri-gesu') ON CONFLICT(from_path) DO NOTHING;
COMMIT;
