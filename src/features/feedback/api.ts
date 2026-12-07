import type { Tables } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';
import type { FeedbackValues } from './schema';

export type Feedback = Tables<'feedback'>;

/** Filtered by owner: staff can read everyone's feedback, but this screen is "mine". */
export async function listMyFeedback(userId: string): Promise<Feedback[]> {
  const { data, error } = await requireSupabase().from('feedback').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function sendFeedback(values: FeedbackValues): Promise<void> {
  const { error } = await requireSupabase().from('feedback').insert(values);
  if (error) throw error;
}

export async function deleteFeedback(id: string): Promise<void> {
  const { error } = await requireSupabase().from('feedback').delete().eq('id', id);
  if (error) throw error;
}
