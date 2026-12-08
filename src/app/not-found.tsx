import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { site, telHref } from '@/lib/site';

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="container" style={{ padding: '80px var(--pad) 120px' }}>
        <div className="empty">
          <b>Такой страницы нет — возможно, мотор уже продан</b>
          <p>Посмотрите похожие в каталоге или позвоните: {site.phoneDisplay}</p>
          <div className="actions">
            <Link href="/#catalog" className="btn btn-primary">
              В каталог
            </Link>
            <a href={telHref} className="btn btn-outline">
              Позвонить
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
