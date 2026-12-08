'use client';

import type { AnchorHTMLAttributes } from 'react';
import { track } from '@/lib/track';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { goal: string; goalParams?: Record<string, unknown> };

/** Ссылка, клик по которой отправляется в аналитику как цель (звонок, мессенджер) */
export function TrackLink({ goal, goalParams, onClick, ...rest }: Props) {
  const external = typeof rest.href === 'string' && /^https?:/.test(rest.href);
  return (
    <a
      {...rest}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={(e) => {
        track(goal, goalParams);
        onClick?.(e);
      }}
    />
  );
}
