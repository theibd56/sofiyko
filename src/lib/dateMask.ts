export const YEAR_MIN = 1950;
export const YEAR_MAX = 2030;

/** Можно ли дописать эти цифры (ДДММГГГГ) до настоящей даты в допустимых годах. */
function prefixOk(s: string): boolean {
  const n = (a: number, b: number) => Number(s.slice(a, b));
  if (s.length >= 1 && n(0, 1) > 3) return false;
  if (s.length >= 2 && (n(0, 2) < 1 || n(0, 2) > 31)) return false;
  if (s.length >= 3 && n(2, 3) > 1) return false;
  if (s.length >= 4 && (n(2, 4) < 1 || n(2, 4) > 12)) return false;
  for (let k = 1; k <= 4; k++) {
    if (s.length < 4 + k) break;
    const scale = 10 ** (4 - k), y = n(4, 4 + k);
    if (y * scale + (scale - 1) < YEAR_MIN || y * scale > YEAR_MAX) return false;
  }
  return true;
}

/** Оставляет только цифры, которые ещё могут сложиться в дату, и ставит точки. */
export function maskDate(raw: string): string {
  let d = '';
  for (const ch of raw.replace(/\D/g, '')) {
    if (d.length === 8) break;
    if (prefixOk(d + ch)) d += ch;
  }
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.');
}

export const isCompleteDate = (masked: string): boolean => /^\d\d\.\d\d\.\d{4}$/.test(masked);

/** Есть ли такой день в календаре (31.04 и 29.02 невисокосного года — нет). */
export function isRealDate(masked: string): boolean {
  if (!isCompleteDate(masked)) return false;
  const [d, m, y] = masked.split('.').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
