import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContactDock } from '@/components/ContactDock';
import { CopyButton } from '@/components/CopyButton';
import { EngineCard } from '@/components/EngineCard';
import { Footer } from '@/components/Footer';
import { Gallery } from '@/components/Gallery';
import { Header } from '@/components/Header';
import { CheckIcon, PhoneIcon, PlayIcon, TelegramIcon, WhatsAppIcon } from '@/components/Icons';
import { LeadForm } from '@/components/LeadForm';
import { TrackLink } from '@/components/TrackLink';
import { toCard } from '@/lib/card';
import { getEngine, getEngines, getOverride, isNew, similarEngines } from '@/lib/catalog';
import { BRANDS, DRIVE_NAME, FUEL_NAME, type Engine } from '@/lib/feed';
import { formatPrice, site, telHref, telegramHref, whatsappHref } from '@/lib/site';

export const revalidate = 3600;

export async function generateStaticParams() {
  const engines = await getEngines();
  return engines.map((e) => ({ slug: e.slug }));
}

type Params = { params: Promise<{ slug: string }> };

function donorLine(e: Engine) {
  return [`${e.make} ${e.model} ${e.generation}`.trim(), e.year, e.volume && `${e.volume} л`].filter(Boolean).join(' · ');
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const e = await getEngine(slug);
  if (!e) return { title: 'Двигатель не найден' };
  const title = `Двигатель ${e.title}${e.model ? ` (${e.model} ${e.generation}${e.year ? `, ${e.year}` : ''})` : ''} — ${formatPrice(e.price)}`;
  const description = `Контрактный двигатель ${e.title}, OEM ${e.oem || '—'}, ${[e.volume && `${e.volume} л`, e.fuel && FUEL_NAME[e.fuel].toLowerCase(), e.mileage && `пробег ${e.mileage} тыс. км`].filter(Boolean).join(', ')}. В наличии, гарантия 14 дней. Фото и видео — звоните.`;
  return {
    title,
    description,
    alternates: { canonical: `/engine/${e.slug}` },
    openGraph: { title, description, images: e.images.slice(0, 1) },
  };
}

