import Link from 'next/link';
import { site, telHref } from '@/lib/site';

export function Footer() {
  return (
    <footer className="container footer">
      <span>
        © {new Date().getFullYear()} {site.name} Контрактные двигатели
      </span>
      <span>
        {site.address ? `${site.address} · ` : ''}
        <a href={telHref}>{site.phoneDisplay}</a> · <Link href="/privacy">Политика конфиденциальности</Link>
      </span>
    </footer>
  );
}
