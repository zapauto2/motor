/**
 * Разбор XML-фида (формат Авито / carrobiz) и нормализация двигателей.
 * Модуль самодостаточный: его используют и сайт, и скрипт scripts/snapshot.ts.
 */
import { XMLParser } from 'fast-xml-parser';

export type Brand = 'mb' | 'toyota' | 'lexus' | 'chevrolet';
export type Fuel = 'petrol' | 'diesel' | 'hybrid' | '';
export type Drive = 'fwd' | 'rwd' | 'awd' | '';

export interface CompatibleCar {
  make: string;
  model: string;
  generation: string;
}

export interface Engine {
  /** Артикул из фида (уникальный) */
  sku: string;
  /** Адрес страницы: /engine/<slug> */
  slug: string;
  /** Короткое название для карточки: «Mercedes‑Benz M254.920» */
  title: string;
  /** Исходный заголовок объявления */
  sourceTitle: string;
  brand: Brand;
  make: string;
  model: string;
  /** Поколение без лет: «X254» */
  generation: string;
  /** Годы поколения: «2022—2026» */
  generationYears: string;
  code: string;
  oem: string;
  oemAll: string[];
  year: string;
  volume: string;
  fuel: Fuel;
  drive: Drive;
  gearbox: string;
  mileage: number | null;
  withoutAttachments: boolean;
  donor: string;
  description: string;
  compatible: CompatibleCar[];
  images: string[];
  videos: string[];
  country: string;
  condition: string;
  price: number;
  /** Позиция в фиде: 0 — самый свежий */
  rank: number;
}

export const BRANDS: Record<Brand, { name: string; short: string }> = {
  mb: { name: 'Mercedes‑Benz', short: 'Mercedes' },
  toyota: { name: 'Toyota', short: 'Toyota' },
  lexus: { name: 'Lexus', short: 'Lexus' },
  chevrolet: { name: 'Chevrolet', short: 'Chevrolet' },
};

export const FUEL_NAME: Record<Exclude<Fuel, ''>, string> = {
  petrol: 'Бензин',
  diesel: 'Дизель',
  hybrid: 'Гибрид',
};

export const DRIVE_NAME: Record<Exclude<Drive, ''>, string> = {
  fwd: 'Передний',
  rwd: 'Задний',
  awd: 'Полный',
};

const MAKE_TO_BRAND: Record<string, Brand> = {
  'mercedes-benz': 'mb',
  mercedes: 'mb',
  toyota: 'toyota',
  lexus: 'lexus',
  chevrolet: 'chevrolet',
};

/* ------------------------------------------------------------------ */
/* Вспомогательные функции                                             */
/* ------------------------------------------------------------------ */

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** HTML → обычный текст с переносами строк */
export function htmlToText(h: string): string {
  return decodeEntities(
    h
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|li|div)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function str(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'object' && '#text' in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)['#text']).trim();
  return String(v).trim();
}

function arr<T>(v: T | T[] | undefined | null): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

/** «X254 (2022—2026)» → { gen: «X254», years: «2022—2026» } */
export function splitYears(s: string): { gen: string; years: string } {
  const m = s.match(/^(.*?)\s*\(([^)]*\d{4}[^)]*)\)\s*$/);
  return m ? { gen: m[1].trim(), years: m[2].trim() } : { gen: s.trim(), years: '' };
}

/**
 * Чистит OEM: в фиде встречаются склеенные повторы («642950642950642»)
 * и списки через запятую. Возвращает список уникальных номеров.
 */
