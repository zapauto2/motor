// Открывает сайт в настоящем браузере и показывает запросы в Яндекс Метрику, ответы и работу Вебвизора
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch({ args: ['--disable-blink-features=AutomationControlled'] });
  const ctx = await b.newContext({ locale: 'ru-RU', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', viewport: { width: 1366, height: 800 } });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => undefined }));
  const p = await ctx.newPage();
  // MODE=generic — проверить вариант с общим tag.js (без ?id=) для всех счётчиков
  if (process.env.MODE) await p.route(url, async (r) => { const res = await r.fetch(); let t = await res.text(); for (const [a, b2] of JSON.parse(process.env.MODE)) t = t.split(a).join(b2); r.fulfill({ response: res, body: t }); });
  const seen = new Set();
  p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text().slice(0, 200)));
  p.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 200)));
  p.on('requestfailed', (r) => r.url().includes('yandex') && console.log('FAILED', r.url().slice(0, 140), r.failure()?.errorText));
  p.on('request', (r) => {
    const u = r.url();
    if (!u.includes('mc.yandex')) return;
    const m = u.match(/\/(watch|webvisor|clmap|collect|tag\.js|sync_cookie[^/?]*)\/?(\d+)?/);
    const wv = /wv-type|webvisor/.test(u) ? ' [ВЕБВИЗОР]' : '';
    console.log('→', r.method(), m ? m[1] + ' ' + (m[2] || '') : u.slice(0, 80), 'body', (r.postDataBuffer() || []).length, wv);
  });
  p.on('response', async (r) => {
    const u = r.url();
    if (!u.includes('mc.yandex')) return;
    console.log('←', r.status(), u.slice(0, 110));
    const w = u.match(/\/watch\/(\d+)/); if (w) seen.add(w[1]);
    if (/\/watch\/\d+/.test(u) && !/wv-type/.test(u)) {
      try { const t = await r.text(); const s = t.match(/"webvisor":\{[^}]*\}/); if (s) console.log('   настройки', u.match(/watch\/(\d+)/)[1], s[0]); } catch {}
    }
  });
  const resp = await p.goto(url, { waitUntil: 'networkidle' });
  const h = resp.headers();
  console.log('page', resp.status(), 'CSP:', h['content-security-policy'] || '-', 'X-Frame:', h['x-frame-options'] || '-');
  await p.waitForTimeout(4000);
  console.log('counters:', await p.evaluate(() => (window.Ya && window.Ya._metrika && Object.keys(window.Ya._metrika.counters || {})) || 'none'));
  // ведём себя как человек: двигаем мышь, листаем, кликаем
  for (let i = 0; i < 12; i++) { await p.mouse.move(100 + i * 80, 200 + (i % 4) * 90, { steps: 8 }); await p.mouse.wheel(0, 500); await p.waitForTimeout(700); }
  await p.waitForTimeout(15000);
  const link = await p.$('a[href^="/engine/"]');
  if (link) { await link.click(); await p.waitForURL(/engine/); console.log('navigated', p.url()); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(800); } await p.waitForTimeout(15000); }
  console.log('ИТОГ: хиты ушли в счётчики', [...seen].join(', ') || 'нет');
  await ctx.close(); await b.close();
})();
