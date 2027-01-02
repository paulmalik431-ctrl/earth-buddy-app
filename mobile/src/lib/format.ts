// Amounts show 2 decimals; a small non-zero amount (e.g. one Collect of 0.00042)
// gets up to 6 so it never reads as 0.00.
export const ecoin = (n: number | null | undefined, digits = 2) => {
  const v = Number(n) || 0;
  const fixed = v.toFixed(digits);
  if (v === 0 || Number(fixed) !== 0) return fixed;
  const precise = v.toFixed(6).replace(/0+$/, '');
  return Number(precise) === 0 ? fixed : precise;
};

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

// A per-hour rate: 4 decimals normally; tiny rates keep 2 significant digits
// (0.000042 stays 0.000042, never 0.0000).
export const rate = (n: number) => {
  const v = Number(n) || 0;
  if (v === 0 || v >= 0.0001) return v.toFixed(4);
  return Number(v.toPrecision(2)).toString();
};
