'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { track } from '@/lib/track';
import { SearchIcon } from './Icons';

const HINTS = ['M272', 'OM642', '2GR‑FE', 'W211', 'RX 350'];

/** Поиск на первом экране: передаёт запрос в каталог через адрес страницы */
export function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');

  function go(query: string) {
    const v = query.trim();
    if (v) track('search', { q: v, from: 'hero' });
    router.push(v ? `/?q=${encodeURIComponent(v)}#catalog` : '/#catalog', { scroll: false });
    requestAnimationFrame(() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(q);
  }

  return (
    <>
      <form className="hero-search" role="search" onSubmit={onSubmit}>
        <label htmlFor="hero-q" className="sr-only">
          Поиск двигателя
        </label>
        <input
          id="hero-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Код мотора, OEM или модель авто"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit" className="btn btn-primary">
          <SearchIcon /> <span>Найти</span>
        </button>
      </form>
      <div className="hero-hints">
        <span style={{ alignSelf: 'center' }}>Например:</span>
        {HINTS.map((h) => (
          <button key={h} type="button" onClick={() => go(h.replace('‑', '-'))}>
            {h}
          </button>
        ))}
      </div>
    </>
  );
}
