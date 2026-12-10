import '@fontsource-variable/onest';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { MetrikaBody, MetrikaHead } from '@/components/Metrika';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: 'Контрактные двигатели Mercedes‑Benz, Toyota, Lexus, Chevrolet — в наличии',
    template: `%s | ${site.name}`,
  },
  description:
    'Контрактные двигатели для Mercedes‑Benz, Toyota, Lexus и Chevrolet в наличии. Подбор по коду, OEM и VIN, гарантия 14 дней на установку и проверку, фото и видео каждого мотора.',
  openGraph: { type: 'website', locale: 'ru_RU', siteName: site.name, images: ['/video/hero-desktop.jpg'] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <MetrikaHead />
      </head>
      <body>
        {children}
        <MetrikaBody />
      </body>
    </html>
  );
}
