-- Server-controlled economy and cosmetic inventory.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS economy_day date;
-- Preserve progress from the earlier leaderboard columns.
UPDATE public.users SET xp = greatest(coalesce(xp,0),coalesce(total_xp,0)),
  streak_days = greatest(coalesce(streak_days,0),coalesce(current_streak,0)),
  longest_streak_days = greatest(coalesce(longest_streak_days,0),coalesce(longest_streak,0));

CREATE TABLE IF NOT EXISTS public.economy_game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS economy_game_sessions_user_idx ON public.economy_game_sessions(user_id, started_at DESC);
CREATE TABLE IF NOT EXISTS public.economy_answers (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  card_id uuid NOT NULL REFERENCES public.flashcards(id) ON DELETE CASCADE,
  answer_day date NOT NULL,
  correct boolean NOT NULL,
  PRIMARY KEY (user_id, card_id, answer_day)
);
ALTER TABLE public.economy_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.economy_answers FROM anon, authenticated;
GRANT ALL ON public.economy_answers TO service_role;
CREATE TABLE IF NOT EXISTS public.coin_inventory (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('theme','font','border')),
  equipped boolean NOT NULL DEFAULT false,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS coin_inventory_equipped_idx ON public.coin_inventory(user_id, kind) WHERE equipped;
ALTER TABLE public.economy_game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_inventory ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.economy_game_sessions, public.coin_inventory FROM anon, authenticated;
GRANT ALL ON public.economy_game_sessions, public.coin_inventory TO service_role;

-- Block direct REST edits to balances and subscription entitlements. Profile
-- edits and the user-controlled gamification preference remain available.
CREATE OR REPLACE FUNCTION public.protect_economy_columns() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE k text;
BEGIN
  IF current_user IN ('authenticated','anon') THEN
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Profile creation is managed by the signup trigger';
    END IF;
    FOREACH k IN ARRAY ARRAY['hearts','energy','last_energy_updated_at','study_coins',
      'xp','streak_days','longest_streak_days','last_study_date','economy_day',
      'total_xp','current_streak','longest_streak','plan','plan_status',
      'stripe_customer_id','stripe_subscription_id'] LOOP
      IF (to_jsonb(NEW)->k) IS DISTINCT FROM (to_jsonb(OLD)->k) THEN
        RAISE EXCEPTION 'Protected account field: %', k;
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_economy_columns ON public.users;
CREATE TRIGGER protect_economy_columns BEFORE INSERT OR UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.protect_economy_columns();

