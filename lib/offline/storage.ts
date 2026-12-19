import Dexie, { Table } from 'dexie';

export interface LocalStudySet {
  id?: string;
  user_id: string;
  title: string;
  description: string;
  cards: LocalCard[];
  subject?: string;
  created_at: string;
  updated_at: string;
  sync_status: 'synced' | 'pending' | 'conflict';
  remote_id?: string;
}

export interface LocalCard {
  id?: string;
  question: string;
  answer: string;
  imageUrl?: string;
  tags?: string[];
}

export interface LocalNote {
  id?: string;
  user_id: string;
  title: string;
  content: string;
  type: 'page' | 'map';
  parent_id?: string;
  created_at: string;
  updated_at: string;
  sync_status: 'synced' | 'pending' | 'conflict';
  remote_id?: string;
}

export interface LocalTask {
  id?: string;
  user_id: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  subject?: string;
  due_date?: string;
  priority?: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
  sync_status: 'synced' | 'pending' | 'conflict';
  remote_id?: string;
}

export interface LocalStudySession {
  id?: string;
  user_id: string;
  study_set_id: string;
  cards_studied: number;
  correct_answers: number;
  duration_minutes: number;
  date: string;
  sync_status: 'synced' | 'pending' | 'conflict';
  remote_id?: string;
}

export interface LocalContentEntry {
  key: string;
  data: unknown;
  updated_at: string;
}

class OfflineDatabase extends Dexie {
  studySets!: Table<LocalStudySet>;
  notes!: Table<LocalNote>;
  tasks!: Table<LocalTask>;
  studySessions!: Table<LocalStudySession>;
  contentCache!: Table<LocalContentEntry, string>;

  constructor() {
    super('AetherLearnDB');
    this.version(1).stores({
      studySets: 'id, user_id, title, sync_status, remote_id',
      notes: 'id, user_id, title, type, parent_id, sync_status, remote_id',
      tasks: 'id, user_id, status, sync_status, remote_id',
      studySessions: 'id, user_id, study_set_id, date, sync_status, remote_id',
    });
    this.version(2).stores({
      studySets: 'id, user_id, title, sync_status, remote_id',
      notes: 'id, user_id, title, type, parent_id, sync_status, remote_id',
      tasks: 'id, user_id, status, sync_status, remote_id',
      studySessions: 'id, user_id, study_set_id, date, sync_status, remote_id',
      contentCache: 'key, updated_at',
    });
  }
}

export const db = new OfflineDatabase();

export class OfflineStorage {
  static async saveStudySet(studySet: LocalStudySet): Promise<string> {
    studySet.sync_status = 'pending';
    studySet.updated_at = new Date().toISOString();

    const id = await db.studySets.put(studySet);
    return id.toString();
  }

  static async getStudySets(userId: string): Promise<LocalStudySet[]> {
    return await db.studySets.where('user_id').equals(userId).toArray();
  }

  static async getStudySet(id: string): Promise<LocalStudySet | undefined> {
    return await db.studySets.get(id);
  }

  static async deleteStudySet(id: string): Promise<void> {
    await db.studySets.delete(id);
  }

  static async saveNote(note: LocalNote): Promise<string> {
    note.sync_status = 'pending';
    note.updated_at = new Date().toISOString();

    const id = await db.notes.put(note);
    return id.toString();
  }

  static async getNotes(userId: string): Promise<LocalNote[]> {
    return await db.notes.where('user_id').equals(userId).toArray();
  }

  static async getNote(id: string): Promise<LocalNote | undefined> {
    return await db.notes.get(id);
  }

  static async deleteNote(id: string): Promise<void> {
    await db.notes.delete(id);
  }

  static async saveTask(task: LocalTask): Promise<string> {
    task.sync_status = 'pending';
    task.updated_at = new Date().toISOString();

    const id = await db.tasks.put(task);
    return id.toString();
  }

