'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

/**
 * Next.js переходит между страницами без перезагрузки, и Метрика сама этого не видит.
 * Отправляем просмотр (hit) при каждой смене адреса, кроме первой загрузки — её учитывает init.
 */
export function MetrikaHits({ ids }: { ids: string[] }) {
  const pathname = usePathname();
  const prev = useRef<string | null>(null);

  useEffect(() => {
    // Учитываем только смену страницы: фильтры каталога меняют ?параметры и не должны считаться просмотрами
    const url = window.location.origin + pathname;
    if (prev.current === null) {
      prev.current = url;
      return;
    }
    if (prev.current === url) return;
    const referer = prev.current;
    prev.current = url;
    for (const id of ids) window.ym?.(Number(id), 'hit', window.location.href, { title: document.title, referer });
  }, [pathname, ids]);

  return null;
}
