import { describe, it, expect, vi, afterEach } from 'vitest';
import { saveCard } from '../src/lib/saveCard';

afterEach(() => vi.unstubAllGlobals());

describe('saveCard', () => {
  it('calls navigator.share synchronously, inside the tap gesture (iOS needs it)', async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { canShare: () => true, share });
    const p = saveCard(new Blob(['png'], { type: 'image/png' }), 'card.png');
    expect(share).toHaveBeenCalledTimes(1); // до первого await
    expect(await p).toBe('shared');
  });
  it('falls back to a download when sharing files is not supported', async () => {
    vi.stubGlobal('navigator', {});
    (URL as any).createObjectURL = () => 'blob:x';
    (URL as any).revokeObjectURL = () => {};
    expect(await saveCard(new Blob(['png']), 'card.png')).toBe('downloaded');
  });
});
