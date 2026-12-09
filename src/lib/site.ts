/** Настройки сайта. Всё, что зависит от бизнеса, задаётся переменными окружения (см. .env.example). */

// Пустая переменная (например, не заполненная в GitHub) считается незаданной
const env = (k: string, d = '') => (process.env[k] || d).trim();

const phone = env('NEXT_PUBLIC_PHONE', '+79206172888');

export const site = {
  name: env('NEXT_PUBLIC_SITE_NAME', 'МОТОР.'),
  url: env('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000').replace(/\/$/, ''),
  /** Номер для ссылок tel: — только цифры и «+» */
  phone,
  /** Номер для показа людям */
  phoneDisplay: env('NEXT_PUBLIC_PHONE_DISPLAY', '+7 (920) 617‑28‑88'),
  hours: env('NEXT_PUBLIC_WORK_HOURS', 'Ежедневно 9:00–21:00'),
  address: env('NEXT_PUBLIC_ADDRESS', ''),
  /** Номер WhatsApp только цифрами, например 79991234567. Пусто — кнопка скрыта. */
  whatsapp: env('NEXT_PUBLIC_WHATSAPP_NUMBER', phone).replace(/\D/g, ''),
  /** Ник в Telegram без @. Пусто — кнопка скрыта. */
  telegram: env('NEXT_PUBLIC_TELEGRAM_CONTACT', phone).replace(/^@/, ''),
  /** Счётчики Яндекс Метрики (через запятую) */
  metrikaIds: env('NEXT_PUBLIC_YM_ID', '114972794,114973376')
    .split(/[\s,]+/)
    .filter((x) => /^\d+$/.test(x)),
  /** Сколько свежих позиций фида помечать «Новинка» */
  newCount: Number(env('NEW_COUNT', '12')) || 12,
  /** Оператор персональных данных для политики конфиденциальности */
  legalName: env('NEXT_PUBLIC_LEGAL_NAME', '[Наименование продавца]'),
  legalEmail: env('NEXT_PUBLIC_LEGAL_EMAIL', '[email для обращений]'),
};

export const telHref = `tel:${site.phone}`;

export function whatsappHref(text?: string): string | null {
  if (!site.whatsapp) return null;
  return `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function telegramHref(text?: string): string | null {
  if (!site.telegram) return null;
  // Номер телефона → t.me/+7…, ник → t.me/nick. Текст подставляется в поле сообщения (?text=)
  const isPhone = /^\+?[\d\s()-]+$/.test(site.telegram);
  const target = isPhone ? `+${site.telegram.replace(/\D/g, '')}` : site.telegram;
  return `https://t.me/${target}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function formatPrice(n: number): string {
  return n.toLocaleString('ru-RU').replace(/ /g, ' ') + ' ₽';
}

export function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return few;
  return many;
}