-- Existing clients could insert their own achievements. Grants now run here.
DROP POLICY IF EXISTS "System can insert achievements" ON public.achievements;
REVOKE INSERT, UPDATE, DELETE ON public.achievements FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.apply_economy_action(
  p_user uuid, p_action text, p_session uuid DEFAULT NULL,
  p_score integer DEFAULT 0, p_item text DEFAULT NULL,
  p_kind text DEFAULT NULL, p_price integer DEFAULT 0, p_answer text DEFAULT NULL, p_reverse boolean DEFAULT false, p_unlimited boolean DEFAULT true
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  u public.users%ROWTYPE;
  ts timestamptz := now();
  today date := (now() AT TIME ZONE 'UTC')::date;
  ticks integer;
  paid boolean;
  earned integer := 0;
  sid uuid;
  started timestamptz;
  session_count integer;
  card_count integer;
  set_count integer;
  error_count integer;
  subject_count integer;
  unlocked text[];
  expected text;
  correct boolean;
  inserted integer;
BEGIN
  SELECT * INTO u FROM public.users WHERE id = p_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
  paid := u.plan IN ('plus','pro') AND u.plan_status IN ('active','trialing');
  IF u.last_study_date IS NOT NULL AND u.last_study_date < today - 1 THEN
    u.streak_days := 0;
  END IF;
  IF u.economy_day IS DISTINCT FROM today THEN
    u.hearts := 5;
    u.economy_day := today;
  END IF;
  IF u.last_energy_updated_at IS NULL OR u.energy >= 100 THEN
    u.last_energy_updated_at := ts;
  ELSE
    ticks := greatest(0, floor(extract(epoch FROM (ts - u.last_energy_updated_at)) / 360)::integer);
    IF ticks > 0 THEN
      u.energy := least(100, u.energy + ticks);
      u.last_energy_updated_at := CASE WHEN u.energy = 100 THEN ts
        ELSE u.last_energy_updated_at + make_interval(secs => ticks * 360) END;
    END IF;
  END IF;

  IF p_action = 'start_game' THEN
    IF EXISTS (SELECT 1 FROM public.economy_game_sessions WHERE user_id = p_user AND started_at > ts - interval '3 seconds') THEN
      RAISE EXCEPTION 'Game started too recently';
    END IF;
    IF NOT paid AND NOT p_unlimited AND u.energy < 20 THEN RAISE EXCEPTION 'Not enough energy'; END IF;
    IF NOT paid THEN
      IF u.energy = 100 THEN u.last_energy_updated_at := ts; END IF;
      u.energy := greatest(0, u.energy - 20);
    END IF;
    u.gamification_enabled := true;
    INSERT INTO public.economy_game_sessions(user_id) VALUES (p_user) RETURNING id INTO sid;
  ELSIF p_action = 'finish_game' THEN
    SELECT started_at INTO started FROM public.economy_game_sessions
      WHERE id = p_session AND user_id = p_user AND finished_at IS NULL FOR UPDATE;
    IF NOT FOUND OR started < ts - interval '4 hours' THEN RAISE EXCEPTION 'Invalid game session'; END IF;
    UPDATE public.economy_game_sessions SET finished_at = ts WHERE id = p_session;
    -- The game score is client-reported. Limit rewards by elapsed time and
    -- consume the session once. This does not verify gameplay itself.
    IF p_score > 0 AND ts - started >= interval '5 seconds' THEN
      earned := least(60, greatest(10, least(greatest(0, p_score),
        10 + floor(extract(epoch FROM (ts - started)) / 2)::integer)));
      IF paid AND u.plan = 'pro' THEN earned := earned * 2; END IF;
      u.study_coins := u.study_coins + earned;
      u.xp := u.xp + 10;
      IF u.last_study_date IS DISTINCT FROM today THEN
        u.streak_days := CASE WHEN u.last_study_date = today - 1 THEN u.streak_days + 1 ELSE 1 END;
        u.last_study_date := today;
        u.longest_streak_days := greatest(u.longest_streak_days, u.streak_days);
      END IF;
    END IF;
  ELSIF p_action = 'study_answer' THEN
    IF u.gamification_enabled AND p_item IS NOT NULL AND p_answer IS NOT NULL THEN
      SELECT CASE WHEN p_reverse THEN f.question ELSE f.answer END INTO expected FROM public.flashcards f
        JOIN public.study_sets s ON s.id = f.study_set_id
        WHERE f.id::text = p_item AND (s.user_id = p_user OR s.is_public);
      IF NOT FOUND THEN RAISE EXCEPTION 'Card unavailable'; END IF;
      correct := lower(trim(expected)) = lower(trim(p_answer));
      INSERT INTO public.economy_answers(user_id,card_id,answer_day,correct)
        VALUES (p_user,p_item::uuid,today,correct) ON CONFLICT DO NOTHING;
      GET DIAGNOSTICS inserted = ROW_COUNT;
      IF inserted = 1 THEN
        u.xp := u.xp + 10;
        IF NOT correct AND NOT paid THEN u.hearts := greatest(0,u.hearts - 1); END IF;
        IF u.last_study_date IS DISTINCT FROM today THEN
          u.streak_days := CASE WHEN u.last_study_date = today - 1 THEN u.streak_days + 1 ELSE 1 END;
          u.last_study_date := today;
          u.longest_streak_days := greatest(u.longest_streak_days,u.streak_days);
        END IF;
      END IF;
    END IF;
  ELSIF p_action = 'refill' THEN
    IF NOT paid THEN
      IF p_item NOT IN ('heart','full') OR u.hearts >= 5 OR u.study_coins < p_price OR p_price <= 0 THEN
        RAISE EXCEPTION 'Refill unavailable';
      END IF;
      u.study_coins := u.study_coins - p_price;
      u.hearts := CASE WHEN p_item = 'full' THEN 5 ELSE least(5, u.hearts + 1) END;
    END IF;
  ELSIF p_action = 'purchase' THEN
    IF p_item IS NULL OR p_kind NOT IN ('theme','font','border') OR p_price <= 0 OR u.study_coins < p_price THEN
      RAISE EXCEPTION 'Purchase unavailable';
    END IF;
    IF EXISTS (SELECT 1 FROM public.coin_inventory WHERE user_id = p_user AND item_id = p_item) THEN
      RAISE EXCEPTION 'Item already owned';
    END IF;
    INSERT INTO public.coin_inventory(user_id,item_id,kind) VALUES (p_user,p_item,p_kind);
    u.study_coins := u.study_coins - p_price;
  ELSIF p_action = 'unequip' THEN
    UPDATE public.coin_inventory SET equipped = false WHERE user_id = p_user AND item_id = p_item;
    IF NOT FOUND THEN RAISE EXCEPTION 'Item not owned'; END IF;
  ELSIF p_action = 'equip' THEN
    SELECT kind INTO p_kind FROM public.coin_inventory WHERE user_id = p_user AND item_id = p_item;
    IF NOT FOUND THEN RAISE EXCEPTION 'Item not owned'; END IF;
    UPDATE public.coin_inventory SET equipped = false WHERE user_id = p_user AND kind = p_kind AND equipped;
    UPDATE public.coin_inventory SET equipped = true WHERE user_id = p_user AND item_id = p_item;
  ELSIF p_action <> 'state' THEN
    RAISE EXCEPTION 'Unknown economy action';
  END IF;

  UPDATE public.users SET hearts = u.hearts, energy = u.energy,
    last_energy_updated_at = u.last_energy_updated_at, economy_day = u.economy_day,
    study_coins = u.study_coins, xp = u.xp, streak_days = u.streak_days,
    longest_streak_days = u.longest_streak_days, last_study_date = u.last_study_date,
    total_xp = u.xp, current_streak = u.streak_days, longest_streak = u.longest_streak_days,
    gamification_enabled = u.gamification_enabled
    WHERE id = p_user;

  -- Evaluate definitions from persisted activity. The user-row lock serializes
  -- grants, including simultaneous requests from separate tabs.
  SELECT count(*) INTO session_count FROM public.study_sessions WHERE user_id = p_user AND ended_at IS NOT NULL;
  SELECT count(DISTINCT subject_id) INTO subject_count FROM public.study_sessions WHERE user_id = p_user;
  SELECT count(*) INTO set_count FROM public.study_sets WHERE user_id = p_user;
  SELECT greatest(coalesce((SELECT sum(cards_studied) FROM public.study_sessions WHERE user_id = p_user AND ended_at IS NOT NULL),0),
    (SELECT count(*) FROM public.economy_answers WHERE user_id = p_user)) INTO card_count;
  SELECT count(*) INTO error_count FROM public.error_entries WHERE user_id = p_user;
  WITH grants AS (
    INSERT INTO public.achievements(user_id,achievement_type,title,description,icon)
    SELECT p_user, d.code, d.title, d.description, d.icon
    FROM public.achievement_definitions d
    WHERE NOT EXISTS (SELECT 1 FROM public.achievements a WHERE a.user_id = p_user AND a.achievement_type = d.code)
      AND CASE d.code
        WHEN 'first-step' THEN session_count >= 1 OR card_count >= 1
        WHEN 'card-knower' THEN card_count >= 50
        WHEN 'week-rhythm' THEN u.longest_streak_days >= 7
        WHEN 'error-detective' THEN error_count >= 10
        WHEN 'focus' THEN EXISTS (SELECT 1 FROM public.study_sessions WHERE user_id = p_user AND ended_at IS NOT NULL AND duration_minutes >= 30)
        WHEN 'versatile' THEN subject_count >= 5
        WHEN 'test-ready' THEN EXISTS (SELECT 1 FROM public.test_items WHERE user_id = p_user
          AND CASE WHEN coalesce(data->'plan'->>'totalDays','') ~ '^[0-9]{1,6}$'
            AND coalesce(data->'plan'->>'completedDays','') ~ '^[0-9]{1,6}$'
            THEN (data->'plan'->>'totalDays')::integer > 0 AND
              (data->'plan'->>'completedDays')::integer >= (data->'plan'->>'totalDays')::integer
            ELSE false END)
        WHEN 'master' THEN EXISTS (SELECT 1 FROM public.study_sessions WHERE user_id = p_user
          AND ended_at IS NOT NULL AND session_data->>'type' = 'test' AND cards_studied > 0
          AND cards_correct::numeric / cards_studied >= 0.9)
        WHEN 'builder' THEN set_count >= 1
        WHEN 'perseverer' THEN session_count >= 25
        ELSE false END
    RETURNING achievement_type
  ) SELECT array_agg(achievement_type) INTO unlocked FROM grants;

  RETURN jsonb_build_object('hearts',u.hearts,'energy',u.energy,'studyCoins',u.study_coins,
    'xp',u.xp,'streakDays',u.streak_days,'gamificationEnabled',u.gamification_enabled,
    'sessionId',sid,'earned',earned,'unlocked',coalesce(to_jsonb(unlocked),'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION public.apply_economy_action(uuid,text,uuid,integer,text,text,integer,text,boolean,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_economy_action(uuid,text,uuid,integer,text,text,integer,text,boolean,boolean) TO service_role;
