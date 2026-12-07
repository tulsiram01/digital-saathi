import type { Tables } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';

// Every query filters is_published explicitly: staff can read drafts, but public pages must not show them.

export type Category = Tables<'service_categories'>;
export type Service = Tables<'services'>;
export type Article = Tables<'knowledge_articles'>;
export type Announcement = Tables<'announcements'>;
export type EmergencyContact = Tables<'emergency_contacts'>;

function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export async function fetchCategories(): Promise<Category[]> {
  return unwrap(
    await requireSupabase().from('service_categories').select('*').eq('is_published', true).is('parent_id', null).order('sort_order'),
  ) ?? [];
}

async function categoryId(slug: string): Promise<string | null> {
  const row = unwrap(
    await requireSupabase().from('service_categories').select('id').eq('slug', slug).eq('is_published', true).maybeSingle(),
  );
  return row?.id ?? null;
}

export async function fetchServices(options: { category?: string | null; limit?: number } = {}): Promise<Service[]> {
  let query = requireSupabase().from('services').select('*').eq('is_published', true).order('name_en');
  if (options.category) {
    const id = await categoryId(options.category);
    if (!id) return [];
    query = query.eq('category_id', id);
  }
  return unwrap(await query.limit(options.limit ?? 100)) ?? [];
}

export async function fetchArticles(category: string, limit = 50): Promise<Article[]> {
  const id = await categoryId(category);
  if (!id) return [];
  return unwrap(
    await requireSupabase().from('knowledge_articles').select('*').eq('is_published', true).eq('category_id', id)
      .order('updated_at', { ascending: false }).limit(limit),
  ) ?? [];
}

export async function fetchService(id: string): Promise<Service | null> {
  return unwrap(await requireSupabase().from('services').select('*').eq('id', id).eq('is_published', true).maybeSingle());
}

export async function fetchArticle(slug: string): Promise<Article | null> {
  return unwrap(
    await requireSupabase().from('knowledge_articles').select('*').eq('slug', slug).eq('is_published', true).maybeSingle(),
  );
}

export async function fetchAnnouncements(limit = 5): Promise<Announcement[]> {
  const now = new Date().toISOString();
  return unwrap(
    await requireSupabase().from('announcements').select('*').eq('is_published', true).lte('starts_at', now)
      .or(`ends_at.is.null,ends_at.gt.${now}`).order('starts_at', { ascending: false }).limit(limit),
  ) ?? [];
}

export async function fetchEmergencyContacts(): Promise<EmergencyContact[]> {
  return unwrap(
    await requireSupabase().from('emergency_contacts').select('*').eq('is_published', true)
      .order('sort_order').order('name_en').limit(500),
  ) ?? [];
}
