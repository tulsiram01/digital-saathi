import type { Category, Service } from '@/features/content/api';
import type { Database } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';
import type { ServiceStatus } from '@/features/govservices/logic';
import { toPayload, type ServiceFormValues } from './schema';

export type ServiceReview = Database['public']['Tables']['service_reviews']['Row'];

function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

/** Staff see every status here; RLS limits moderators' edits, not their reading. */
export async function listAdminServices(status: ServiceStatus | 'all'): Promise<Service[]> {
  let query = requireSupabase().from('services').select('*').order('updated_at', { ascending: false }).limit(300);
  if (status !== 'all') query = query.eq('status', status);
  return unwrap(await query) ?? [];
}

export async function getAdminService(id: string): Promise<Service | null> {
  return unwrap(await requireSupabase().from('services').select('*').eq('id', id).maybeSingle());
}

export async function createService(values: ServiceFormValues): Promise<string> {
  const { data, error } = await requireSupabase().from('services').insert(toPayload(values)).select('id').single();
  if (error) throw error;
  if (!data) throw new Error('Service creation returned no data');
  return data.id;
}

export async function updateService(id: string, values: ServiceFormValues): Promise<void> {
  const { error } = await requireSupabase().from('services').update(toPayload(values)).eq('id', id);
  if (error) throw error;
}

/** The only way to change status: the database function checks the role and the allowed steps. */
export async function transitionService(id: string, to: ServiceStatus, note: string): Promise<void> {
  const { error } = await requireSupabase().rpc('service_transition', {
    p_id: id,
    p_to: to,
    p_note: note.trim() || null,
  });
  if (error) throw error;
}

export async function deleteService(id: string): Promise<void> {
  const { data, error } = await requireSupabase().from('services').delete().eq('id', id).select('id');
  if (error) throw error;
  // RLS hides rows silently: zero rows deleted means the delete was not allowed.
  if (!data || data.length === 0) throw Object.assign(new Error('forbidden'), { code: '42501' });
}

export async function listReviews(serviceId: string): Promise<ServiceReview[]> {
  return (
    unwrap(
      await requireSupabase()
        .from('service_reviews')
        .select('*')
        .eq('service_id', serviceId)
        .order('created_at', { ascending: false })
        .limit(100),
    ) ?? []
  );
}

/** Every published category, sub-categories included, for the editor's category picker. */
export async function listAdminCategories(): Promise<Category[]> {
  return (
    unwrap(
      await requireSupabase()
        .from('service_categories')
        .select('*')
        .eq('is_published', true)
        .order('sort_order')
        .order('name_en'),
    ) ?? []
  );
}
