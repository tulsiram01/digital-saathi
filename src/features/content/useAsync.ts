import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/** Reloads when `key` changes. Late responses for an older key are ignored. */
export function useAsync<T>(key: string, load: () => Promise<T>): AsyncState<T> & { retry: () => void } {
  const [result, setResult] = useState<{ key: string; state: AsyncState<T> }>({ key, state: { status: 'loading' } });
  const [attempt, setAttempt] = useState(0);
  const loader = useRef(load);
  loader.current = load;

  useEffect(() => {
    let active = true;
    setResult({ key, state: { status: 'loading' } });
    loader.current().then(
      (data) => { if (active) setResult({ key, state: { status: 'ready', data } }); },
      () => { if (active) setResult({ key, state: { status: 'error' } }); },
    );
    return () => { active = false; };
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: AsyncState<T> = result.key === key ? result.state : { status: 'loading' };
  return { ...state, retry };
}