export function cleanOem(oem: string, partNumber = ''): string[] {
  const out: string[] = [];
  const push = (v: string) => {
    const x = v.trim().replace(/^[.\-]+|[.\-]+$/g, '');
    if (x && !out.includes(x)) out.push(x);
  };
  const dePeriod = (v: string): string => {
    const s = v.trim();
    if (/^\d{8,}$/.test(s)) {
      for (let p = 3; p <= s.length / 2; p++) {
        const unit = s.slice(0, p);
        if (unit.repeat(Math.ceil(s.length / p)).startsWith(s)) return unit;
      }
    }
    return s;
  };
  for (const part of `${oem}`.split(/[,;]+/)) if (part.trim()) push(dePeriod(part));
  if (!out.length) {
    for (const part of `${partNumber}`.split(/[,;]+/)) {
      const p = part.trim();
      // «266.920-266920» → «266920»
      const m = p.match(/^(\d{3})\.(\d{3})-\1\2$/);
      push(dePeriod(m ? m[1] + m[2] : p));
    }
  }
  return out;
}

/** Код Mercedes без префикса («254.920») → «M254.920», дизельные 6xx → «OM…» */
export function normalizeCode(code: string, brand: Brand): string {
  let c = code.replace(/\s+/g, '').toUpperCase();
  if (!c) return '';
  if (brand === 'mb' && /^\d{3}(\.\d{3})?$/.test(c)) c = (c[0] === '6' ? 'OM' : 'M') + c;
  if (brand === 'mb' && /^M6\d{2}/.test(c)) c = 'O' + c;
  return c;
}

export function inferFuel(raw: string, code: string, oem: string, brand: Brand): Fuel {
  const r = raw.toLowerCase();
  if (r.includes('дизел')) return 'diesel';
  if (r.includes('гибрид')) return 'hybrid';
  if (r.includes('бензин')) return 'petrol';
  if (brand === 'mb') {
    if (/^OM/.test(code)) return 'diesel';
    if (/^M\d/.test(code)) return 'petrol';
    const d = (oem.match(/\d{3}/) || [''])[0];
    if (d) return d[0] === '6' ? 'diesel' : 'petrol';
  }
  return '';
}

export function slugify(s: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
    о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ы: 'y', э: 'e', ю: 'yu', я: 'ya',
  };
  return s
    .toLowerCase()
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ------------------------------------------------------------------ */
/* Разбор                                                              */
/* ------------------------------------------------------------------ */

type RawAd = Record<string, unknown>;

export function isEngineAd(ad: RawAd): boolean {
  const title = str(ad.Title);
  if (/механизм изменения длины/i.test(title)) return false;
  return str(ad.EngineSparePartType) === 'Двигатель в сборе' || /^двигатель\s/i.test(title);
}

const CODE_PATTERNS = [
  /\b(\d[A-Z]{1,3}-F[A-Z]{1,3})\b/, // 2GR-FE
  /\b((?:OM|M)\s?\d{3}(?:\.\d{3})?)\b/, // M272, OM642.950
  /\b(\d{3}\.\d{3})\b/, // 254.920
  /\b(\d[A-Z]{2,3})\b/, // 1UR
];

