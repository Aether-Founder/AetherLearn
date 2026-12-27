'use client';

import { useState, useEffect, useRef } from 'react';
import { AppShell, PageHeader, SearchField } from '@/components/AppShell';
import { supabase as browserClient } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';
import { BookOpen, FileText, CheckSquare, Calendar, Layers3, GraduationCap, Search as SearchIcon } from 'lucide-react';
import Link from 'next/link';

const supabase = browserClient as any;

type SearchResult = {
  id: string;
  type: 'study_set' | 'note' | 'task' | 'calendar_event' | 'book' | 'chapter' | 'page' | 'subject';
  title: string;
  description?: string;
  link: string;
  relevance: number;
};

export default function ZoekenPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const searchVersion = useRef(0);

  useEffect(() => {
    searchVersion.current += 1;
    const delay = setTimeout(() => {
      if (query.length >= 2) {
        performSearch(query);
      } else {
        setResults([]);
        setSearched(false);
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delay);
  }, [query]);

  const performSearch = async (searchQuery: string) => {
    const version = searchVersion.current;
    setLoading(true);
    setSearched(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const allResults: SearchResult[] = [];
    const lowerQuery = searchQuery.trim().toLowerCase().replace(/[,()%_]/g, ' ');
    if (!lowerQuery.trim()) { setLoading(false); return; }

    // Search study sets: own sets (public or private) + every public set.
    // RLS enforces the same visibility rules server-side.
    const { data: studySets } = await supabase
      .from('study_sets')
      .select('*').limit(50)
      .or(`user_id.eq.${user.id},is_public.eq.true`)
      .or(`title.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`);

    if (studySets) {
      studySets.forEach((set: any) => {
        allResults.push({
          id: set.id,
          type: 'study_set',
          title: set.title,
          description: set.description,
          link: `/study-sets/${set.id}`,
          relevance: calculateRelevance(set.title, set.description, searchQuery),
        });
      });
    }

    // Search notes/workspace items
    const { data: workspaceItems } = await supabase
      .from('workspace_items')
      .select('*').limit(50)
      .eq('user_id', user.id)
      .or(`name.ilike.%${lowerQuery}%`);

    if (workspaceItems) {
      workspaceItems.forEach((item: any) => {
        allResults.push({
          id: item.id,
          type: 'note',
          title: item.name,
          description: item.type === 'map' ? t('search_type_map') : t('search_type_page'),
          link: '/notes',
          relevance: calculateRelevance(item.name, '', searchQuery),
        });
      });
    }

    // Search tasks
    const { data: tasks } = await supabase
      .from('tasks')
      .select('*').limit(50)
      .eq('user_id', user.id)
      .or(`title.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`);

    if (tasks) {
      tasks.forEach((task: any) => {
        allResults.push({
          id: task.id,
          type: 'task',
          title: task.title,
          description: task.description,
          link: '/planner',
          relevance: calculateRelevance(task.title, task.description, searchQuery),
        });
      });
    }

    // Search calendar events
    const { data: calendarEvents } = await supabase
      .from('calendar_events')
      .select('*').limit(50)
      .eq('user_id', user.id)
      .or(`title.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`);

    if (calendarEvents) {
      calendarEvents.forEach((event: any) => {
        allResults.push({
          id: event.id,
          type: 'calendar_event',
          title: event.title,
          description: event.description,
          link: '/calendar',
          relevance: calculateRelevance(event.title, event.description, searchQuery),
        });
      });
    }

    // Public catalog results are fetched separately from private, RLS-protected rows.
    try {
      const response = await fetch(`/api/catalog/search?q=${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const catalog: SearchResult[] = await response.json();
        for (const item of catalog) allResults.push({ ...item, relevance: calculateRelevance(item.title, item.description, searchQuery) });
      }
    } catch { /* Keep the available private results. */ }

    const { data: subjects } = await supabase.from('subjects').select('id,name,description')
      .eq('user_id', user.id).ilike('name', `%${lowerQuery}%`).limit(50);
    for (const subject of subjects || []) allResults.push({
      id: `subject:${subject.id}`, type: 'subject', title: subject.name, description: subject.description,
      link: `/subjects/${subject.id}`, relevance: calculateRelevance(subject.name, subject.description, searchQuery),
    });

    // Sort by relevance
    allResults.sort((a, b) => b.relevance - a.relevance);

    if (version !== searchVersion.current) return;
    setResults(allResults);
    setLoading(false);
  };

  const calculateRelevance = (
    title: string,
    description: string | undefined,
    query: string
  ): number => {
    const lowerTitle = title.toLowerCase();
    const lowerDesc = (description || '').toLowerCase();
    const lowerQuery = query.toLowerCase();

    let score = 0;

    // Exact match in title
    if (lowerTitle === lowerQuery) score += 100;
    // Title starts with query
    else if (lowerTitle.startsWith(lowerQuery)) score += 50;
    // Title contains query
    else if (lowerTitle.includes(lowerQuery)) score += 25;

    // Description contains query
    if (lowerDesc.includes(lowerQuery)) score += 10;

    return score;
  };

  const getIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'study_set':
        return <BookOpen className="h-5 w-5 text-blue-500" />;
      case 'note':
        return <FileText className="h-5 w-5 text-purple-500" />;
      case 'task':
        return <CheckSquare className="h-5 w-5 text-green-500" />;
      case 'calendar_event':
        return <Calendar className="h-5 w-5 text-orange-500" />;
      case 'book': return <BookOpen className="h-5 w-5 text-blue-500" />;
      case 'chapter': return <Layers3 className="h-5 w-5 text-blue-500" />;
      case 'subject': return <GraduationCap className="h-5 w-5 text-green-500" />;
      case 'page': return <FileText className="h-5 w-5 text-purple-500" />;
    }
  };

  const getTypeLabel = (type: SearchResult['type']) => {
    switch (type) {
      case 'study_set':
        return t('search_type_study_set');
      case 'note':
        return t('search_type_note');
      case 'task':
        return t('search_type_task');
      case 'calendar_event':
        return t('search_type_event');
      case 'book': return t('search_type_book', 'Book');
      case 'chapter': return t('search_type_chapter', 'Chapter');
      case 'subject': return t('search_type_subject', 'Subject');
      case 'page': return t('search_type_page', 'Content page');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title={t('search_title')}
        description={t('search_description')}
      />

      <div className="mt-6">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t('search_placeholder')}
          className="max-w-2xl"
        />
      </div>

      <div className="mt-8">
        {loading && <div className="text-center text-sm text-muted-foreground">{t('search_searching')}</div>}

        {!loading && !searched && (
          <div className="text-center py-12">
            <SearchIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">{t('search_prompt_title')}</p>
            <p className="text-sm text-muted-foreground">
              {t('search_prompt_desc')}
            </p>
          </div>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="text-center py-12">
            <SearchIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">{t('search_no_results')}</p>
            <p className="text-sm text-muted-foreground">{t('search_no_results_desc')}</p>
          </div>
        )}

        {!loading && searched && results.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t('search_results_count', undefined, { count: results.length })}</p>
            {results.map((result) => (
              <Link
                key={result.id}
                href={result.link}
                className="block p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1">{getIcon(result.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium">{result.title}</h3>
                      <span className="text-xs text-muted-foreground">
                        {getTypeLabel(result.type)}
                      </span>
                    </div>
                    {result.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {result.description}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
