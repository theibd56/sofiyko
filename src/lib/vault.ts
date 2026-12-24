import { deriveKey, decrypt, b64 } from './crypto';

export interface TranscriptLine { t: number; text: string }
export interface Certificate { number: string; pin: string; amount: number; barcode: string | null }
export interface Vault {
  photo: string;
  photoFocus: { x: number; y: number };
  voice: string | null;
  voiceDuration: number;
  transcript: TranscriptLine[];
  letter: string;
  phrases: string[];
  certificate: Certificate;
  /** Telegram username автора без @: туда уходит выбранный подарок */
  telegram?: string;
}
export type VaultResult = { ok: true; vault: Vault } | { ok: false; reason: 'wrong-date' | 'network' | 'insecure' };

export type VaultFile = 'data' | 'photo' | 'voice' | 'barcode';
export interface Manifest {
  salt: string;
  iterations: number;
  /** size и sha256 шифртекста: отличают битый файл от неверной даты */
  files: Partial<Record<VaultFile, { iv: string; type: string; size?: number; sha256?: string }>>;
}

class NetErr extends Error {}

async function bytes(url: string, meta?: { size?: number; sha256?: string }): Promise<Uint8Array> {
  let res: Response;
  try { res = await fetch(url, { cache: 'no-cache' }); } catch { throw new NetErr('fetch'); }
  if (!res.ok) throw new NetErr(String(res.status));
  let b: Uint8Array;
  try { b = new Uint8Array(await res.arrayBuffer()); } catch { throw new NetErr('body'); }
  if (meta?.size !== undefined && b.length !== meta.size) throw new NetErr('size');
  if (meta?.sha256) {
    const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource)), (x) => x.toString(16).padStart(2, '0')).join('');
    if (h !== meta.sha256) throw new NetErr('sha256');
  }
  return b;
}

export async function openVault(date: string, base = '/vault/'): Promise<VaultResult> {
  // WebCrypto есть только на https и localhost; по http://192.168… его нет вовсе
  if (!globalThis.crypto?.subtle) return { ok: false, reason: 'insecure' };
  try {
    const manifest = JSON.parse(new TextDecoder().decode(await bytes(base + 'manifest.json'))) as Manifest;
    const dataMeta = manifest.files.data;
    if (!dataMeta) return { ok: false, reason: 'network' };
    const [key, dataCipher] = await Promise.all([
      deriveKey(date, b64.dec(manifest.salt), manifest.iterations),
      bytes(base + 'data.bin', dataMeta),
    ]);
    let data: Omit<Vault, 'photo' | 'voice' | 'certificate'> & { certificate: Omit<Certificate, 'barcode'> };
    try {
      data = JSON.parse(new TextDecoder().decode(await decrypt(key, b64.dec(dataMeta.iv), dataCipher)));
    } catch {
      return { ok: false, reason: 'wrong-date' };
    }
    const file = async (name: Exclude<VaultFile, 'data'>): Promise<string | null> => {
      const meta = manifest.files[name];
      if (!meta) return null;
      const plain = await decrypt(key, b64.dec(meta.iv), await bytes(base + name + '.bin', meta));
      return URL.createObjectURL(new Blob([plain as BlobPart], { type: meta.type }));
    };
    const [photo, voice, barcode] = await Promise.all([file('photo'), file('voice'), file('barcode')]);
    if (!photo) return { ok: false, reason: 'network' };
    return {
      ok: true,
      vault: { ...data, photo, voice, certificate: { ...data.certificate, barcode } },
    };
  } catch {
    // сеть, недокачанный или битый файл после верного ключа
    return { ok: false, reason: 'network' };
  }
}
