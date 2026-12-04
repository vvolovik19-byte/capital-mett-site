// Скачивает фото из scripts/photos.json в public/ и ужимает их в webp.
// Уже скачанные файлы пропускает — чтобы обновить фото, удалите файл и запустите снова.
// Запуск: npm i --no-save sharp && node scripts/fetch-photos.mjs
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname;
const { photos } = JSON.parse(readFileSync(join(root, 'scripts/photos.json'), 'utf8'));
let added = 0;
let failed = 0;
for (const p of photos) {
  const out = join(root, 'public', p.out);
  if (existsSync(out)) continue;
  try {
    const res = await fetch(p.url, { headers: { 'User-Agent': 'Mozilla/5.0 (capital-mett site build)' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    mkdirSync(dirname(out), { recursive: true });
    const info = await sharp(buf).rotate().resize({ width: p.width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
    console.log(`+ ${p.out} ${info.width}×${info.height}, ${Math.round(info.size / 1024)} КБ`);
    added++;
  } catch (e) {
    console.error(`! ${p.out}: ${e.message} (${p.url})`);
    failed++;
  }
}
console.log(`Готово: добавлено ${added}, ошибок ${failed}, всего в списке ${photos.length}`);
if (failed) process.exitCode = 1;
