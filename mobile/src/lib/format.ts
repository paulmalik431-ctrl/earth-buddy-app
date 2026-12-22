export const ecoin = (n: number | null | undefined, digits = 2) =>
  (Number(n) || 0).toFixed(digits);

export const hms = (totalSeconds: number) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const p = (v: number) => String(v).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

export const shortDate = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  // Today shows the time only; earlier days show the date, in the phone's own format.
  if (d.toDateString() === today.toDateString()) return time;
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

export const seasonMonth = () => new Date().toISOString().slice(0, 7);

export const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
