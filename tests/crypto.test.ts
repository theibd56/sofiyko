import { describe, it, expect } from 'vitest';
import { deriveKey, encrypt, decrypt } from '../src/lib/crypto';

const salt = new Uint8Array(16).fill(7);

describe('crypto', () => {
  it('roundtrips with the same key', async () => {
    const key = await deriveKey('08.06.2026', salt, 1000);
    const data = new TextEncoder().encode('секрет');
    const { iv, cipher } = await encrypt(key, data);
    const out = await decrypt(key, iv, cipher);
    expect(new TextDecoder().decode(out)).toBe('секрет');
  });
  it('rejects a wrong key', async () => {
    const key = await deriveKey('08.06.2026', salt, 1000);
    const bad = await deriveKey('09.06.2026', salt, 1000);
    const { iv, cipher } = await encrypt(key, new Uint8Array([1, 2, 3]));
    await expect(decrypt(bad, iv, cipher)).rejects.toThrow();
  });
});
