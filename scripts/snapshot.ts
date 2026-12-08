/**
 * Сохраняет снимок каталога в data/engines.json.
 * Сайт использует его, если фид недоступен, и для сборки страниц.
 *
 *   npm run feed:snapshot                 — скачать фид по FEED_URL
 *   npm run feed:snapshot -- ./feed.xml   — взять локальный файл
 */
import { readFile, writeFile } from 'node:fs/promises';
import { parseFeed } from '../src/lib/feed.ts';

const src = process.argv[2] || process.env.FEED_URL;
if (!src) {
  console.error('Укажите путь к XML или задайте FEED_URL');
  process.exit(1);
}
const xml = /^https?:\/\//.test(src)
  ? await fetch(src).then((r) => {
      if (!r.ok) throw new Error(`Фид ответил ${r.status}`);
      return r.text();
    })
  : await readFile(src, 'utf8');
const engines = parseFeed(xml);
await writeFile(new URL('../data/engines.json', import.meta.url), JSON.stringify(engines, null, 1) + '\n');
console.log(`Сохранено двигателей: ${engines.length}`);
