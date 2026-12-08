'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { track } from '@/lib/track';

type Props = {
  type: 'callback' | 'vin';
  engine?: string;
  submitLabel?: string;
  /** Показывать поле VIN рядом с телефоном */
  withVin?: boolean;
};

export function LeadForm({ type, engine, submitLabel, withVin = type === 'vin' }: Props) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...data, type, engine, page: window.location.href }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || 'Не получилось отправить');
      track(type === 'vin' ? 'lead_vin' : 'lead_callback', { engine });
      setState('ok');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не получилось отправить');
      setState('idle');
    }
  }

  if (state === 'ok') {
    return (
      <div className="form-ok" role="status">
        Заявка принята. Перезвоним в течение 15 минут в рабочее время.
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className={withVin ? 'form-row' : undefined}>
        <label className="field">
          Телефон
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 999 123‑45‑67" required />
        </label>
        {withVin && (
          <label className="field">
            VIN или номер кузова
            <input name="vin" autoCapitalize="characters" spellCheck={false} placeholder="WDD2050421R123456" maxLength={40} />
          </label>
        )}
      </div>
      <label className="hp" aria-hidden="true">
        Сайт
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
        {state === 'sending' ? 'Отправляем…' : submitLabel || (type === 'vin' ? 'Подобрать двигатель' : 'Перезвоните мне')}
      </button>
      <span className="form-note">
        Нажимая кнопку, вы соглашаетесь с <Link href="/privacy">политикой конфиденциальности</Link>.
      </span>
    </form>
  );
}
