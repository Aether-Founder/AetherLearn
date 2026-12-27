-- Category A scores and private, membership-scoped classroom/Pong lobbies.
CREATE TABLE IF NOT EXISTS public.game_high_scores (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  scope_id text NOT NULL DEFAULT 'arcade',
  score numeric NOT NULL CHECK (score >= 0 AND score <= 1000000000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id, scope_id)
);
ALTER TABLE public.game_high_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_game_scores ON public.game_high_scores;
CREATE POLICY own_game_scores ON public.game_high_scores FOR SELECT USING (auth.uid() = user_id);
REVOKE INSERT, UPDATE, DELETE ON public.game_high_scores FROM anon, authenticated;
GRANT ALL ON public.game_high_scores TO service_role;

CREATE TABLE IF NOT EXISTS public.lobbies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pin text NOT NULL CHECK (pin ~ '^[0-9]{6}$'),
  host_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  game_id text NOT NULL CHECK (game_id IN ('brain-pong','live-classroom')),
  study_set_id uuid NOT NULL REFERENCES public.study_sets(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  current_question_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '4 hours'
);
CREATE UNIQUE INDEX IF NOT EXISTS lobbies_open_pin_idx ON public.lobbies(pin) WHERE status = 'open';
CREATE TABLE IF NOT EXISTS public.lobby_players (
  lobby_id uuid NOT NULL REFERENCES public.lobbies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_signal_at timestamptz,
  PRIMARY KEY (lobby_id, user_id)
);
CREATE TABLE IF NOT EXISTS public.lobby_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lobby_id uuid NOT NULL REFERENCES public.lobbies(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('joined','question','score','signal','closed')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lobby_events_lobby_idx ON public.lobby_events(lobby_id, id);
-- Answers never appear in realtime events or client-readable tables.
CREATE TABLE IF NOT EXISTS public.lobby_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lobby_id uuid NOT NULL REFERENCES public.lobbies(id) ON DELETE CASCADE,
  correct_index integer NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 seconds'
);
CREATE TABLE IF NOT EXISTS public.lobby_answers (
  question_id uuid NOT NULL REFERENCES public.lobby_questions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, user_id)
);
ALTER TABLE public.lobbies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lobby_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lobby_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lobby_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lobby_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lobby_questions, public.lobby_answers FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.lobbies, public.lobby_players, public.lobby_events FROM anon, authenticated;
GRANT ALL ON public.lobbies, public.lobby_players, public.lobby_events, public.lobby_questions, public.lobby_answers TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.lobby_events_id_seq TO service_role;

