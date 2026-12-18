/**
 * Стартовый файл для хостингов с панелью «Проект Node.js» (hoster.by, cPanel/Passenger и т. п.).
 * Перед запуском нужна сборка: npm ci && npm run build (в готовом архиве для хостинга она уже сделана).
 * Хостинг передаёт либо порт (PORT=3000), либо путь к сокет-файлу (PORT=/…/app.sock или SOCKET=…) — поддерживаются оба.
 */

const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

process.env.NODE_ENV = 'production';
process.chdir(__dirname);

// Настройки с сервера (.env в папке сайта): LEAD_EMAIL, TELEGRAM_BOT_TOKEN и т. п. Переменные панели важнее.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {}

const raw = process.env.SOCKET || process.env.SOCKET_PATH || process.env.PORT || '3000';
const target = /^\d+$/.test(raw) ? Number(raw) : raw;

// В архиве для хостинга лежит автономная сборка Next.js — запускаем её, иначе обычный next
const standalone = fs.existsSync(path.join(__dirname, '.next', 'required-server-files.json')) && !fs.existsSync(path.join(__dirname, 'node_modules', 'typescript'));
const next = require('next');
const conf = standalone ? require('./.next/required-server-files.json').config : undefined;
if (conf) process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(conf);
const app = next({ dev: false, dir: __dirname, conf });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  if (typeof target === 'string' && fs.existsSync(target)) fs.unlinkSync(target);
  const server = createServer((req, res) => handle(req, res));
  server.listen(target, () => {
    if (typeof target === 'string') fs.chmodSync(target, 0o666);
    console.log(`> Сайт запущен: ${target}`);
  });
});
