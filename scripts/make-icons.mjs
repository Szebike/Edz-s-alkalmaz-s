// PNG ikonok előállítása a favicon.svg-ből.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const svg = readFileSync('public/favicon.svg', 'utf8');
const square = svg.replace(' rx="112"', '');
const maskable = square.replace('<g id="m">', '<g id="m" transform="translate(51 51) scale(.8)">');
const out = (s, size, file) => sharp(Buffer.from(s), { density: 144 }).resize(size, size).png().toFile(`public/${file}`);
await Promise.all([
  out(svg, 192, 'icon-192.png'), out(svg, 512, 'icon-512.png'),
  out(maskable, 512, 'icon-maskable-512.png'), out(square, 180, 'apple-touch-icon.png'),
]);

// Android: az indítóikon előtere átlátszó, a hátteret az ic_launcher_background szín adja.
const front = square.replace(/<rect width="512"[^>]*>/, '').replace('<g id="m">', '<g id="m" transform="translate(118 118) scale(.54)">');
const dpi = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
await Promise.all(Object.entries(dpi).map(([d, size]) => sharp(Buffer.from(front), { density: 144 }).resize(size, size).png().toFile(`android/app/src/main/res/mipmap-${d}/ic_launcher_foreground.png`)));