CREATE OR REPLACE FUNCTION public.is_lobby_member(p_lobby uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.lobby_players WHERE lobby_id = p_lobby AND user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.is_lobby_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_lobby_member(uuid) TO authenticated;
DROP POLICY IF EXISTS member_lobbies ON public.lobbies;
CREATE POLICY member_lobbies ON public.lobbies FOR SELECT TO authenticated USING (public.is_lobby_member(id));
DROP POLICY IF EXISTS member_players ON public.lobby_players;
CREATE POLICY member_players ON public.lobby_players FOR SELECT TO authenticated USING (public.is_lobby_member(lobby_id));
DROP POLICY IF EXISTS member_events ON public.lobby_events;
CREATE POLICY member_events ON public.lobby_events FOR SELECT TO authenticated USING (public.is_lobby_member(lobby_id));

CREATE OR REPLACE FUNCTION public.record_game_score(
  p_user uuid, p_game text, p_scope text, p_score numeric, p_lower boolean
) RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE result numeric;
BEGIN
  IF p_score < 0 OR p_score > 1000000000 THEN RAISE EXCEPTION 'Invalid score'; END IF;
  INSERT INTO public.game_high_scores(user_id,game_id,scope_id,score)
    VALUES (p_user,p_game,p_scope,p_score)
  ON CONFLICT (user_id,game_id,scope_id) DO UPDATE SET
    score = CASE WHEN p_lower THEN least(game_high_scores.score,excluded.score)
      ELSE greatest(game_high_scores.score,excluded.score) END,
    updated_at = now()
  RETURNING score INTO result;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.record_game_score(uuid,text,text,numeric,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_game_score(uuid,text,text,numeric,boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.lobby_action(
  p_user uuid, p_action text, p_lobby uuid DEFAULT NULL, p_pin text DEFAULT NULL,
  p_game text DEFAULT NULL, p_set uuid DEFAULT NULL, p_payload jsonb DEFAULT '{}'::jsonb,
  p_correct integer DEFAULT NULL, p_choice integer DEFAULT NULL, p_question uuid DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE l public.lobbies%ROWTYPE; q public.lobby_questions%ROWTYPE; qid uuid; ok boolean; pts integer;
BEGIN
  IF p_action = 'create' THEN
    IF p_game NOT IN ('brain-pong','live-classroom') OR p_pin !~ '^[0-9]{6}$'
      OR NOT EXISTS (SELECT 1 FROM public.study_sets WHERE id = p_set AND (user_id = p_user OR is_public)) THEN
      RAISE EXCEPTION 'Invalid lobby';
    END IF;
    INSERT INTO public.lobbies(pin,host_id,game_id,study_set_id) VALUES(p_pin,p_user,p_game,p_set) RETURNING * INTO l;
    INSERT INTO public.lobby_players(lobby_id,user_id) VALUES(l.id,p_user);
  ELSIF p_action = 'join' THEN
    SELECT * INTO l FROM public.lobbies WHERE pin = p_pin AND status = 'open' AND expires_at > now() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Lobby unavailable'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.lobby_players WHERE lobby_id = l.id AND user_id = p_user) THEN
      IF (SELECT count(*) FROM public.lobby_players WHERE lobby_id = l.id) >= CASE WHEN l.game_id = 'brain-pong' THEN 2 ELSE 30 END THEN
        RAISE EXCEPTION 'Lobby full';
      END IF;
      INSERT INTO public.lobby_players(lobby_id,user_id) VALUES(l.id,p_user);
      INSERT INTO public.lobby_events(lobby_id,actor_id,type) VALUES(l.id,p_user,'joined');
    END IF;
  ELSE
    SELECT * INTO l FROM public.lobbies WHERE id = p_lobby AND status = 'open' AND expires_at > now() FOR UPDATE;
    IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.lobby_players WHERE lobby_id = l.id AND user_id = p_user) THEN
      RAISE EXCEPTION 'Lobby unavailable';
    END IF;
    IF p_action = 'question' THEN
      IF l.host_id <> p_user OR p_correct IS NULL OR p_correct < 0 OR p_correct >= jsonb_array_length(p_payload->'options') THEN
        RAISE EXCEPTION 'Invalid question';
      END IF;
      INSERT INTO public.lobby_questions(lobby_id,correct_index) VALUES(l.id,p_correct) RETURNING id INTO qid;
      UPDATE public.lobbies SET current_question_id = qid WHERE id = l.id;
      INSERT INTO public.lobby_events(lobby_id,actor_id,type,payload)
        VALUES(l.id,p_user,'question',p_payload || jsonb_build_object('id',qid,'durationMs',30000));
    ELSIF p_action = 'answer' THEN
      IF p_question IS DISTINCT FROM l.current_question_id OR p_choice IS NULL OR p_choice < 0 OR p_choice > 7 THEN RAISE EXCEPTION 'Invalid answer'; END IF;
      SELECT * INTO q FROM public.lobby_questions WHERE id = l.current_question_id AND lobby_id = l.id AND expires_at > now();
      IF NOT FOUND THEN RAISE EXCEPTION 'Question expired'; END IF;
      INSERT INTO public.lobby_answers(question_id,user_id) VALUES(q.id,p_user);
      ok := p_choice = q.correct_index;
      pts := CASE WHEN ok THEN 100 ELSE 0 END;
      UPDATE public.lobby_players SET score = score + pts WHERE lobby_id = l.id AND user_id = p_user;
      INSERT INTO public.lobby_events(lobby_id,actor_id,type,payload)
        VALUES(l.id,p_user,'score',jsonb_build_object('points',pts));
    ELSIF p_action = 'signal' THEN
      IF l.game_id <> 'brain-pong' OR coalesce((p_payload->>'position')::numeric,-1) NOT BETWEEN 0 AND 1 THEN
        RAISE EXCEPTION 'Invalid signal';
      END IF;
      IF EXISTS (SELECT 1 FROM public.lobby_players WHERE lobby_id = l.id AND user_id = p_user
        AND last_signal_at > now() - interval '100 milliseconds') THEN RAISE EXCEPTION 'Signal rate exceeded'; END IF;
      UPDATE public.lobby_players SET last_signal_at = now() WHERE lobby_id = l.id AND user_id = p_user;
      INSERT INTO public.lobby_events(lobby_id,actor_id,type,payload) VALUES(l.id,p_user,'signal',
        jsonb_build_object('position',(p_payload->>'position')::numeric));
    ELSIF p_action = 'close' THEN
      IF l.host_id <> p_user THEN RAISE EXCEPTION 'Host required'; END IF;
      UPDATE public.lobbies SET status = 'closed' WHERE id = l.id;
      INSERT INTO public.lobby_events(lobby_id,actor_id,type) VALUES(l.id,p_user,'closed');
    ELSE RAISE EXCEPTION 'Unknown action';
    END IF;
  END IF;
  RETURN jsonb_build_object('id',l.id,'pin',l.pin,'gameId',l.game_id);
END $$;
REVOKE ALL ON FUNCTION public.lobby_action(uuid,text,uuid,text,text,uuid,jsonb,integer,integer,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lobby_action(uuid,text,uuid,text,text,uuid,jsonb,integer,integer,uuid) TO service_role;

-- Supabase Realtime uses the same SELECT policies above.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'lobby_events') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.lobby_events;
    END IF;
  END IF;
END $$;
