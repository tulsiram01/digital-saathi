export type SupabaseConfig = { url: string; anonKey: string };

/** Detects keys that bypass Row Level Security and must never reach a browser. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof claims === 'object' && claims !== null && 'role' in claims && claims.role === 'service_role';
  } catch {
    return false;
  }
}

/** Returns null when Supabase is not configured; throws when a secret key is supplied. */
export function readSupabaseConfig(url: string | undefined, anonKey: string | undefined): SupabaseConfig | null {
  const cleanUrl = url?.trim();
  const cleanKey = anonKey?.trim();
  if (!cleanUrl || !cleanKey) return null;
  if (isSecretKey(cleanKey)) {
    throw new Error('A secret Supabase key was supplied to the browser. Use the anon/publishable key and rotate the secret.');
  }
  return { url: cleanUrl, anonKey: cleanKey };
}
