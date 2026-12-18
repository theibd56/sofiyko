import type { Certificate } from './vault';
import { loadImage } from '../scenes/types';

/** Рисует карточку сертификата в PNG вручную через Canvas 2D. */
export async function renderCard(cert: Certificate): Promise<Blob> {
  const W = 1080, H = 1400, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16100b'; g.fillRect(0, 0, W, H);
  const x = 90, y = 120, w = W - 180, h = 640, r = 44;
  // карта в стиле «Золотого яблока»: чёрный пластик, золотые буквы
  const base = g.createLinearGradient(x, y, x + w, y + h);
  base.addColorStop(0, '#1b1714'); base.addColorStop(0.6, '#0b0908'); base.addColorStop(1, '#15110d');
  g.fillStyle = base;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.strokeStyle = 'rgba(255,222,150,.25)'; g.lineWidth = 3; g.stroke();
  const gold = g.createLinearGradient(0, y, 0, y + h);
  gold.addColorStop(0, '#fff1c2'); gold.addColorStop(0.5, '#d9a948'); gold.addColorStop(1, '#f3d68c');
  g.fillStyle = gold;
  g.font = '500 34px Inter, sans-serif';
  g.fillText('П О Д А Р О Ч Н А Я   К А Р Т А', x + 60, y + 90);
  g.font = '600 96px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'right';
  g.fillText(`${cert.amount.toLocaleString('ru-RU')} ₽`, x + w - 60, y + 110); g.textAlign = 'left';
  g.font = '500 44px Inter, sans-serif';
  g.fillText('З О Л О Т О Е   Я Б Л О К О', x + 60, y + 230);
  g.font = '500 30px Inter, sans-serif';
  g.globalAlpha = 0.7; g.fillText('НОМЕР', x + 60, y + 380); g.fillText('PIN', x + 60, y + 520); g.globalAlpha = 1;
  g.fillStyle = '#fbe7b4'; g.font = '600 60px Inter, sans-serif';
  g.fillText(cert.number, x + 60, y + 450);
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
