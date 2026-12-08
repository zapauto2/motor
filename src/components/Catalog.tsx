'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Card } from '@/lib/card';
import { BRANDS, DRIVE_NAME, FUEL_NAME, type Brand, type Drive, type Fuel } from '@/lib/feed';
import { plural, telHref } from '@/lib/site';
import { track } from '@/lib/track';
import { EngineCard } from './EngineCard';
import { SearchIcon } from './Icons';
import { TrackLink } from './TrackLink';

const PAGE = 12;
type Sort = 'new' | 'asc' | 'desc';
const SORT_LABEL: Record<Sort, string> = { new: 'Сначала новые', asc: 'Сначала дешевле', desc: 'Сначала дороже' };
const NEXT_SORT: Record<Sort, Sort> = { new: 'asc', asc: 'desc', desc: 'new' };

const BRAND_ORDER: Brand[] = ['mb', 'toyota', 'lexus', 'chevrolet'];

/** Нормализация для поиска: «2GR‑FE», «2gr fe», «2GRFE» совпадают */
const compact = (s: string) => s.toLowerCase().replace(/[\s.\-‑_/]+/g, '');

interface Filters {
  q: string;
  brand: Brand | '';
  model: string;
  fuel: Fuel;
  drive: Drive;
  sort: Sort;
}

function readParams(sp: URLSearchParams): Filters {
  const brand = sp.get('brand') as Brand | null;
  const sort = sp.get('sort') as Sort | null;
  return {
    q: sp.get('q') ?? '',
    brand: brand && brand in BRANDS ? brand : '',
    model: sp.get('model') ?? '',
    fuel: (['petrol', 'diesel', 'hybrid'].includes(sp.get('fuel') ?? '') ? sp.get('fuel') : '') as Fuel,
    drive: (['fwd', 'rwd', 'awd'].includes(sp.get('drive') ?? '') ? sp.get('drive') : '') as Drive,
    sort: sort && sort in SORT_LABEL ? sort : 'new',
  };
}

