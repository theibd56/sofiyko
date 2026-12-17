import type { Camera, Object3D, WebGLRenderer } from 'three';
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


/**
 * three.js не бросает исключение, если шейдер не собрался: только пишет в консоль
 * и рисует чёрное. Собираем и рисуем один кадр, и если что-то не так, бросаем,
 * чтобы SceneHost показал CSS-версию.
 */
export function verifyGl(renderer: WebGLRenderer, scene: Object3D, camera: Camera): void {
  let bad = false;
  const prev = renderer.debug.onShaderError;
  renderer.debug.onShaderError = (...a: unknown[]) => { bad = true; console.error('shader error', ...a.slice(3)); };
  try {
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
  } finally {
    renderer.debug.onShaderError = prev;
  }
  const notRunnable = (renderer.info.programs ?? []).some((p) => (p as { diagnostics?: { runnable: boolean } }).diagnostics?.runnable === false);
  if (bad || notRunnable || renderer.getContext().isContextLost()) throw new Error('webgl: shader or context failure');
}
