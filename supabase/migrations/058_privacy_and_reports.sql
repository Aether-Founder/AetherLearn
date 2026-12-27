-- Account controls and content reports. Apply after the existing migrations.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS consent_confirmed_at timestamptz;

-- New email signups use a generated username. OAuth users acknowledge in the app.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  INSERT INTO public.users (id, username, full_name, consent_confirmed_at)
  VALUES (NEW.id, 'learner-' || replace(NEW.id::text, '-', ''),
    NULL,
    CASE WHEN NEW.raw_user_meta_data->>'consent_acknowledged' = 'true' THEN now() END)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('study_set','book','chapter','page','subject')),
  target_id text NOT NULL CHECK (length(target_id) BETWEEN 1 AND 250),
  reason text NOT NULL CHECK (reason IN ('copyright','privacy','inappropriate','other')),
  details text NOT NULL DEFAULT '' CHECK (length(details) <= 2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','dismissed','taken_down')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON public.content_reports(status, created_at);
CREATE TABLE IF NOT EXISTS public.content_takedowns (
  target_type text NOT NULL,
  target_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_type, target_id)
);
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_takedowns ENABLE ROW LEVEL SECURITY;
-- Only server routes using the service role may create or review reports.
DROP POLICY IF EXISTS public_takedowns_read ON public.content_takedowns;
CREATE POLICY public_takedowns_read ON public.content_takedowns FOR SELECT USING (true);

-- Server-only helpers discover user-owned records in the installed schema.
-- The auth user and all cascading records are deleted in the same transaction.
CREATE OR REPLACE FUNCTION public.export_account_data(account_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE col record; rows jsonb; result jsonb := '{}'::jsonb;
BEGIN
  SELECT to_jsonb(u) INTO rows FROM public.users u WHERE u.id = account_id;
  result := jsonb_build_object('profile', rows);
  FOR col IN SELECT c.table_name FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
      AND c.column_name = 'user_id' AND c.udt_name = 'uuid'
  LOOP
    EXECUTE format('SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM public.%I t WHERE user_id = $1', col.table_name)
      INTO rows USING account_id;
    result := result || jsonb_build_object(col.table_name, rows);
  END LOOP;
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) INTO rows FROM public.flashcards c
    JOIN public.study_sets s ON s.id = c.study_set_id WHERE s.user_id = account_id;
  result := result || jsonb_build_object('flashcards', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) INTO rows FROM public.content_reports r WHERE r.reporter_id = account_id;
  result := result || jsonb_build_object('content_reports', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) INTO rows FROM public.groups g WHERE g.created_by = account_id;
  result := result || jsonb_build_object('created_groups', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) INTO rows FROM public.subject_chapters c
    JOIN public.subjects s ON s.id = c.subject_id WHERE s.user_id = account_id;
  result := result || jsonb_build_object('subject_chapters', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) INTO rows FROM public.subject_topics t
    JOIN public.subject_chapters c ON c.id = t.chapter_id JOIN public.subjects s ON s.id = c.subject_id WHERE s.user_id = account_id;
  result := result || jsonb_build_object('subject_topics', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) INTO rows FROM public.notion_properties p
    JOIN public.notion_databases d ON d.id = p.database_id WHERE d.user_id = account_id;
  result := result || jsonb_build_object('notion_properties', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) INTO rows FROM public.notion_entries e
    JOIN public.notion_databases d ON d.id = e.database_id WHERE d.user_id = account_id;
  result := result || jsonb_build_object('notion_entries', rows);
  SELECT coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) INTO rows FROM public.notion_property_values v
    JOIN public.notion_entries e ON e.id = v.entry_id JOIN public.notion_databases d ON d.id = e.database_id WHERE d.user_id = account_id;
  result := result || jsonb_build_object('notion_property_values', rows);
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.account_storage_objects(account_id uuid) RETURNS TABLE(bucket text, path text)
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT bucket_id::text, name::text FROM storage.objects
  WHERE owner_id = account_id::text OR (
    (bucket_id = 'artisan-inbox' AND name LIKE account_id::text || '/%')
    OR (bucket_id = 'avatars' AND name LIKE 'avatars/' || account_id::text || '-%')
    OR (bucket_id = 'avatars' AND name LIKE account_id::text || '/%')
  );
$$;

CREATE OR REPLACE FUNCTION public.delete_account_data(account_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE col record; account_email text;
BEGIN
  SELECT email INTO account_email FROM auth.users WHERE id = account_id;
  -- Older analytics rows stored the email in event_data instead of user_id.
  IF account_email IS NOT NULL THEN
    DELETE FROM public.analytics_events WHERE event_data->>'userEmail' = account_email
      OR event_data->>'anonymousId' = account_email;
  END IF;
  FOR col IN SELECT c.table_name FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
      AND c.column_name = 'user_id' AND c.udt_name = 'uuid'
  LOOP
    EXECUTE format('DELETE FROM public.%I WHERE user_id = $1', col.table_name) USING account_id;
  END LOOP;
  DELETE FROM public.content_reports WHERE reporter_id = account_id;
  DELETE FROM auth.users WHERE id = account_id;
END;
$$;
REVOKE ALL ON FUNCTION public.export_account_data(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.account_storage_objects(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.delete_account_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.export_account_data(uuid), public.account_storage_objects(uuid), public.delete_account_data(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.review_content_report(report_id uuid, review_action text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE report public.content_reports%ROWTYPE;
BEGIN
  IF review_action NOT IN ('dismiss', 'takedown') THEN RAISE EXCEPTION 'Invalid action'; END IF;
  SELECT * INTO report FROM public.content_reports WHERE id = report_id FOR UPDATE;
  IF NOT FOUND OR report.status <> 'pending' THEN RAISE EXCEPTION 'Report unavailable'; END IF;
  IF review_action = 'takedown' THEN
    INSERT INTO public.content_takedowns(target_type, target_id) VALUES (report.target_type, report.target_id)
      ON CONFLICT DO NOTHING;
    IF report.target_type = 'study_set' THEN
      UPDATE public.study_sets SET is_public = false WHERE id::text = report.target_id;
    ELSIF report.target_type = 'book' THEN
      UPDATE public.books SET status = 'withdrawn' WHERE slug = report.target_id;
    ELSIF report.target_type = 'chapter' THEN
      UPDATE public.chapter_content SET status = 'draft' WHERE chapter_id IN (
        SELECT c.id FROM public.book_chapters c JOIN public.books b ON b.id = c.book_id
        WHERE b.slug || '/' || c.chapter_key = report.target_id
      );
    END IF;
  END IF;
  UPDATE public.content_reports SET status = CASE WHEN review_action = 'takedown' THEN 'taken_down' ELSE 'dismissed' END,
    reviewed_at = now() WHERE id = report_id;
END;
$$;
REVOKE ALL ON FUNCTION public.review_content_report(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_content_report(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.prevent_republishing_taken_down_set() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.is_public AND EXISTS (SELECT 1 FROM public.content_takedowns
    WHERE target_type = 'study_set' AND target_id = NEW.id::text) THEN
    RAISE EXCEPTION 'This study set was removed from public access';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS prevent_republishing_taken_down_set ON public.study_sets;
CREATE TRIGGER prevent_republishing_taken_down_set BEFORE INSERT OR UPDATE OF is_public ON public.study_sets
  FOR EACH ROW EXECUTE FUNCTION public.prevent_republishing_taken_down_set();
