export function adminErrorKey(error: unknown): string {
  const read = (key: 'code' | 'message') =>
    typeof error === 'object' && error !== null && key in error ? String((error as Record<string, unknown>)[key]) : '';
  if (read('message') === 'last_admin') return 'admin.lastAdmin';
  if (read('code') === '42501') return 'admin.forbidden';
  return 'auth.errors.generic';
}
