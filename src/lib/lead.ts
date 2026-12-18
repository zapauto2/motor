import 'server-only';
import { spawn } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

export type LeadType = 'callback' | 'vin' | 'question';

export interface Lead {
  type: LeadType;
  phone: string;
  name?: string;
  vin?: string;
  comment?: string;
  engine?: string;
  page?: string;
}

const TYPES: LeadType[] = ['callback', 'vin', 'question'];

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** Проверяет и нормализует данные формы. Возвращает текст ошибки или заявку. */
export function validateLead(body: unknown): { error: string } | { lead: Lead } {
  if (!body || typeof body !== 'object') return { error: 'Пустая заявка' };
  const b = body as Record<string, unknown>;
  const type = TYPES.includes(b.type as LeadType) ? (b.type as LeadType) : 'callback';
  const phoneRaw = clip(b.phone, 40);
  const digits = phoneRaw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return { error: 'Проверьте номер телефона' };
  const vin = clip(b.vin, 40).toUpperCase().replace(/\s+/g, '');
  // VIN не обязателен: если клиент оставил только телефон — заявку всё равно принимаем и перезваниваем
  return {
    lead: {
      type,
      phone: (phoneRaw.trim().startsWith('+') ? '+' : '') + digits,
      name: clip(b.name, 80) || undefined,
      vin: vin || undefined,
      comment: clip(b.comment, 1000) || undefined,
      engine: clip(b.engine, 200) || undefined,
      page: clip(b.page, 300) || undefined,
    },
  };
}

const TITLES: Record<LeadType, string> = {
  callback: '📞 Заявка на обратный звонок',
  vin: '🔎 Подбор по VIN',
  question: '✉️ Вопрос с сайта',
};

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

export function leadMessage(l: Lead): string {
  const rows = [
    `<b>${TITLES[l.type]}</b>`,
    `Телефон: ${esc(l.phone)}`,
    l.name && `Имя: ${esc(l.name)}`,
    l.vin && `VIN / кузов: <code>${esc(l.vin)}</code>`,
    l.engine && `Двигатель: ${esc(l.engine)}`,
    l.comment && `Комментарий: ${esc(l.comment)}`,
    l.page && `Страница: ${esc(l.page)}`,
  ];
  return rows.filter(Boolean).join('\n');
}

async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = (process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!token || !chats.length) return false;
  await Promise.all(
    chats.map(async (chat_id) => {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      });
      if (!r.ok) throw new Error(`telegram ${r.status}`);
    }),
  );
  return true;
}

async function sendWebhook(lead: Lead) {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return false;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...lead, createdAt: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`webhook ${r.status}`);
  return true;
}

const SENDMAIL = ['/usr/sbin/sendmail', '/usr/lib/sendmail'].find((p) => existsSync(p));

/** Письмо через sendmail хостинга. Адреса — LEAD_EMAIL (через запятую). */
async function sendEmail(lead: Lead) {
  const to = (process.env.LEAD_EMAIL || '').split(',').map((s) => s.trim()).filter((s) => /^[^\s@<>]+@[^\s@<>]+$/.test(s));
  if (!to.length || !SENDMAIL) return false;
  const from = process.env.LEAD_EMAIL_FROM || 'MOTOR <noreply@motor.automerc.by>';
  const b64 = (t: string) => `=?UTF-8?B?${Buffer.from(t).toString('base64')}?=`;
  const plain = leadMessage(lead).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const subject = `${TITLES[lead.type].replace(/^\S+\s/, '')}: ${lead.phone}${lead.engine ? ' — ' + lead.engine : ''}`.replace(/[\r\n]+/g, ' ');
  const msg = [
    `To: ${to.join(', ')}`,
    `From: ${from}`,
    `Subject: ${b64(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(`${plain}\n\nВремя: ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })} (МСК)\n`).toString('base64').replace(/.{76}/g, '$&\n'),
  ].join('\n');
  await new Promise<void>((resolve, reject) => {
    const p = spawn(SENDMAIL, ['-t', '-i'], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`sendmail ${code} ${err.slice(0, 200)}`))));
    p.stdin.end(msg);
  });
  return true;
}

/** Каждая заявка дописывается в leads.jsonl в папке сайта — не теряется при ротации логов */
async function saveLead(lead: Lead) {
  await appendFile(path.join(process.cwd(), 'leads.jsonl'), JSON.stringify({ ...lead, at: new Date().toISOString() }) + '\n', { mode: 0o600 });
  return false; // сохранение в файл не считается доставкой менеджеру
}

/** Доставляет заявку во все настроенные каналы. Бросает ошибку, только если ни один канал не сработал. */
export async function deliverLead(lead: Lead): Promise<void> {
  const text = leadMessage(lead);
  const results = await Promise.allSettled([sendTelegram(text), sendWebhook(lead), sendEmail(lead), saveLead(lead)]);
  const delivered = results.some((r) => r.status === 'fulfilled' && r.value);
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.error('[lead] канал не сработал:', (r as PromiseRejectedResult).reason));
  // Заявка всегда пишется в лог сервера, чтобы не потеряться даже без настроенных каналов
  console.log('[lead]', JSON.stringify({ ...lead, at: new Date().toISOString() }));
  if (!delivered && failed.length) throw new Error('Не удалось доставить заявку');
}

/* Простое ограничение частоты: не больше 5 заявок за 10 минут с одного IP */
const hits = new Map<string, number[]>();
export function rateLimited(ip: string, max = 5, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k);
  return list.length > max;
}
