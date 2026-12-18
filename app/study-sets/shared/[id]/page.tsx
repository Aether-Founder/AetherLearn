'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { BookOpen, Copy, Lock, LogIn, UserPlus, Layers } from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';

const PREVIEW_CARD_COUNT = 3;

interface PreviewCard {
  id: string;
  question: string;
  answer: string;
}

interface SharedSet {
  id: string;
  title: string;
  description: string | null;
  user_id: string;
  clone_count: number;
  created_at: string;
  subjects: { name: string; color: string } | null;
  profiles: { username: string } | null;
}

export default function SharedStudySetPage() {
  const { t } = useTranslation();
  const params = useParams<{ id?: string | string[] }>();
  const router = useRouter();
  const supabase = createClient();
  const { user } = useAuth();

  const id = Array.isArray(params?.id) ? params.id[0] ?? '' : params?.id ?? '';

  const [set, setSet] = useState<SharedSet | null>(null);
  const [previewCards, setPreviewCards] = useState<PreviewCard[]>([]);
  const [totalCards, setTotalCards] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [cloning, setCloning] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) {
      setLoaded(true);
      setNotFound(true);
      return;
    }

    (async () => {
      const { data: setData, error } = await supabase
        .from('study_sets')
        .select('id, title, description, user_id, clone_count, created_at, subjects(name, color), profiles(username)')
        .eq('id', id)
        .eq('is_public', true)
        .maybeSingle();

      if (!active) return;

      if (error || !setData) {
        setNotFound(true);
        setLoaded(true);
        return;
      }

      setSet(setData as unknown as SharedSet);

      const { data: cards, count } = await supabase
        .from('flashcards')
        .select('id, question, answer', { count: 'exact' })
        .eq('study_set_id', id)
        .order('order_index', { ascending: true })
        .limit(PREVIEW_CARD_COUNT);

      if (!active) return;
      setPreviewCards((cards ?? []) as PreviewCard[]);
      setTotalCards(count ?? cards?.length ?? 0);
      setLoaded(true);
    })();

    return () => {
      active = false;
    };
  }, [id, supabase]);

  const isOwner = !!user && !!set && user.id === set.user_id;
  const lockedCount = Math.max(0, totalCards - previewCards.length);

  const handleClone = async () => {
    if (!user || !set) return;
    setCloning(true);
    try {
      const { data, error } = await supabase.rpc('clone_study_set', {
        original_deck_id: set.id,
        new_user_id: user.id,
      });
      if (error) throw error;
      router.push(`/study-sets/${data}`);
    } catch (err) {
      console.error('Clone failed:', err);
      setCloning(false);
    }
  };

  if (!loaded) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm text-muted-foreground">{t('set_loading')}</div>
      </AppShell>
    );
  }

  if (notFound || !set) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-10 text-center shadow-sm">
          <h1 className="font-display text-2xl font-semibold">{t('set_not_found')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('set_not_found_desc')}</p>
          <Link
            href="/study-sets/explore"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            {t('lib_title')}
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title={set.title}
        description={set.description ?? undefined}
        action={
          <Link
            href="/study-sets/explore"
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
          >
            {t('lib_title')}
          </Link>
        }
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Preview cards */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Layers className="h-4 w-4" />
            {t('share_card_count', undefined, { count: totalCards })}
            {set.subjects?.name && (
              <span
                className="ml-2 rounded px-2 py-0.5 text-xs font-medium"
                style={{ backgroundColor: `${set.subjects.color}22`, color: set.subjects.color }}
              >
                {set.subjects.name}
              </span>
            )}
            {set.profiles?.username && (
              <span className="ml-2">· {set.profiles.username}</span>
            )}
          </div>

          {previewCards.map((card, i) => (
            <div key={card.id} className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t('share_card_n', undefined, { n: i + 1 })}
              </p>
              <p className="mt-2 font-medium">{card.question}</p>
              <p className="mt-2 text-sm text-muted-foreground">{card.answer}</p>
            </div>
          ))}

          {lockedCount > 0 && (
            <div className="relative overflow-hidden rounded-xl border border-dashed border-border bg-card/60 p-8 text-center">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Lock className="h-6 w-6" />
                <p className="text-sm font-medium">
                  {t('share_locked_cards', undefined, { count: lockedCount })}
                </p>
              </div>
            </div>
          )}

          {previewCards.length === 0 && (
            <div className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t('set_no_cards')}</p>
            </div>
          )}
        </div>

        {/* CTA panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">{t('share_cta_title')}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t('share_cta_desc')}</p>

            {user ? (
              isOwner ? (
                <Button className="mt-5 w-full" asChild>
                  <Link href={`/study-sets/${set.id}`}>
                    <BookOpen className="mr-2 h-4 w-4" />
                    {t('share_open_set')}
                  </Link>
                </Button>
              ) : (
                <Button className="mt-5 w-full" onClick={handleClone} disabled={cloning}>
                  <Copy className="mr-2 h-4 w-4" />
                  {cloning ? t('lib_cloning') : t('share_clone_set')}
                </Button>
              )
            ) : (
              <div className="mt-5 space-y-2">
                <Button className="w-full" asChild>
                  <Link href={`/login?redirect=${encodeURIComponent(`/study-sets/shared/${set.id}`)}`}>
                    <LogIn className="mr-2 h-4 w-4" />
                    {t('share_login_to_study')}
                  </Link>
                </Button>
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/register?redirect=${encodeURIComponent(`/study-sets/shared/${set.id}`)}`}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    {t('share_signup')}
                  </Link>
                </Button>
              </div>
            )}

            {set.clone_count > 0 && (
              <p className="mt-4 text-center text-xs text-muted-foreground">
                {t('share_clone_count', undefined, { count: set.clone_count })}
              </p>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
