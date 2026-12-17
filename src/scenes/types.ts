export type Quality = 'high' | 'low';
export interface SceneHandle { start(): void; stop(): void; dispose(): void; setQuality(q: Quality): void }

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('image'));
    img.src = src;
  });
}

/** Рисует картинку в canvas по правилу cover с центром кадра в точке focus (0..1). */
export async function coverCanvas(src: string, w: number, h: number, focus = { x: 0.5, y: 0.5 }): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d')!;
  const iw = img.naturalWidth || img.width || w, ih = img.naturalHeight || img.height || h;
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  const dx = Math.min(0, Math.max(w - dw, w / 2 - focus.x * dw));
  const dy = Math.min(0, Math.max(h - dh, h / 2 - focus.y * dh));
  g.drawImage(img, dx, dy, dw, dh);
  return c;
}

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