  static async getTasks(userId: string): Promise<LocalTask[]> {
    return await db.tasks.where('user_id').equals(userId).toArray();
  }

  static async getTask(id: string): Promise<LocalTask | undefined> {
    return await db.tasks.get(id);
  }

  static async deleteTask(id: string): Promise<void> {
    await db.tasks.delete(id);
  }

  static async saveStudySession(session: LocalStudySession): Promise<string> {
    session.sync_status = 'pending';

    const id = await db.studySessions.put(session);
    return id.toString();
  }

  static async getStudySessions(userId: string): Promise<LocalStudySession[]> {
    return await db.studySessions.where('user_id').equals(userId).toArray();
  }

  static async getPendingSyncItems(): Promise<{
    studySets: LocalStudySet[];
    notes: LocalNote[];
    tasks: LocalTask[];
    studySessions: LocalStudySession[];
  }> {
    const [studySets, notes, tasks, studySessions] = await Promise.all([
      db.studySets.where('sync_status').equals('pending').toArray(),
      db.notes.where('sync_status').equals('pending').toArray(),
      db.tasks.where('sync_status').equals('pending').toArray(),
      db.studySessions.where('sync_status').equals('pending').toArray(),
    ]);

    return { studySets, notes, tasks, studySessions };
  }

  static async markAsSynced(
    table: 'studySets' | 'notes' | 'tasks' | 'studySessions',
    localId: string,
    remoteId: string
  ): Promise<void> {
    await db[table].update(localId, { sync_status: 'synced' as const, remote_id: remoteId });
  }

  // ---- Content cache (books, pages — re-fetchable public data) ----

  static async cacheContent(key: string, data: unknown): Promise<void> {
    try {
      await db.contentCache.put({
        key,
        data,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // Quota or serialization failure — caching is best-effort
    }
  }

  static async getCachedContent<T = unknown>(key: string): Promise<T | null> {
    try {
      const row = await db.contentCache.get(key);
      return (row?.data as T) ?? null;
    } catch {
      return null;
    }
  }

  /** Remove content-cache entries older than maxAgeDays (oldest first). */
  static async evictOldContent(maxAgeDays = 30): Promise<number> {
    const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
    const stale = await db.contentCache
      .where('updated_at')
      .below(new Date(cutoff).toISOString())
      .primaryKeys();
    if (stale.length > 0) await db.contentCache.bulkDelete(stale);
    return stale.length;
  }

  /**
   * Quota-aware eviction. Only ever removes data that is verified safe:
   *  1. contentCache entries (public, re-fetchable) — oldest first
   *  2. user data rows whose sync_status is 'synced' (confirmed in Supabase)
   * Never touches 'pending' or 'conflict' rows.
   */
  static async maybeEvictStorage(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return;
    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      if (!quota || usage / quota < 0.85) return;

      await OfflineStorage.evictOldContent(30);

      // Still pressured? Drop synced user data older than 90 days.
      const { usage: usage2 = 0, quota: quota2 = 0 } = await navigator.storage.estimate();
      if (quota2 && usage2 / quota2 >= 0.85) {
        const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
        for (const table of ['studySets', 'notes', 'tasks', 'studySessions'] as const) {
          const syncedRows = await (db[table] as any)
            .where('sync_status')
            .equals('synced')
            .toArray();
          const rows = syncedRows
            .filter(
              (r: { updated_at?: string; date?: string }) =>
                (r.updated_at ?? r.date ?? '') < cutoff
            )
            .map((r: { id?: string }) => r.id)
            .filter((id: unknown): id is string => typeof id === 'string');
          if (rows.length > 0) await db[table].bulkDelete(rows);
        }
      }
    } catch {
      // Eviction is best-effort
    }
  }

  static async clearAll(): Promise<void> {
    await db.studySets.clear();
    await db.notes.clear();
    await db.tasks.clear();
    await db.studySessions.clear();
    await db.contentCache.clear();
  }
}
