import Link from 'next/link';
import type { Card } from '@/lib/card';
import { FUEL_NAME } from '@/lib/feed';
import { formatPrice, telHref } from '@/lib/site';
import { PhoneIcon } from './Icons';
import { TrackLink } from './TrackLink';

export function EngineCard({ e, priority = false }: { e: Card; priority?: boolean }) {
  return (
    <article className="card">
      <Link href={`/engine/${e.slug}`}>
        <div className="card-img">
          {e.img && (
            // Фото с CDN поставщика — без next/image, чтобы не гонять трафик через сервер
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.img} alt={`Двигатель ${e.title}`} loading={priority ? 'eager' : 'lazy'} decoding="async" />
          )}
          {e.fuel && <span className="badge l">{FUEL_NAME[e.fuel]}</span>}
          {e.isNew && <span className="badge r">Новинка</span>}
        </div>
        <div className="card-body">
          <span className="card-desc clamp2">{e.desc}</span>
          <h3 className="card-title clamp2" style={{ margin: 0 }}>
            {e.title}
          </h3>
          <div className="card-meta">
            <span className="pill">Арт. {e.sku}</span>
            {e.oem && (
              <span>
                OEM <b>{e.oem}</b>
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="card-foot">
        <span className="card-price">{formatPrice(e.price)}</span>
        <TrackLink
          goal="call"
          goalParams={{ sku: e.sku, from: 'card' }}
          href={telHref}
          aria-label={`Позвонить по двигателю ${e.title}`}
          className="icon-btn primary card-call"
        >
          <PhoneIcon />
        </TrackLink>
      </div>
    </article>
  );
}
