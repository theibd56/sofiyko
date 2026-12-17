const DATE_KEY = 'posylka.date';
const FIN_KEY = 'posylka.finished';

function get(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return null; }
}
function set(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* приватный режим или нет места */ }
}

export const getSavedDate = (): string | null => get(DATE_KEY);
export const saveDate = (d: string): void => set(DATE_KEY, d);
export const isFinished = (): boolean => get(FIN_KEY) === '1';
export const markFinished = (): void => set(FIN_KEY, '1');
export function clearAll(): void {
  try { localStorage.removeItem(DATE_KEY); localStorage.removeItem(FIN_KEY); } catch { /* ignore */ }
}
