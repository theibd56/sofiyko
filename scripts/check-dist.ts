/**
 * Проверяет, что в dist/ нет даты и личного открытым текстом.
 * Источник строк: private/data.json или placeholder/data.json; дата из POSYLKA_DATE.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { findLeaks, needlesFrom } from './leaks';

const root = join(import.meta.dirname, '..');
const src = existsSync(join(root, 'private')) ? join(root, 'private') : join(root, 'placeholder');
const date = process.env.POSYLKA_DATE ?? '08.06.2026';
const data = JSON.parse(readFileSync(join(src, 'data.json'), 'utf8'));
const needles = needlesFrom(date, data);

const TEXT = new Set(['.js', '.mjs', '.css', '.html', '.json', '.txt', '.svg', '.map', '.webmanifest']);
const files: { path: string; text: string }[] = [];
const walk = (dir: string) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (TEXT.has(extname(n))) files.push({ path: relative(root, p), text: readFileSync(p, 'utf8') });
  }
};
const dist = join(root, 'dist');
if (!existsSync(dist)) { console.error('нет dist/, сначала vite build'); process.exit(1); }
walk(dist);
const leaks = findLeaks(files, needles);
if (leaks.length) {
  console.error('УТЕЧКА личного в сборке:\n  ' + leaks.join('\n  '));
  process.exit(1);
}
console.log(`check-dist: чисто (${files.length} файлов, ${needles.length} строк, источник ${relative(root, src)})`);
