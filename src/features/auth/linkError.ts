/** Supabase reports failed email links through the query string or the URL fragment. */
export function authLinkErrorKey(search: string, hash: string): string | null {
  for (const part of [search, hash]) {
    const params = new URLSearchParams(part.replace(/^[?#]/, ''));
    const code = params.get('error_code') ?? params.get('error');
    // The provider's description text is deliberately ignored: anyone can put text in a URL.
    if (code) return code === 'otp_expired' ? 'auth.linkExpired' : 'auth.linkFailed';
  }
  return null;
}
