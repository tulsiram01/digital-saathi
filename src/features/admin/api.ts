import type { AppRole } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';

export const PAGE_SIZE = 20;

export async function listUsers(search: string, page: number) {
  const { data, error } = await requireSupabase().rpc('admin_list_users', {
    search,
    page_size: PAGE_SIZE,
    page_offset: page * PAGE_SIZE,
  });
  if (error) throw error;
  return data;
}

export type AdminUser = Awaited<ReturnType<typeof listUsers>>[number];

export async function setUserRole(target: string, wanted: AppRole, enabled: boolean): Promise<void> {
  const { error } = await requireSupabase().rpc('set_user_role', { target, wanted, enabled });
  if (error) throw error;
}
