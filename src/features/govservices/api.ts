import type { Category, Service } from '@/features/content/api';
import { requireSupabase } from '@/lib/supabase';

function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

/** The ten government sub-categories, in display order. */
export async function fetchGovCategories(): Promise<Category[]> {
  const db = requireSupabase();
  const parent = unwrap(await db.from('service_categories').select('id').eq('slug', 'government').eq('is_published', true).maybeSingle());
  if (!parent) return [];
  return unwrap(
    await db.from('service_categories').select('*').eq('parent_id', parent.id).eq('is_published', true).order('sort_order'),
  ) ?? [];
}

export type DirectoryQuery = { term: string; category: string | null };

/** Published services only: search_services() filters in the database with literal matching. */
export async function searchServices({ term, category }: DirectoryQuery): Promise<Service[]> {
  return unwrap(
    await requireSupabase().rpc('search_services', { term: term || null, category_slug: category, max_results: 100 }),
  ) ?? [];
}

export async function fetchBookmarkedIds(): Promise<string[]> {
  const rows = unwrap(await requireSupabase().from('bookmarks').select('service_id').not('service_id', 'is', null)) ?? [];
  return rows.flatMap((row) => (row.service_id ? [row.service_id] : []));
}

export async function fetchSavedServices(): Promise<Service[]> {
  const ids = await fetchBookmarkedIds();
  if (ids.length === 0) return [];
  return unwrap(
    await requireSupabase().from('services').select('*').in('id', ids).eq('is_published', true).order('name_en'),
  ) ?? [];
}

export async function addBookmark(serviceId: string): Promise<void> {
  const { error } = await requireSupabase().from('bookmarks').insert({ service_id: serviceId });
  // 23505: already saved (another tab). The goal state is reached, so this is not an error.
  if (error && error.code !== '23505') throw error;
}

export async function removeBookmark(serviceId: string): Promise<void> {
  const { error } = await requireSupabase().from('bookmarks').delete().eq('service_id', serviceId);
  if (error) throw error;
}
