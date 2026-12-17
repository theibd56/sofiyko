/**
 * Шифрует контент из private/ (или placeholder/, если private/ нет) в public/vault/.
 * Дата берётся из POSYLKA_DATE и в исходники сайта не попадает.
 *   POSYLKA_DATE=08.06.2026 npm run encrypt
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { deriveKey, encrypt, b64 } from '../src/lib/crypto';
import type { Manifest, VaultFile } from '../src/lib/vault';

const ITERATIONS = 300_000;
const root = join(import.meta.dirname, '..');
const src = existsSync(join(root, 'private')) ? join(root, 'private') : join(root, 'placeholder');
const out = join(root, 'public', 'vault');
const date = process.env.POSYLKA_DATE ?? (src.endsWith('placeholder') ? '08.06.2026' : '');
if (!/^\d\d\.\d\d\.\d{4}$/.test(date)) {
  console.error('Задай POSYLKA_DATE в формате ДД.ММ.ГГГГ');
  process.exit(1);
}

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.json': 'application/json',
};

function find(base: string): string | null {
  const f = readdirSync(src).find((n) => n.slice(0, n.length - extname(n).length) === base && TYPES[extname(n).toLowerCase()]);
  return f ? join(src, f) : null;
}

const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
const key = await deriveKey(date, salt, ITERATIONS);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const manifest: Manifest = { salt: b64.enc(salt), iterations: ITERATIONS, files: {} };
for (const name of ['data', 'photo', 'voice', 'barcode'] as VaultFile[]) {
  const path = find(name);
  if (!path) {
    if (name === 'data' || name === 'photo') { console.error(`Нет ${name} в ${src}`); process.exit(1); }
    continue;
  }
  let plain: Uint8Array = readFileSync(path);
  if (name === 'data') plain = new TextEncoder().encode(JSON.stringify(JSON.parse(new TextDecoder().decode(plain))));
  const { iv, cipher } = await encrypt(key, plain);
  writeFileSync(join(out, `${name}.bin`), cipher);
  const sha256 = Buffer.from(await globalThis.crypto.subtle.digest('SHA-256', cipher as BufferSource)).toString('hex');
  manifest.files[name] = { iv: b64.enc(iv), type: TYPES[extname(path).toLowerCase()], size: cipher.length, sha256 };
  console.log(`${name}: ${path.slice(root.length + 1)} → vault/${name}.bin (${cipher.length} B)`);
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`источник: ${src.slice(root.length + 1)}, итераций: ${ITERATIONS}`);
