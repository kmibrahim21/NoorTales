import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { HardcoverWaitlistEntry, SavedStoryRecord } from '../types/story';

/**
 * Reference SQL for Supabase deployment:
 *
 * create table if not exists public.stories (
 *   id uuid primary key default gen_random_uuid(),
 *   child_name text not null,
 *   age int not null default 5,
 *   gender text not null default 'Boy',
 *   favorite_color text not null default 'Gold',
 *   city_country text,
 *   theme text not null,
 *   language text not null default 'english',
 *   story_json jsonb not null,
 *   is_unlocked boolean not null default false,
 *   customer_email text,
 *   created_at timestamptz not null default now()
 * );
 */

const STORAGE_KEY = 'noortales_stories_v1';
const WAITLIST_STORAGE_KEY = 'noortales_hardcover_waitlist_v1';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

let supabaseClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseClient;
}

function readLocalStories(): SavedStoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStories(stories: SavedStoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
  } catch {
    // Ignore quota errors gracefully
  }
}

export async function listStories(): Promise<SavedStoryRecord[]> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('stories')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        writeLocalStories(data as SavedStoryRecord[]);
        return data as SavedStoryRecord[];
      }
    } catch {
      // Fall back to localStorage if remote query fails
    }
  }
  return readLocalStories().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function saveStory(record: SavedStoryRecord): Promise<SavedStoryRecord> {
  const existing = readLocalStories().filter((item) => item.id !== record.id);
  writeLocalStories([record, ...existing]);

  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('stories')
        .upsert(
          {
            id: record.id,
            child_name: record.child_name,
            age: record.age,
            gender: record.gender,
            favorite_color: record.favorite_color,
            city_country: record.city_country ?? null,
            theme: record.theme,
            language: record.language,
            story_json: record.story_json,
            is_unlocked: record.is_unlocked,
            customer_email: record.customer_email ?? null,
            created_at: record.created_at,
          },
          { onConflict: 'id' }
        )
        .select()
        .single();
      if (!error && data) {
        return data as SavedStoryRecord;
      }
    } catch {
      // Local persistence already succeeded
    }
  }

  return record;
}

export async function unlockStory(
  id: string,
  customerEmail?: string
): Promise<SavedStoryRecord | null> {
  const current = readLocalStories();
  let updatedRecord: SavedStoryRecord | null = null;
  const next = current.map((item) => {
    if (item.id === id) {
      updatedRecord = {
        ...item,
        is_unlocked: true,
        customer_email: customerEmail || item.customer_email,
      };
      return updatedRecord;
    }
    return item;
  });
  writeLocalStories(next);

  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('stories')
        .update({
          is_unlocked: true,
          ...(customerEmail ? { customer_email: customerEmail } : {}),
        })
        .eq('id', id)
        .select()
        .single();
      if (!error && data) {
        return data as SavedStoryRecord;
      }
    } catch {
      // Local state already updated
    }
  }

  return updatedRecord;
}

export async function updateStoryCustomIllustration(
  storyId: string,
  pageNumber: number,
  customImageUrl: string
): Promise<SavedStoryRecord | null> {
  const current = readLocalStories();
  const target = current.find((item) => item.id === storyId);
  if (!target) {
    return null;
  }

  const updatedRecord: SavedStoryRecord = {
    ...target,
    story_json: {
      ...target.story_json,
      pages: target.story_json.pages.map((p) =>
        p.pageNumber === pageNumber ? { ...p, customImageUrl: customImageUrl || undefined } : p
      ),
    },
  };

  const next = current.map((item) => (item.id === storyId ? updatedRecord : item));
  writeLocalStories(next);

  const client = getSupabaseClient();
  if (client) {
    try {
      await client
        .from('stories')
        .update({ story_json: updatedRecord.story_json })
        .eq('id', storyId);
    } catch {
      // Ignore remote sync error when local succeeded
    }
  }

  return updatedRecord;
}

export async function deleteStory(id: string): Promise<void> {
  const remaining = readLocalStories().filter((item) => item.id !== id);
  writeLocalStories(remaining);

  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('stories').delete().eq('id', id);
    } catch {
      // Ignore remote error
    }
  }
}

export function saveLocalWaitlistEntry(entry: HardcoverWaitlistEntry): void {
  try {
    const raw = localStorage.getItem(WAITLIST_STORAGE_KEY);
    const list: HardcoverWaitlistEntry[] = raw ? JSON.parse(raw) : [];
    localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify([entry, ...list]));
  } catch {
    // Ignore storage error
  }
}
