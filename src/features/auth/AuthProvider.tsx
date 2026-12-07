import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthContext, type AuthState } from './context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: supabase ? 'loading' : 'unconfigured', user: null });

  useEffect(() => {
    if (!supabase) return;
    // Emits INITIAL_SESSION on subscribe, so no separate getSession call is needed.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: 'authenticated', user: session.user } : { status: 'anonymous', user: null });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
