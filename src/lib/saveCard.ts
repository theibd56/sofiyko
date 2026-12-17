import type { Certificate } from './vault';
import { loadImage } from '../scenes/types';

/** Рисует карточку сертификата в PNG вручную через Canvas 2D. */
export async function renderCard(cert: Certificate): Promise<Blob> {
  const W = 1080, H = 1400, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16100b'; g.fillRect(0, 0, W, H);
  const x = 90, y = 120, w = W - 180, h = 640, r = 44;
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#f6dc97'); grad.addColorStop(0.45, '#e3b45c'); grad.addColorStop(1, '#b27a2c');
  g.fillStyle = grad;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)';
  g.beginPath(); g.ellipse(x + w * 0.25, y + 40, w * 0.5, 120, -0.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a2208';
  g.font = '600 64px "Cormorant Garamond", Georgia, serif';
  g.fillText('Золотое яблоко', x + 60, y + 130);
  g.font = '600 120px "Cormorant Garamond", Georgia, serif';
  g.fillText(`${cert.amount.toLocaleString('ru-RU')} ₽`, x + 60, y + 290);
  g.font = '500 34px Inter, sans-serif';
  g.globalAlpha = 0.75; g.fillText('НОМЕР', x + 60, y + 410); g.fillText('PIN', x + 60, y + 530); g.globalAlpha = 1;
  g.font = '600 56px Inter, sans-serif';
  g.fillText(cert.number, x + 60, y + 470);
  g.fillText(cert.pin, x + 60, y + 590);
  if (cert.barcode) {
    try {
      const img = await loadImage(cert.barcode);
      const bw = W - 260, bh = Math.min(420, (bw * img.height) / img.width);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(130 - 30, 820 - 30, bw + 60, bh + 60, 24); g.fill();
      g.drawImage(img, 130, 820, bw, bh);
    } catch { /* без штрихкода */ }
  }
  g.fillStyle = 'rgba(246,236,223,.6)'; g.font = 'italic 44px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center';
  g.fillText('С Новым годом!', W / 2, H - 70);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
}

/**
 * Делится готовой картинкой. Blob рисуется заранее (renderCard при показе карточки):
 * iOS открывает меню «Поделиться» только пока жив жест нажатия, поэтому до
 * navigator.share здесь нет ни одного await.
 */
export function saveCard(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      return navigator.share({ files: [file] }).then(
        () => 'shared' as const,
        (e: Error) => (e?.name === 'AbortError' ? 'shared' as const : download(blob, filename)),
      );
    }
    return Promise.resolve(download(blob, filename));
  } catch {
    return Promise.resolve('failed');
  }
}

function download(blob: Blob, filename: string): 'downloaded' | 'failed' {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
