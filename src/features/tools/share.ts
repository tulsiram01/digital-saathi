/** Plain text for copy and share: title, each result, and any caveat. */
export function resultText(title: string, rows: [string, string][], note: string): string {
  return [title, ...rows.map(([label, value]) => `${label}: ${value}`), note].filter(Boolean).join('\n');
}
