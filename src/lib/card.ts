import type { Brand, Drive, Engine, Fuel } from './feed';

/** Компактные данные карточки, которые уходят в браузер для фильтрации */
export interface Card {
  slug: string;
  sku: string;
  title: string;
  desc: string;
  brand: Brand;
  model: string;
  fuel: Fuel;
  drive: Drive;
  volume: string;
  oem: string;
  price: number;
  img: string;
  rank: number;
  isNew: boolean;
  /** Строка для поиска: код, OEM, модели, применяемость */
  search: string;
}

const FUEL_RU: Record<string, string> = { petrol: 'бензин', diesel: 'дизель', hybrid: 'гибрид' };

export function engineSubtitle(e: Engine): string {
  return [
    `${e.model} ${e.generation}`.trim(),
    e.year,
    e.volume && `${e.volume} л`,
    FUEL_RU[e.fuel],
  ]
    .filter(Boolean)
    .join(' · ');
}

export function toCard(e: Engine, newCount: number): Card {
  const search = [
    e.title,
    e.sourceTitle,
    e.code,
    e.oemAll.join(' '),
    e.sku,
    e.make,
    e.model,
    e.generation,
    e.donor,
    ...e.compatible.map((c) => `${c.make} ${c.model} ${c.generation}`),
  ]
    .join(' ')
    .toLowerCase();
  return {
    slug: e.slug,
    sku: e.sku,
    title: e.title,
    desc: engineSubtitle(e),
    brand: e.brand,
    model: e.model,
    fuel: e.fuel,
    drive: e.drive,
    volume: e.volume,
    oem: e.oem,
    price: e.price,
    img: e.images[0] ?? '',
    rank: e.rank,
    isNew: e.rank < newCount,
    search,
  };
}
