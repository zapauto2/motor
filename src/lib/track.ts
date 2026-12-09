'use client';

declare global {
  interface Window {
    ym?: (id: number, method: string, ...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/**
 * Цели для рекламы и аналитики:
 * call — клик по телефону, whatsapp / telegram — по мессенджеру,
 * lead_callback / lead_vin — отправленная форма, search — поиск.
 */
export function track(goal: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const ids = (process.env.NEXT_PUBLIC_YM_ID || '114972794,114973376').split(/[\s,]+/).map(Number).filter(Boolean);
  try {
    if (window.ym) for (const id of ids) window.ym(id, 'reachGoal', goal, params);
    window.dataLayer?.push({ event: goal, ...params });
  } catch {
    /* аналитика не должна ломать сайт */
  }
}