export function normalizeAd(ad: RawAd, rank: number): Omit<Engine, 'slug'> | null {
  const make = str(ad.Make);
  const brand = MAKE_TO_BRAND[make.toLowerCase()];
  if (!brand) return null;

  const descHtml = str(ad.Description);
  const li: Record<string, string> = {};
  for (const m of descHtml.matchAll(/<li>\s*<strong>(.*?)<\/strong>\s*:\s*(.*?)<\/li>/gs)) {
    li[decodeEntities(m[1]).trim()] = htmlToText(m[2]);
  }
  const paras = [...descHtml.matchAll(/<p>(.*?)<\/p>/gs)].map((m) => htmlToText(m[1])).filter(Boolean);
  const main = paras[0] || '';
  const sourceTitle = str(ad.Title);

  const engineLi = li['Двигатель'] || '';
  const volM =
    engineLi.match(/(\d\.\d)/) ||
    `${sourceTitle} ${main}`.match(/\b(\d\.\d)\s*(?:л\b|литр|i\b|d\b|бензин|дизель|CDI|турбо)/) ||
    `${sourceTitle} ${main}`.match(/(?:бензин|дизель|гибрид)\s*(\d\.\d)\b/i) ||
    sourceTitle.match(/\b([1-6]\.\d)\b(?!\d)/);
  const kpp = li['Тип КПП'] || '';
  const driveM = `${kpp} ${main}`.match(/(полный|задний|передний) привод/);
  const kmM = main.match(/пробег\s*([\d\s]+)\s*тыс/);

  let code = '';
  for (const p of CODE_PATTERNS) {
    const m = sourceTitle.match(p) || main.match(p);
    if (m) {
      code = m[1].replace(/\s+/g, '');
      break;
    }
  }
  code = normalizeCode(code, brand);

  const oemAll = cleanOem(str(ad.OEM) || li['Номер запчасти'] || '', li['Номер запчасти'] || '');
  const oem = oemAll[0] || '';
  const fuel = inferFuel(`${engineLi} ${main} ${sourceTitle}`, code, oem, brand);
  // Бензиновые моторы Mercedes (серии 1xx/2xx) — это M, а не OM: «OM272» в объявлении — опечатка
  if (brand === 'mb' && fuel === 'petrol' && /^OM[12]\d{2}/.test(code)) code = code.slice(1);

  const model = str(ad.Model);
  const { gen, years } = splitYears(str(ad.Generation));
  const title = code ? `${BRANDS[brand].name} ${code}` : `${BRANDS[brand].name} ${model} ${gen}`.trim();

  const images = arr((ad.Images as RawAd | undefined)?.Image as RawAd | RawAd[] | undefined)
    .map((i) => str(i['@_url']))
    .filter((u) => /^https?:\/\//.test(u));
  const videos = arr(ad.VideoFileURL as unknown).map(str).concat(arr(ad.VideoURL as unknown).map(str)).filter(Boolean);
  const compatible = arr((ad.CompatibleCars as RawAd | undefined)?.CompatibleCar as RawAd | RawAd[]).map((c) => ({
    make: str(c.Make),
    model: str(c.Model),
    generation: str(c.Generation),
  }));

  return {
    sku: str(ad.Id),
    title,
    sourceTitle,
    brand,
    make,
    model,
    generation: gen,
    generationYears: years,
    code,
    oem,
    oemAll,
    year: li['Год'] || '',
    volume: volM ? volM[1] : '',
    fuel,
    drive: driveM ? ({ полный: 'awd', задний: 'rwd', передний: 'fwd' } as const)[driveM[1] as 'полный'] : '',
    gearbox: kpp.split(',')[0].trim(),
    mileage: kmM ? parseInt(kmM[1].replace(/\s/g, ''), 10) : null,
    withoutAttachments: /без навесного/i.test(main),
    donor: li['Авто'] || `${make} ${model} ${gen}`.trim(),
    description: main,
    compatible,
    images,
    videos,
    country: str(ad.CountryExpedition),
    condition: str(ad.Condition),
    price: Math.round(Number(str(ad.Price)) || 0),
    rank,
  };
}

/** Полный цикл: XML-строка → список двигателей (порядок фида = от новых к старым) */
export function parseFeed(xml: string): Engine[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    cdataPropName: false,
    parseTagValue: false,
    trimValues: true,
    isArray: (name) => name === 'Ad' || name === 'Image' || name === 'CompatibleCar',
  });
  const doc = parser.parse(xml) as { Ads?: { Ad?: RawAd[] } };
  const ads = doc.Ads?.Ad ?? [];
  const engines: Omit<Engine, 'slug'>[] = [];
  let rank = 0;
  for (const ad of ads) {
    if (!isEngineAd(ad)) continue;
    const e = normalizeAd(ad, rank);
    if (e && e.sku && e.price > 0) {
      engines.push(e);
      rank++;
    }
  }
  const used = new Set<string>();
  return engines.map((e) => {
    let slug = slugify(`${e.title} ${e.sku}`) || slugify(e.sku) || `engine-${e.rank}`;
    while (used.has(slug)) slug += '-x';
    used.add(slug);
    return { ...e, slug };
  });
}
