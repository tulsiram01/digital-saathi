import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { supabase } from '@/lib/supabase';
import { loadWorkspace, type Workspace } from './api';
import { toIsoDate } from './logic';

type Value = Workspace & { today: string; reload: () => void };
const WorkspaceContext = createContext<Value | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace(): Value {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return value;
}

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: Workspace; today: string };

/** Loads the signed-in student's whole workspace once; pages read it and call reload() after a change. */
export function WorkspaceProvider({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    // The date is read on every load, so a tab left open overnight moves to the new day after a reload.
    const today = toIsoDate(new Date());
    loadWorkspace(today).then(
      (data) => { if (active) setState({ status: 'ready', data, today }); },
      // A failed refresh keeps the data already on screen; only the first load shows the error.
      () => { if (active) setState((current) => (current.status === 'ready' ? current : { status: 'error' })); },
    );
    return () => { active = false; };
  }, [version]);

  const reload = useCallback(() => setVersion((n) => n + 1), []);

  if (!supabase) return <Notice tone="info">{t('content.notConfigured')}</Notice>;
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState message={t('student.loadError')} onRetry={reload} />;
  return <WorkspaceContext.Provider value={{ ...state.data, today: state.today, reload }}>{children ?? <Outlet />}</WorkspaceContext.Provider>;
}
