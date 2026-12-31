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
