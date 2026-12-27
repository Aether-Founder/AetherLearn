export interface LearningCard {
  id: string;
  question: string;
  answer: string;
  imageUrl?: string;
}

export interface LearningSet {
  id: string;
  title: string;
  description?: string;
  cards: LearningCard[];
  createdAt?: string;
  updatedAt?: string;
  source?: 'local' | 'remote';
  isPublic?: boolean;
  /** Supabase user_id of the set owner. Undefined for local-only sets. */
  ownerId?: string;
}

const STORAGE_KEY = 'aether_learning_sets';

function randomPart(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function createLearningSetId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `set_${Date.now()}_${randomPart()}`;
}

export function createLearningCardId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `card_${Date.now()}_${randomPart()}`;
}

function normalizeCard(raw: unknown): LearningCard | null {
  if (!raw || typeof raw !== 'object') return null;

  const record = raw as Record<string, unknown>;

  const question =
    typeof record.question === 'string'
      ? record.question.trim()
      : typeof record.term === 'string'
        ? record.term.trim()
        : typeof record.front === 'string'
          ? record.front.trim()
          : '';

  const answer =
    typeof record.answer === 'string'
      ? record.answer.trim()
      : typeof record.definition === 'string'
        ? record.definition.trim()
        : typeof record.back === 'string'
          ? record.back.trim()
          : '';

  const imageUrl = (() => {
    const meta = record.metadata;
    if (meta && typeof meta === 'object') {
      const url = (meta as Record<string, unknown>).imageUrl;
      if (typeof url === 'string' && url) return url;
    }
    if (typeof record.imageUrl === 'string' && record.imageUrl) return record.imageUrl;
    if (typeof record.image === 'string' && record.image) return record.image;
    return undefined;
  })();

  if (!question && !answer) return null;

  return {
    id: typeof record.id === 'string' && record.id ? record.id : createLearningCardId(),
    question,
    answer,
    imageUrl,
  };
}

function normalizeSet(raw: unknown): LearningSet | null {
  if (!raw || typeof raw !== 'object') return null;

  const record = raw as Record<string, unknown>;

  const title =
    typeof record.title === 'string'
      ? record.title.trim()
      : typeof record.name === 'string'
        ? record.name.trim()
        : '';

  if (!title) return null;

  const rawCards = Array.isArray(record.cards) ? record.cards : [];

  return {
    id: typeof record.id === 'string' && record.id ? record.id : createLearningSetId(),
    title,
    description:
      typeof record.description === 'string' && record.description.trim()
        ? record.description.trim()
        : undefined,
    cards: rawCards
      .map(normalizeCard)
      .filter((card): card is LearningCard => card !== null),
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : undefined,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
    source: record.source === 'remote' ? 'remote' : 'local',
  };
}

export function loadLocalLearningSets(): LearningSet[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeSet)
      .filter((set): set is LearningSet => set !== null);
  } catch {
    return [];
  }
}

export function saveLocalLearningSets(sets: LearningSet[]) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sets));
  } catch {
    // If storage is unavailable, keep sets in memory only.
  }
}

export function upsertLocalLearningSet(set: LearningSet) {
  const sets = loadLocalLearningSets();
  const index = sets.findIndex((current) => current.id === set.id);

  if (index >= 0) {
    sets[index] = set;
  } else {
    sets.unshift(set);
  }

  saveLocalLearningSets(sets);
}

async function getSupabaseClient(): Promise<any | null> {
  try {
    const clientModule = (await import('@/lib/supabase/client')) as any;

    return (
      clientModule.supabase ??
      (typeof clientModule.createClient === 'function'
        ? clientModule.createClient()
        : null)
    );
  } catch {
    return null;
  }
}

export async function fetchSupabaseLearningSets(): Promise<LearningSet[] | null> {
  const supabase = await getSupabaseClient();

  if (!supabase) {
    return null;
  }

  try {
    // Remote sets are per-account: the signed-in user's own sets (public or
    // private) plus every public set from any user. Guests only see public
    // sets. RLS enforces the same rules server-side.
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    let query = supabase
      .from('study_sets')
      .select('id,title,description,created_at,is_public,user_id')
      .order('created_at', { ascending: false })
      .limit(200);

    query = userId
      ? query.or(`user_id.eq.${userId},is_public.eq.true`)
      : query.eq('is_public', true);

    const { data: sets, error: setsError } = await query;

    const setsRows = (setsError || !Array.isArray(sets) ? [] : sets) as Record<
      string,
      unknown
    >[];

    let cardRows: unknown[] = [];

    const setIds = setsRows
      .map((s) => s.id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);

    if (setIds.length > 0) {
      try {
        // Scope to the user's sets and cap the payload.
        const { data: cards, error: cardsError } = await supabase
          .from('flashcards')
          .select('id,study_set_id,question,answer,metadata')
          .in('study_set_id', setIds)
          .limit(10000);

        if (!cardsError && Array.isArray(cards)) {
          cardRows = cards;
        }
      } catch {
        cardRows = [];
      }
    }

    const cardsBySetId = new Map<string, LearningCard[]>();

    for (const rawCard of cardRows) {
      if (!rawCard || typeof rawCard !== 'object') continue;

      const record = rawCard as Record<string, unknown>;
      const setId =
        typeof record.study_set_id === 'string'
          ? record.study_set_id
          : typeof record.deck_id === 'string'
            ? record.deck_id
            : '';
      const card = normalizeCard(record);

      if (!setId || !card) continue;

      const existing = cardsBySetId.get(setId) ?? [];
      existing.push(card);
      cardsBySetId.set(setId, existing);
    }

    return setsRows.map((record) => {
      const title =
        typeof record.title === 'string' && record.title
          ? record.title
          : typeof record.name === 'string'
            ? record.name
            : 'Leerset';

      return {
        id: typeof record.id === 'string' ? record.id : '',
        title,
        description:
          typeof record.description === 'string' && record.description
            ? record.description
            : undefined,
        createdAt:
          typeof record.created_at === 'string' ? record.created_at : undefined,
        cards: cardsBySetId.get(String(record.id)) ?? [],
        source: 'remote',
        isPublic: record.is_public === true,
        ownerId: typeof record.user_id === 'string' ? record.user_id : undefined,
      };
    });
  } catch {
    return null;
  }
}