export function Catalog({ cards }: { cards: Card[] }) {
  const sp = useSearchParams();
  const [f, setF] = useState<Filters>(() => readParams(new URLSearchParams(sp.toString())));
  const [limit, setLimit] = useState(PAGE);
  const lastQ = useRef(f.q);

  // Запрос из поиска на первом экране приходит через адрес страницы
  useEffect(() => {
    const q = sp.get('q') ?? '';
    if (q !== lastQ.current) {
      lastQ.current = q;
      setF((p) => ({ ...p, q, brand: '', model: '', fuel: '', drive: '' }));
      setLimit(PAGE);
    }
  }, [sp]);

  // Фильтры пишутся в адрес — ссылкой с фильтрами можно поделиться или поставить её в рекламу
  useEffect(() => {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.brand) p.set('brand', f.brand);
    if (f.model) p.set('model', f.model);
    if (f.fuel) p.set('fuel', f.fuel);
    if (f.drive) p.set('drive', f.drive);
    if (f.sort !== 'new') p.set('sort', f.sort);
    const qs = p.toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      lastQ.current = f.q;
      window.history.replaceState(window.history.state, '', url);
    }
  }, [f]);

  const index = useMemo(() => cards.map((c) => ({ c, s: c.search, k: compact(c.search) })), [cards]);

  const set = (patch: Partial<Filters>) => {
    setF((p) => ({ ...p, ...patch }));
    setLimit(PAGE);
  };

  const byQuery = useMemo(() => {
    const tokens = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return cards;
    return index.filter(({ s, k }) => tokens.every((t) => s.includes(t) || k.includes(compact(t)))).map(({ c }) => c);
  }, [index, cards, f.q]);

  const brandCounts = useMemo(() => {
    const m: Partial<Record<Brand, number>> = {};
    for (const c of byQuery) m[c.brand] = (m[c.brand] ?? 0) + 1;
    return m;
  }, [byQuery]);

  const inBrand = useMemo(() => byQuery.filter((c) => !f.brand || c.brand === f.brand), [byQuery, f.brand]);

  const models = useMemo(() => {
    if (!f.brand) return [];
    const m = new Map<string, number>();
    for (const c of inBrand) if (c.model) m.set(c.model, (m.get(c.model) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
  }, [inBrand, f.brand]);

  const inModel = useMemo(() => inBrand.filter((c) => !f.model || c.model === f.model), [inBrand, f.model]);

  const fuelOpts = useMemo(() => {
    const present = new Set(inModel.map((c) => c.fuel));
    return (['petrol', 'diesel', 'hybrid'] as const).filter((x) => present.has(x) || f.fuel === x);
  }, [inModel, f.fuel]);

  const driveOpts = useMemo(() => {
    const present = new Set(inModel.map((c) => c.drive));
    return (['fwd', 'rwd', 'awd'] as const).filter((x) => present.has(x) || f.drive === x);
  }, [inModel, f.drive]);

  const items = useMemo(() => {
    const list = inModel.filter((c) => (!f.fuel || c.fuel === f.fuel) && (!f.drive || c.drive === f.drive));
    const cmp: Record<Sort, (a: Card, b: Card) => number> = {
      new: (a, b) => a.rank - b.rank,
      asc: (a, b) => a.price - b.price,
      desc: (a, b) => b.price - a.price,
    };
    return [...list].sort(cmp[f.sort]);
  }, [inModel, f.fuel, f.drive, f.sort]);

  const shown = items.slice(0, limit);
  const rest = items.length - shown.length;
  const n = items.length;
  const hasFilters = !!(f.q || f.brand || f.model || f.fuel || f.drive);

  return (
    <>
      <div className="search-field">
        <SearchIcon />
        <label htmlFor="catalog-q" className="sr-only">
          Поиск по каталогу
        </label>
        <input
          id="catalog-q"
          type="search"
          value={f.q}
          onChange={(e) => set({ q: e.target.value })}
          onBlur={() => f.q && track('search', { q: f.q, from: 'catalog' })}
          placeholder="Код мотора, OEM, артикул или модель авто"
          autoComplete="off"
          enterKeyHint="search"
        />
        {f.q && (
          <button type="button" className="search-clear" aria-label="Очистить поиск" onClick={() => set({ q: '' })}>
            ×
          </button>
        )}
      </div>

      <div className="label">Марка автомобиля</div>
      <div className="brands">
        {BRAND_ORDER.map((b) => (
          <button
            key={b}
            type="button"
            className="tile"
            aria-pressed={f.brand === b}
            onClick={() => set({ brand: f.brand === b ? '' : b, model: '' })}
          >
            <span className="tile-badge">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brands/${b}.png`} alt="" width={36} height={36} />
            </span>
            <span className="tile-txt">
              <span className="tile-name"><span className="full">{BRANDS[b].name}</span><span className="short">{BRANDS[b].short}</span></span>
              <span className="tile-count">{brandCounts[b] ?? 0} в наличии</span>
            </span>
          </button>
        ))}
      </div>

      {models.length > 1 && (
        <div className="chips" role="group" aria-label="Модель">
          <button type="button" className="chip" aria-pressed={!f.model} onClick={() => set({ model: '' })}>
            Все модели
          </button>
          {models.map(([m, count]) => (
            <button key={m} type="button" className="chip" aria-pressed={f.model === m} onClick={() => set({ model: f.model === m ? '' : m })}>
              {m} <small>{count}</small>
            </button>
          ))}
        </div>
      )}

      <div className="filters-row">
        <div>
          <div className="label">Топливо</div>
          <div className="segs" role="group" aria-label="Топливо">
            <button type="button" aria-pressed={!f.fuel} onClick={() => set({ fuel: '' })}>
              Любое
            </button>
            {fuelOpts.map((x) => (
              <button key={x} type="button" aria-pressed={f.fuel === x} onClick={() => set({ fuel: x })}>
                {FUEL_NAME[x]}
              </button>
            ))}
          </div>
        </div>
        {driveOpts.length > 0 && (
          <div>
            <div className="label">Привод автомобиля‑донора</div>
            <div className="segs" role="group" aria-label="Привод">
              <button type="button" aria-pressed={!f.drive} onClick={() => set({ drive: '' })}>
                Любой
              </button>
              {driveOpts.map((x) => (
                <button key={x} type="button" aria-pressed={f.drive === x} onClick={() => set({ drive: x })}>
                  {DRIVE_NAME[x]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="catalog-head" id="catalog-list">
        <div className="catalog-count" aria-live="polite">
          {n} {plural(n, 'двигатель', 'двигателя', 'двигателей')}
        </div>
        <div className="catalog-actions">
          {hasFilters && (
            <button
              type="button"
              className="link-btn"
              onClick={() => set({ q: '', brand: '', model: '', fuel: '', drive: '' })}
            >
              Сбросить фильтры
            </button>
          )}
          <button type="button" className="sort-btn" onClick={() => set({ sort: NEXT_SORT[f.sort] })}>
            <span className="sort-key">Сортировка </span>
            <b>{SORT_LABEL[f.sort]}</b> ↕
          </button>
        </div>
      </div>

      {n === 0 ? (
        <div className="empty">
          <b>Такого мотора сейчас нет в наличии</b>
          <p>Позвоните или оставьте VIN — найдём и привезём под заказ.</p>
          <div className="actions">
            <TrackLink goal="call" goalParams={{ from: 'empty' }} href={telHref} className="btn btn-primary">
              Позвонить
            </TrackLink>
            <a href="#vin" className="btn btn-outline">
              Подбор по VIN
            </a>
          </div>
        </div>
      ) : (
        <div className="grid">
          {shown.map((c, i) => (
            <EngineCard key={c.slug} e={c} priority={i < 4} />
          ))}
        </div>
      )}

      {n > 0 && f.brand && f.brand !== 'mb' && (
        <div className="order-note">
          <span>
            Нужен другой мотор <b>{BRANDS[f.brand as keyof typeof BRANDS]?.short}</b>? Привезём под заказ из США — пришлите VIN.
          </span>
          <a href="#vin" className="btn btn-outline">
            Подбор по VIN
          </a>
        </div>
      )}

      {rest > 0 && (
        <div className="more-wrap">
          <button type="button" className="btn btn-outline" onClick={() => setLimit((l) => l + PAGE)}>
            Показать ещё {Math.min(PAGE, rest)} из {rest}
          </button>
        </div>
      )}
    </>
  );
}
