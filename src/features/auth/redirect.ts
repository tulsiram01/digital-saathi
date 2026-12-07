/** Accepts only same-origin paths, preventing open redirects through ?from=. */
export function safeRedirect(from: string | null, fallback = '/profile'): string {
  if (!from || !from.startsWith('/') || from.startsWith('//') || (from.includes('\\') || Array.from(from).some(c => c.charCodeAt(0) <= 31))) return fallback;
  return from;
}
