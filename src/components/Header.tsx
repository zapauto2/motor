import Link from 'next/link';
import { site, telHref } from '@/lib/site';
import { PhoneIcon } from './Icons';
import { TrackLink } from './TrackLink';

export function Header() {
  return (
    <header className="header">
      <div className="container header-in">
        <Link href="/" className="logo" aria-label="На главную">
          {site.name.replace(/\.$/, '')}
          <span>.</span>
        </Link>
        <nav className="nav" aria-label="Разделы">
          <Link href="/#catalog">Каталог</Link>
          <Link href="/#vin">Подбор по VIN</Link>
          <Link href="/#delivery">Как мы привозим</Link>
          <Link href="/#faq">Вопросы</Link>
        </nav>
        <div className="header-contact">
          <div className="header-phone">
            <TrackLink goal="call" href={telHref}>
              {site.phoneDisplay}
            </TrackLink>
            <span>{site.hours}</span>
          </div>
          <TrackLink goal="call" href={telHref} aria-label="Позвонить" className="icon-btn primary">
            <PhoneIcon />
          </TrackLink>
        </div>
      </div>
    </header>
  );
}
