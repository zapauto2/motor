/**
 * Стартовый файл для хостингов с панелью «Проект Node.js» (hoster.by, cPanel/Passenger и т. п.).
 * Перед запуском нужна сборка: npm ci && npm run build
 * Порт берётся из переменной PORT, которую задаёт хостинг.
 */
const { createServer } = require('node:http');
const next = require('next');

const port = Number(process.env.PORT) || 3000;
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`> Сайт запущен на порту ${port}`);
  });
});
