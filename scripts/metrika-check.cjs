// Открывает сайт в настоящем браузере и показывает запросы в Яндекс Метрику и ответы на них
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ locale: 'ru-RU' });
  p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text().slice(0, 200)));
  p.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 200)));
  p.on('requestfailed', (r) => r.url().includes('yandex') && console.log('FAILED', r.url().slice(0, 120), r.failure()?.errorText));
  p.on('response', async (r) => {
    const u = r.url();
    if (u.includes('mc.yandex') || u.includes('metrika')) console.log(r.status(), u.slice(0, 160));
  });
  const resp = await p.goto(url, { waitUntil: 'networkidle' });
  const h = resp.headers();
  console.log('page', resp.status(), 'CSP:', h['content-security-policy'] || '-', 'X-Frame:', h['x-frame-options'] || '-');
  await p.waitForTimeout(6000);
  console.log('ym type:', await p.evaluate(() => typeof window.ym), 'Ya:', await p.evaluate(() => typeof window.Ya));
  console.log('counters:', await p.evaluate(() => (window.Ya && window.Ya._metrika && Object.keys(window.Ya._metrika.counters || {})) || 'none'));
  const link = await p.$('a[href^="/engine/"]');
  if (link) { await link.click(); await p.waitForURL(/engine/); await p.waitForTimeout(5000); console.log('navigated', p.url()); }
  await b.close();
})();
