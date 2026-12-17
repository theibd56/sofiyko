/** npm run qr -- https://адрес → qr.png 1200×1200 для записки. */
import QRCode from 'qrcode';
import { join } from 'node:path';

const url = process.argv[2];
if (!url || !/^https?:\/\//.test(url)) { console.error('Использование: npm run qr -- https://адрес'); process.exit(1); }
const out = join(import.meta.dirname, '..', 'qr.png');
await QRCode.toFile(out, url, { width: 1200, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#1d140e', light: '#fffaf2' } });
console.log(`qr.png → ${url}`);
