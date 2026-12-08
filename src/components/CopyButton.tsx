'use client';

import { useState } from 'react';
import { CopyIcon } from './Icons';

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <button
        type="button"
        className="copy"
        aria-label={label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          } catch {
            /* буфер обмена недоступен */
          }
        }}
      >
        <CopyIcon />
      </button>
      {done && <span className="copied">Скопировано</span>}
    </>
  );
}
