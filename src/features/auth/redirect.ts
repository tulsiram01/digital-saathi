/** Accepts only same-origin paths, preventing open redirects through ?from=. */
export function safeRedirect(from: string | null, fallback = '/profile'): string {
  if (!from || !from.startsWith('/') || from.startsWith('//') || /[\\\u0000-\u001f]/.test(from)) return fallback;
  return from;
}