export default async function EnginePage({ params }: Params) {
  const { slug } = await params;
  const [e, all] = await Promise.all([getEngine(slug), getEngines()]);
  if (!e) notFound();

  const ov = getOverride(e.sku);
  const brand = BRANDS[e.brand];
  const link = `${site.url}/engine/${e.slug}`;
  const msg = `Здравствуйте! Интересует двигатель ${e.title}, артикул ${e.sku}${e.oem ? `, OEM ${e.oem}` : ''}. ${link}`;
  const wa = whatsappHref(msg);
  const waVideo = whatsappHref(`Здравствуйте! Пришлите, пожалуйста, видео работы двигателя ${e.title}, артикул ${e.sku}. ${link}`);
  const tg = telegramHref(msg);
  const similar = similarEngines(all, e).map((x) => toCard(x, site.newCount));

  const specs: { k: string; v: string }[] = [
    { k: 'Артикул', v: e.sku },
    { k: 'Код двигателя', v: e.code },
    { k: 'OEM номер', v: e.oemAll.join(', ') },
    ...(ov?.extraSpecs ?? []),
    { k: 'Объём', v: e.volume && `${e.volume} л` },
    { k: 'Топливо', v: e.fuel && FUEL_NAME[e.fuel] },
    { k: 'Год выпуска', v: e.year },
    { k: 'Пробег', v: e.mileage ? `${e.mileage} тыс. км` : '' },
    { k: 'Автомобиль‑донор', v: [e.donor, e.drive && `${DRIVE_NAME[e.drive].toLowerCase()} привод`, e.gearbox].filter(Boolean).join(', ') },
    { k: 'Страна', v: e.country },
  ].filter((s) => s.v);

  const facts = [
    { k: 'Объём', v: e.volume ? `${e.volume} л` : '—' },
    { k: 'Пробег', v: e.mileage ? `${e.mileage} тыс. км` : '—' },
    { k: 'Год', v: e.year || '—' },
  ];

  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `Двигатель ${e.title}`,
    sku: e.sku,
    mpn: e.oem || undefined,
    brand: { '@type': 'Brand', name: brand.name.replace('‑', '-') },
    image: e.images.slice(0, 5),
    description: e.description || undefined,
    itemCondition: 'https://schema.org/UsedCondition',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'RUB',
      price: e.price,
      availability: 'https://schema.org/InStock',
      url: `${site.url}/engine/${e.slug}`,
    },
  };

  return (
    <>
      <Header />
      <main className="container" style={{ paddingBottom: 96 }}>
        <nav aria-label="Навигация" className="crumbs">
          <Link href="/">Каталог</Link> / <Link href={`/?brand=${e.brand}#catalog`}>{brand.name}</Link> / <span style={{ color: '#111' }}>{e.code || e.model}</span>
        </nav>

        <div className="product">
          <div className="product-media">
            <Gallery images={e.images} alt={`Двигатель ${e.title}`} />
          </div>

          <aside className="product-aside">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="tags">
                <span className="tag ok">В наличии</span>
                {isNew(e) && <span className="tag new">Новинка</span>}
                {e.fuel && <span className="tag">{FUEL_NAME[e.fuel]}</span>}
                {e.country && <span className="tag">{e.country}</span>}
              </div>
              <span className="sub">Снят с {donorLine(e)}</span>
              <h1>{e.title}</h1>
              <div className="ids">
                <span className="pill">Арт. {e.sku}</span>
                {e.oem && (
                  <>
                    <span>
                      OEM <b>{e.oem}</b>
                    </span>
                    <CopyButton value={e.oem} label="Скопировать OEM номер" />
                  </>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="price">{formatPrice(e.price)}</div>
              {e.withoutAttachments && <span className="sub">Цена без навесного оборудования. С навесным — уточняйте у менеджера.</span>}
            </div>

            <div className="facts">
              {facts.map((f) => (
                <div key={f.k}>
                  <span>{f.k}</span>
                  <b>{f.v}</b>
                </div>
              ))}
            </div>

            <div className="buy">
              <TrackLink goal="call" goalParams={{ sku: e.sku, from: 'product' }} href={telHref} className="btn btn-primary">
                Позвонить {site.phoneDisplay}
                <PhoneIcon />
              </TrackLink>
              {(wa || tg) && (
                <div className="buy-2" style={!wa || !tg ? { gridTemplateColumns: '1fr' } : undefined}>
                  {wa && (
                    <TrackLink goal="whatsapp" goalParams={{ sku: e.sku }} href={wa} className="btn btn-wa">
                      <WhatsAppIcon size={20} /> WhatsApp
                    </TrackLink>
                  )}
                  {tg && (
                    <TrackLink goal="telegram" goalParams={{ sku: e.sku }} href={tg} className="btn btn-tg">
                      <TelegramIcon size={18} /> Telegram
                    </TrackLink>
                  )}
                </div>
              )}
            </div>

            <div className="box soft">
              <div className="box-title">Перезвоним за 15 минут</div>
              <LeadForm type="callback" engine={`${e.title}, арт. ${e.sku}`} />
            </div>
          </aside>
        </div>

        <section className="p-sec">
          <div className="main">
            <h2 className="h2" style={{ marginBottom: 20 }}>
              Описание
            </h2>
            <div className="desc">
              {e.description && <p>{e.description}</p>}
              {ov?.extraText?.map((t) => <p key={t}>{t}</p>)}
            </div>
          </div>
          <div className="side">
            <div className="box">
              <div className="box-title">Гарантия и оплата</div>
              <ul className="checks">
                {['14 дней гарантии на установку и проверку', 'Возврат в течение 14 дней', 'Оплата наличными, картой или по безналу', 'Осмотр и проверка перед покупкой', 'Доставка транспортной компанией по России'].map((t) => (
                  <li key={t}>
                    <CheckIcon /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="p-sec" style={{ display: 'block' }}>
          <h2 className="h2" style={{ marginBottom: 24 }}>
            Как купить этот двигатель
          </h2>
          <ol className="buy-steps">
            <li>
              <b>Сверим совместимость</b>
              <span>Пришлите VIN — бесплатно проверим, что мотор подойдёт к вашему автомобилю.</span>
            </li>
            <li>
              <b>Покажем мотор</b>
              <span>Пришлём фото и видео, расскажем о комплектации. Можно приехать и осмотреть на складе.</span>
            </li>
            <li>
              <b>Оплата и отправка</b>
              <span>Наличными, картой или по безналу. Упакуем на поддон и отправим транспортной компанией.</span>
            </li>
            <li>
              <b>14 дней на проверку</b>
              <span>Устанавливаете и проверяете. Если мотор неисправен — вернём деньги.</span>
            </li>
          </ol>
          <p className="note" style={{ marginTop: 16 }}>
            Комплектация: {e.withoutAttachments ? 'цена указана без навесного оборудования. Наличие навесного уточните у менеджера.' : 'уточните у менеджера наличие навесного оборудования — пришлём фото со всех сторон.'}
          </p>
        </section>

        <section className="p-sec" style={{ display: 'block' }}>
          <h2 className="h2" style={{ marginBottom: 24 }}>
            Видео двигателя
          </h2>
          {e.videos.length ? (
            <div className="vid" style={{ background: '#000' }}>
              <video controls preload="none" playsInline poster={e.images[0]} style={{ width: '100%', height: '100%' }}>
                <source src={e.videos[0]} />
              </video>
            </div>
          ) : (
            <div className="vid">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {e.images[2] || e.images[0] ? <img src={e.images[2] || e.images[0]} alt="" loading="lazy" /> : null}
              <div className="vid-in">
                <TrackLink goal={waVideo ? 'whatsapp' : 'call'} goalParams={{ sku: e.sku, from: 'video' }} href={waVideo || telHref} className="vid-play" aria-label="Запросить видео">
                  <PlayIcon />
                </TrackLink>
                <span>Видео работы мотора пришлём по запросу{waVideo ? ' в WhatsApp' : ' — позвоните'}</span>
              </div>
            </div>
          )}
        </section>

        <section className="p-sec">
          <div className="main">
            <h2 className="h2" style={{ marginBottom: 20 }}>
              Характеристики
            </h2>
            <dl className="spec">
              {specs.map((s) => (
                <div key={s.k} style={{ display: 'contents' }}>
                  <dt>{s.k}</dt>
                  <dd>{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="side">
            <h2 className="h2" style={{ marginBottom: 20 }}>
              Подходит для
            </h2>
            {ov?.fitsPrimary ? (
              <ul className="fit">
                {ov.fitsPrimary.map((c) => (
                  <li key={c.m + c.g}>
                    <b>{c.m}</b>
                    <span>{c.g}</span>
                  </li>
                ))}
              </ul>
            ) : e.compatible.length ? (
              <ul className="fit">
                {e.compatible.map((c, i) => (
                  <li key={i}>
                    <b>
                      {c.make.replace('-', '‑')} {c.model}
                    </b>
                    <span>{c.generation}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="note">Применяемость уточняйте у менеджера по VIN.</p>
            )}
            <p className="note">{ov?.fitsNote ?? 'Применяемость указана по данным поставщика. Перед покупкой проверим совместимость по VIN бесплатно.'}</p>
            <div className="box soft" style={{ marginTop: 24 }} id="vin">
              <div className="box-title">Сомневаетесь, подойдёт ли?</div>
              <LeadForm type="vin" engine={`${e.title}, арт. ${e.sku}`} submitLabel="Проверить совместимость" />
            </div>
          </div>
        </section>

        {similar.length > 0 && (
          <section className="p-sec" style={{ display: 'block' }}>
            <h2 className="h2" style={{ marginBottom: 24 }}>
              Похожие двигатели
            </h2>
            <div className="grid">
              {similar.map((c) => (
                <EngineCard key={c.slug} e={c} />
              ))}
            </div>
          </section>
        )}

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd).replace(/</g, '\\u003c') }} />
      </main>
      <Footer />
      <ContactDock message={msg} />
    </>
  );
}
