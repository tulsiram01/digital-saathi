/** Only absolute HTTPS links without embedded credentials. */
export function safeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password && !Array.from(value).some(c => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127);
  } catch { return false; }
}
