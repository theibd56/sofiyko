import type { ScreenId } from '../flow/flow';

/**
 * Цвета верха и низа каждого экрана. Safari красит ими области под своими панелями
 * и за «чёлкой»: без этого там видно тёмный фон body (чёрные поля).
 */
export const CHROME: Record<ScreenId, [top: string, bottom: string]> = {
  entry: ['#241211', '#c06a46'],
  opened: ['#0d0907', '#4a3018'],
  stamp: ['#24140f', '#24140f'],
  window: ['#d8d0cc', '#d8d0cc'],
  flight: ['#5f6b92', '#a98a8a'],
  blizzard: ['#14203d', '#9fb0c9'],
  door: ['#1a120e', '#38251a'],
};

export function applyChrome(screen: ScreenId): void {
  const [top, bottom] = CHROME[screen];
  const html = document.documentElement;
  html.style.background = `linear-gradient(${top} 0 50%, ${bottom} 50% 100%) ${top}`;
  // Safari 26 игнорирует theme-color и красит панели по непрозрачному background-color
  // фиксированного элемента у края: это #root, его цвет берётся из этих переменных
  html.style.setProperty('--chrome-top', top);
  html.style.setProperty('--chrome-bottom', bottom);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'theme-color'); document.head.appendChild(meta); }
  meta.setAttribute('content', top);
}
