BEGIN;
ALTER TABLE public.articles ADD CONSTRAINT article_title_valid CHECK(length(trim(title)) BETWEEN 1 AND 250) NOT VALID;
ALTER TABLE public.articles ADD CONSTRAINT article_slug_valid CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug)<=250) NOT VALID;
ALTER TABLE public.articles ADD CONSTRAINT article_content_size CHECK(octet_length(content)<=2097152) NOT VALID;
ALTER TABLE public.videos ADD CONSTRAINT video_identifier_valid CHECK(youtube_id ~ '^[A-Za-z0-9_-]{11}$') NOT VALID;
-- Existing rows are preserved. Constraints apply to new/updated rows.
INSERT INTO public.categories(name,slug) VALUES
('Identità e scopo','identita-e-scopo'),('Dio e fede','dio-e-fede'),('Apologetica cristiana','apologetica-cristiana'),('Conoscere Gesù','conoscere-gesu'),('Relazioni','relazioni'),('Dolore e speranza','dolore-e-speranza'),('Preghiera','preghiera'),('Adorazione','adorazione'),('Spirito Santo','spirito-santo'),('Studi biblici','studi-biblici'),('Crescita spirituale','crescita-spirituale'),('Attualità e fede','attualita-e-fede'),('Testimonianze','testimonianze') ON CONFLICT(name) DO NOTHING;
-- Legacy string fields remain the compatibility API; junctions are synchronized in PostgreSQL.
CREATE OR REPLACE FUNCTION public.link_article_taxonomy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE term text;tid uuid; BEGIN
 DELETE FROM public.article_categories WHERE article_id=NEW.id;
 IF length(trim(NEW.category))>0 THEN
 INSERT INTO public.categories(name,slug) VALUES(trim(NEW.category),'legacy-'||md5(trim(NEW.category))) ON CONFLICT(name) DO NOTHING;
 SELECT id INTO tid FROM public.categories WHERE name=trim(NEW.category);
 INSERT INTO public.article_categories(article_id,category_id) VALUES(NEW.id,tid) ON CONFLICT DO NOTHING;
 END IF;
 DELETE FROM public.article_tags WHERE article_id=NEW.id;
 FOREACH term IN ARRAY NEW.tags LOOP
 term=trim(term);IF term='' THEN CONTINUE;END IF;
 INSERT INTO public.tags(name,slug) VALUES(term,'tag-'||md5(term)) ON CONFLICT(name) DO NOTHING;
 SELECT id INTO tid FROM public.tags WHERE name=term;
 INSERT INTO public.article_tags(article_id,tag_id) VALUES(NEW.id,tid) ON CONFLICT DO NOTHING;
 END LOOP;RETURN NEW;
END $$;
CREATE TRIGGER link_article_taxonomy AFTER INSERT OR UPDATE OF category,tags ON public.articles FOR EACH ROW EXECUTE FUNCTION public.link_article_taxonomy();
CREATE OR REPLACE FUNCTION public.rename_category() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NEW.name IS DISTINCT FROM OLD.name THEN UPDATE public.articles SET category=NEW.name WHERE category=OLD.name; END IF; RETURN NEW;
END $$;
CREATE TRIGGER rename_category AFTER UPDATE OF name ON public.categories FOR EACH ROW EXECUTE FUNCTION public.rename_category();
CREATE OR REPLACE FUNCTION public.rename_tag() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NEW.name IS DISTINCT FROM OLD.name THEN UPDATE public.articles SET tags=array_replace(tags,OLD.name,NEW.name) WHERE OLD.name=ANY(tags); END IF; RETURN NEW;
END $$;
CREATE TRIGGER rename_tag AFTER UPDATE OF name ON public.tags FOR EACH ROW EXECUTE FUNCTION public.rename_tag();
-- Restrict settings intended for public reading; no secret belongs in this table.
ALTER TABLE public.site_settings ADD CONSTRAINT public_setting_key CHECK(key IN ('homepage','general'));
COMMIT;
