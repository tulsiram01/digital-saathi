import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppRole } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from './context';
import { RolesContext, type RolesState } from './roles-context';

type Result = { userId: string; status: 'ready' | 'error'; roles: AppRole[] };

export function RolesProvider({ children }: { children: ReactNode }) {
  const { user, status: authStatus } = useAuth();
  const userId = user?.id ?? null;
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) {
      setResult(null);
      return;
    }
    let active = true;
    void (async () => {
      const { data, error } = await requireSupabase().from('user_roles').select('role').eq('user_id', userId);
      if (!active) return;
      setResult(
        error
          ? { userId, status: 'error', roles: [] }
          : { userId, status: 'ready', roles: data.map((row) => row.role) },
      );
    })();
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const reload = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<RolesState>(() => {
    // A result for another account is never used.
    if (userId && result?.userId === userId) return { status: result.status, roles: result.roles, reload };
    return { status: userId || authStatus === 'loading' ? 'loading' : 'ready', roles: [], reload };
  }, [userId, authStatus, result, reload]);

  return <RolesContext.Provider value={value}>{children}</RolesContext.Provider>;
}
