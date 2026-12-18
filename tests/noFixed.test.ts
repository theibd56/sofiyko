import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Safari 26: любой fixed-элемент у края экрана даёт сплошные плашки под панелями браузера
describe('no position: fixed anywhere', () => {
  it('styles and components never use fixed positioning', () => {
    const files = [join('src/styles/theme.css')];
    const walk = (d: string) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p); else if (/\.(tsx?|css)$/.test(e.name)) files.push(p);
    });
    walk('src');
    for (const f of files) {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      expect(code, f).not.toMatch(/position\s*:\s*['"]?fixed/);
    }
  });
});
