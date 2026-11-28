import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';
import { isMysteryBuildAsset } from './mystery-images.mjs';

const root = 'dist/public';
const icons = join(root, 'icons');
await mkdir(icons, { recursive: true });
// Render a small original icon in the app's cathedral black and antique gold.
function crc32(data) {
  let crc = -1;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
}
function chunk(type, data) {
  const header = Buffer.alloc(8); header.writeUInt32BE(data.length); header.write(type, 4);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])));
  return Buffer.concat([header, data, crc]);
}
function icon(size) {
  const pixels = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (x + .5) / size, b = (y + .5) / size;
    let gold = false;
    for (let k = 0; k < 24; k++) {
      const t = k * Math.PI * 2 / 24;
      const dx = a - (.5 + .245 * Math.sin(t)), dy = b - (.42 + .235 * Math.cos(t));
      if (dx*dx+dy*dy < .016*.016) gold = true;
    }
    if ((Math.abs(a-.5)<.013 && b>.655 && b<.825) || (Math.abs(b-.735)<.013 && Math.abs(a-.5)<.062)) gold = true;
    const p = y * (size * 3 + 1) + 1 + x * 3;
    pixels[p] = gold ? 201 : 16; pixels[p+1] = gold ? 164 : 14; pixels[p+2] = gold ? 83 : 12;
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size,4); head[8]=8; head[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
for (const size of [192,512]) await writeFile(join(icons,'rosarium-'+size+'.png'),icon(size));
const names = await readdir(join(root,'assets'));
const mysteryAssets = names.filter(isMysteryBuildAsset);
if (mysteryAssets.length !== 15) throw new Error(`Expected 15 compiled mystery paintings, found ${mysteryAssets.length}`);
const assets = names.filter(n => /\.(?:js|css|woff2?)$/i.test(n) || isMysteryBuildAsset(n)).sort().map(n => '/assets/'+encodeURIComponent(n));
const urls = ['/index.html','/manifest.webmanifest','/icons/rosarium-192.png','/icons/rosarium-512.png',...assets];
const hash = createHash('sha256');
for (const url of urls) hash.update(await readFile(join(root,decodeURIComponent(url.slice(1)))));
const template = await readFile('scripts/sw-template.js','utf8');
hash.update(template);
await writeFile(join(root,'sw.js'),template.replace('/*BUILD_VERSION*/ null',JSON.stringify(hash.digest('hex').slice(0,20))).replace('/*PRECACHE_URLS*/ []',JSON.stringify(urls)));
console.log('PWA generated:',urls.length,'public shell files');
