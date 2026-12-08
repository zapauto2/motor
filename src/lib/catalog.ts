import 'server-only';
import snapshot from '../../data/engines.json';
import overridesJson from '../../data/overrides.json';
import { parseFeed, type Engine } from './feed';
import { site } from './site';

/**
 * Источник каталога.
 * 1. Если задан FEED_URL — скачиваем фид и держим результат в памяти FEED_TTL секунд (по умолчанию час).
 * 2. Если фид недоступен или не задан — отдаём снимок data/engines.json (обновляется `npm run feed:snapshot`).
 */

const TTL = (Number(process.env.FEED_TTL) || 3600) * 1000;
const TIMEOUT = 25_000;

let cache: { at: number; data: Engine[] } | null = null;
let inflight: Promise<Engine[]> | null = null;

async function loadFeed(url: string): Promise<Engine[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctrl.signal });
    if (!res.ok) throw new Error(`feed status ${res.status}`);
    const engines = parseFeed(await res.text());
    if (!engines.length) throw new Error('в фиде нет двигателей');
    return engines;
  } finally {
    clearTimeout(timer);
  }
}

export async function getEngines(): Promise<Engine[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;
  const url = process.env.FEED_URL;
  if (!url) return snapshot as Engine[];
  inflight ??= loadFeed(url)
    .then((data) => {
      cache = { at: Date.now(), data };
      return data;
    })
    .catch((err) => {
      console.error('[catalog] фид недоступен, используем снимок:', err instanceof Error ? err.message : err);
      return cache?.data ?? (snapshot as Engine[]);
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Сбросить кэш (вызывается из /api/revalidate) */
export function dropCatalogCache() {
  cache = null;
}

export async function getEngine(slug: string): Promise<Engine | undefined> {
  const all = await getEngines();
  return all.find((e) => e.slug === slug) ?? all.find((e) => e.sku === slug);
}

export function isNew(e: Engine) {
  return e.rank < site.newCount;
}

/** Похожие: тот же код двигателя → та же модель → та же марка и объём */
export function similarEngines(all: Engine[], e: Engine, limit = 4): Engine[] {
  const base = e.code.split('.')[0];
  const score = (x: Engine) =>
    (e.code && x.code === e.code ? 8 : 0) +
    (base && x.code.split('.')[0] === base ? 4 : 0) +
    (x.model === e.model ? 3 : 0) +
    (x.volume && x.volume === e.volume ? 2 : 0) +
    (x.fuel === e.fuel ? 1 : 0);
  return all
    .filter((x) => x.sku !== e.sku && x.brand === e.brand)
    .map((x) => ({ x, s: score(x) }))
    .filter(({ s }) => s >= 3)
    .sort((a, b) => b.s - a.s || a.x.rank - b.x.rank)
    .slice(0, limit)
    .map(({ x }) => x);
}

export interface Override {
  extraText?: string[];
  extraSpecs?: { k: string; v: string }[];
  fitsPrimary?: { m: string; g: string }[];
  fitsNote?: string;
}

export function getOverride(sku: string): Override | undefined {
  return (overridesJson as Record<string, Override>)[sku];
}