export async function createSupabaseLearningSet(
  set: LearningSet
): Promise<string | null> {
  const supabase = await getSupabaseClient();

  if (!supabase) {
    return null;
  }

  let userId: string | null = null;

  try {
    const { data } = await supabase.auth.getUser();
    userId = data?.user?.id ?? null;
  } catch {
    userId = null;
  }

  // study_sets.user_id is NOT NULL — guests cannot persist remotely.
  if (!userId) {
    return null;
  }

  const payload: Record<string, unknown> = {
    title: set.title,
    description: set.description ?? null,
    slug: `set-${set.id}`,
    content_json: { source: 'learning-sets' },
    is_public: set.isPublic === true,
  };

  if (userId) {
    payload.user_id = userId;
  }

  const { data, error } = await supabase
    .from('study_sets')
    .insert(payload)
    .select('id')
    .single();

  if (error || !data) {
    return null;
  }

  const setId = (data as { id: string }).id;

  if (set.cards.length > 0) {
    const rows = set.cards.map((card, index) => ({
      study_set_id: setId,
      question: card.question,
      answer: card.answer,
      number: '',
      order_index: index,
    }));

    await supabase.from('flashcards').insert(rows);
  }

  return setId;
}

const REMOTE_CACHE_KEY = 'aether_remote_sets_cache';

function loadCachedRemoteSets(): LearningSet[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMOTE_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { sets?: LearningSet[] };
    return Array.isArray(parsed?.sets) ? parsed.sets : [];
  } catch {
    return [];
  }
}

function saveCachedRemoteSets(sets: LearningSet[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      REMOTE_CACHE_KEY,
      JSON.stringify({ fetchedAt: new Date().toISOString(), sets })
    );
  } catch {
    // Cache is best-effort
  }
}

export async function loadAllLearningSets(): Promise<LearningSet[]> {
  const localSets = loadLocalLearningSets();
  let remoteSets: LearningSet[] | null = null;

  const online = typeof navigator === 'undefined' || navigator.onLine;
  if (online) {
    try {
      remoteSets = await fetchSupabaseLearningSets();
      if (remoteSets !== null) {
        saveCachedRemoteSets(remoteSets);
      }
    } catch {
      remoteSets = null;
    }
  }

  // Offline or fetch failure: fall back to the last synced remote snapshot
  if (remoteSets === null) {
    remoteSets = loadCachedRemoteSets();
  }

  const map = new Map<string, LearningSet>();

  for (const set of [...localSets, ...remoteSets]) {
    if (!set.id) continue;
    map.set(set.id, set);
  }

  return Array.from(map.values()).sort((a, b) =>
    a.title.localeCompare(b.title, 'nl', { sensitivity: 'base' })
  );
}

export async function getLearningSetById(id: string): Promise<LearningSet | null> {
  const sets = await loadAllLearningSets();
  return sets.find((set) => set.id === id) ?? null;
}

export async function createLearningSetEverywhere(input: {
  title: string;
  description?: string;
  isPublic?: boolean;
  cards: Array<{ question: string; answer: string }>;
}): Promise<LearningSet> {
  const now = new Date().toISOString();

  const set: LearningSet = {
    id: createLearningSetId(),
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    cards: input.cards
      .map((card) => ({
        id: createLearningCardId(),
        question: card.question.trim(),
        answer: card.answer.trim(),
      }))
      .filter((card) => card.question && card.answer),
    createdAt: now,
    updatedAt: now,
    source: 'local',
    isPublic: input.isPublic === true,
    ownerId: undefined,
  };

  upsertLocalLearningSet(set);

  try {
    const remoteId = await createSupabaseLearningSet(set);

    if (remoteId && remoteId !== set.id) {
      const sets = loadLocalLearningSets().filter((current) => current.id !== set.id);
      set.id = remoteId;
      saveLocalLearningSets([set, ...sets]);
    }
  } catch {
    // Local saving already succeeded. Remote sync is optional.
  }

  return set;
}
