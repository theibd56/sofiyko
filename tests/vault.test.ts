import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openVault } from '../src/lib/vault';

const root = join(__dirname, '..', 'public');

function mockFs() {
  return vi.fn(async (url: string) => {
    const buf = await readFile(join(root, url.replace(/^\//, '')));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return { ok: true, status: 200, arrayBuffer: async () => ab } as unknown as Response;
  });
}

beforeAll(() => {
  (URL as any).createObjectURL = () => 'blob:x'; // в Node это своя реализация, ей нужен Node Blob
});
afterEach(() => vi.unstubAllGlobals());

describe('openVault', () => {
  it('opens with the right date', async () => {
    vi.stubGlobal('fetch', mockFs());
    const r = await openVault('08.06.2026');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.vault.letter.startsWith('С Новым годом!')).toBe(true);
    expect(r.vault.phrases.length).toBe(4);
    expect(r.vault.photo).toBeTruthy();
  }, 20000);
  it('says wrong-date for a wrong date', async () => {
    vi.stubGlobal('fetch', mockFs());
    expect(await openVault('01.01.2020')).toEqual({ ok: false, reason: 'wrong-date' });
  }, 20000);
  it('says network when fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await openVault('08.06.2026')).toEqual({ ok: false, reason: 'network' });
  });
  it('says network on HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 }) as Response));
    expect(await openVault('08.06.2026')).toEqual({ ok: false, reason: 'network' });
  });
  it('says network (not wrong-date) for a truncated or damaged data.bin', async () => {
    const real = mockFs();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const r = await real(url);
      if (!url.endsWith('data.bin')) return r;
      const ab = (await r.arrayBuffer()).slice(0, 40);
      return { ok: true, status: 200, arrayBuffer: async () => ab } as unknown as Response;
    }));
    expect(await openVault('08.06.2026')).toEqual({ ok: false, reason: 'network' });
  }, 20000);
  it('says insecure (not network, not wrong-date) when WebCrypto is unavailable, e.g. http on a LAN address', async () => {
    vi.stubGlobal('fetch', mockFs());
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(await openVault('08.06.2026')).toEqual({ ok: false, reason: 'insecure' });
  });
});
