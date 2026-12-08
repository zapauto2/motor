'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from './Icons';

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const n = images.length;
  if (!n) return <div className="gal" />;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  return (
    <div>
      <div
        className="gal"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i]} alt={`${alt} — фото ${i + 1}`} />
        {n > 1 && (
          <div className="gal-ctrl">
            <span className="gal-counter">
              {i + 1} / {n}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => go(-1)} aria-label="Предыдущее фото">
                <ArrowLeft size={20} />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Следующее фото">
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>
      {n > 1 && (
        <div className="thumbs">
          {images.map((src, k) => (
            <button key={src + k} type="button" aria-current={k === i} aria-label={`Фото ${k + 1}`} onClick={() => setI(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
