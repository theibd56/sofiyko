/** Пути файлов, где найдена любая из строк needles. */
export function findLeaks(files: { path: string; text: string }[], needles: string[]): string[] {
  const n = needles.filter((s) => s.length >= 4);
  return files.filter((f) => n.some((s) => f.text.includes(s))).map((f) => f.path);
}

interface Content { letter: string; phrases: string[]; certificate: { number: string; pin: string } }

/** Что не должно встречаться в dist/ открытым текстом. */
export function needlesFrom(date: string, c: Content): string[] {
  const [d, m, y] = date.split('.');
  const out = [date, `${d}${m}${y}`, `${y}-${m}-${d}`, c.certificate.number, c.certificate.number.replace(/\s/g, ''), c.certificate.pin, c.letter.slice(0, 30), ...c.phrases];
  // строки из одних нулей (заглушка) совпадают с константами в библиотеках и ничего не выдают
  return [...new Set(out.filter((s) => s && !/^[0\s]+$/.test(s)))];
}
