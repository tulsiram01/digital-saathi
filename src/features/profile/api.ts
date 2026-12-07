import type { ProfileRow, ProfileWrite } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await requireSupabase().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Insert and update are separate because the database does not allow updating `id` (so no upsert). */
export async function saveProfile(userId: string, values: ProfileWrite, exists: boolean): Promise<ProfileRow> {
  const table = requireSupabase().from('profiles');
  const query = exists ? table.update(values).eq('id', userId) : table.insert({ id: userId, ...values });
  const { data, error } = await query.select().single();
  if (error) throw error;
  return data;
}
