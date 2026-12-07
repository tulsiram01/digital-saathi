export function expiryStatus(expiry: string | null, today: string) {
  if (!expiry) return 'none';
  const days = (Date.parse(expiry) - Date.parse(today)) / 86400000;
  return days < 0 ? 'expired' : days <= 30 ? 'upcoming' : 'valid';
}
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
