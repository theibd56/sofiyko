export function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.');
}

export const isCompleteDate = (masked: string): boolean => /^\d\d\.\d\d\.\d{4}$/.test(masked);
