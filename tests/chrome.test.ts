import { describe, it, expect, beforeEach } from 'vitest';
import { applyChrome, CHROME } from '../src/lib/chrome';

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#000">';
  document.documentElement.removeAttribute('style');
});

describe('applyChrome', () => {
  it('paints the areas behind Safari toolbars with the screen colours', () => {
    applyChrome('window');
    const [top, bottom] = CHROME.window;
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe(top);
    expect(document.documentElement.style.background).toContain('linear-gradient');
    // Safari 26 не смотрит на theme-color: красит панели по фиксированным полоскам у краёв
    expect(document.documentElement.style.getPropertyValue('--chrome-top')).toBe(top);
    expect(document.documentElement.style.getPropertyValue('--chrome-bottom')).toBe(bottom);
    expect(top).toBe('#d8d0cc');
    expect(bottom).toBe('#d8d0cc');
  });
  it('has colours for every screen', () => {
    for (const s of ['entry', 'opened', 'stamp', 'window', 'flight', 'blizzard', 'door'] as const) expect(CHROME[s]).toHaveLength(2);
  });
});
