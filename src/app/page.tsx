import { Suspense } from 'react';
import { Catalog } from '@/components/Catalog';
import { ContactDock } from '@/components/ContactDock';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { HeroSearch } from '@/components/HeroSearch';
import { PhoneIcon, TelegramIcon, WhatsAppIcon } from '@/components/Icons';
import { LeadForm } from '@/components/LeadForm';
import { TrackLink } from '@/components/TrackLink';
import { toCard } from '@/lib/card';
import { getEngines } from '@/lib/catalog';
import { plural, site, telHref, telegramHref, whatsappHref } from '@/lib/site';

// Страница пересобирается не чаще раза в час — каталог подтягивается из фида
export const revalidate = 3600;

const STEPS = [
  { t: 'Выкупаем автомобили на аукционах', d: 'Берём машины с понятной историей и небольшим пробегом в США и Европе.' },
  { t: 'Снимаем и проверяем двигатель', d: 'Мотор снимают с исправного автомобиля, фиксируем пробег и номера.' },
  { t: 'Привозим морем и фурой', d: 'Контейнером через океан, дальше — автотранспортом к нам на склад.' },
  { t: 'Показываем и передаём вам', d: 'Фото и видео до покупки, осмотр на складе, гарантия на установку.' },
];

const FAQ = [
  {
    q: 'Что такое контрактный двигатель?',
    a: 'Это б/у мотор, снятый с автомобиля из‑за рубежа. Он работал в машине, а не лежал на полке, поэтому часто имеет небольшой пробег и ресурс выше, чем у отремонтированного.',
  },
  {
    q: 'Какая гарантия?',
    a: '14 дней на установку и проверку. Если мотор не подошёл или оказался неисправен — возврат в течение 14 дней.',
  },
  {
    q: 'Как понять, что двигатель подойдёт к моей машине?',
    a: 'Пришлите VIN или номер кузова — менеджер сверит код двигателя и комплектацию бесплатно. Можно также сверить OEM‑номер со старым мотором.',
  },
  {
    q: 'Цена указана с навесным оборудованием?',
    a: 'Как правило, цена указана без навесного. Наличие и стоимость навесного по конкретному мотору уточняйте у менеджера.',
  },
  {
    q: 'Можно посмотреть мотор до покупки?',
    a: 'Да. Пришлём дополнительные фото и видео работы, двигатель можно осмотреть и проверить на складе.',
  },
  {
    q: 'Как оплатить и получить?',
    a: 'Оплата наличными, картой или по безналу. Двигатель можно забрать со склада или получить транспортной компанией в своём городе — срок и стоимость доставки посчитаем заранее.',
  },
  {
    q: 'Что входит в комплект?',
    a: 'Комплектация у каждого мотора своя и указана в описании карточки: с навесным или без. Перед покупкой пришлём фото со всех сторон, чтобы вы точно знали, что получите.',
  },
  {
    q: 'Как проверить двигатель при получении?',
    a: 'Сверьте номер двигателя и OEM с карточкой, осмотрите корпус на трещины и следы ремонта, проверьте свободное вращение коленвала. После установки у вас есть 14 дней на проверку — если мотор неисправен, вернём деньги.',
  },
  {
    q: 'Нужного двигателя нет в каталоге. Что делать?',
    a: 'Пришлите VIN или код двигателя. Проверим поступления и привезём под заказ — особенно это касается Toyota, Lexus и Chevrolet: в каталоге только часть моторов, которые мы можем привезти.',
  },
];

const TERMS = [
  {
    t: 'Гарантия 14 дней',
    d: 'На установку и проверку. Если мотор не подошёл или оказался неисправен — вернём деньги в течение 14 дней.',
  },
  {
    t: 'Проверка до покупки',
    d: 'Бесплатно сверим совместимость по VIN, пришлём фото и видео, мотор можно осмотреть на складе вместе со своим мастером.',
  },
  {
    t: 'Доставка по всей России',
    d: 'Упаковываем на поддон и отправляем транспортной компанией в ваш город. Срок и стоимость доставки скажем до оплаты.',
  },
  {
    t: 'Удобная оплата',
    d: 'Наличными, картой или по безналичному расчёту — в том числе для автосервисов и организаций.',
  },
];

export default async function Home() {
  const engines = await getEngines();
  const cards = engines.map((e) => toCard(e, site.newCount));
  const wa = whatsappHref('Здравствуйте! Помогите подобрать двигатель.');
  const tg = telegramHref('Здравствуйте! Помогите подобрать двигатель.');

  // Самые частые коды моторов Mercedes в наличии — для блока о марке и быстрых ссылок
  const mbCodes = Object.entries(
    engines
      .filter((e) => e.brand === 'mb' && e.code)
      .reduce<Record<string, number>>((acc, e) => {
        const c = e.code.split('.')[0];
        acc[c] = (acc[c] || 0) + 1;
        return acc;
      }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([c]) => c);
  const mbCount = engines.filter((e) => e.brand === 'mb').length;

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <>
      <Header />
      <main>
        <section className="hero-wrap" aria-label="Главный экран">
          <div className="hero">
            <video className="hero-video" autoPlay muted loop playsInline preload="metadata" poster="/video/hero-desktop.jpg" aria-hidden="true">
              <source src="/video/hero-desktop.mp4" type="video/mp4" />
            </video>
            <div className="hero-scrim" aria-hidden="true" />
            <div className="hero-in">
              <div className="hero-txt">
                <span className="eyebrow">
                  {engines.length} {plural(engines.length, 'двигатель', 'двигателя', 'двигателей')} в наличии
                </span>
                <h1>Двигатели для Mercedes‑Benz, Toyota, Lexus и Chevrolet</h1>
                <p>Найдите мотор по коду, OEM или модели авто. Позвоните — расскажем о наличии и проверим совместимость с вашей машиной.</p>
                <HeroSearch />
                <div className="hero-actions">
                  <a href="#vin" className="btn btn-primary">
                    Подбор по VIN
                  </a>
                  <TrackLink goal="call" goalParams={{ from: 'hero' }} href={telHref} className="btn btn-ghost-dark">
                    <PhoneIcon size={18} /> Позвонить
                  </TrackLink>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="container">
          <div className="stats">
            <div className="stat">
              <b>{engines.length}</b>
              <span>моторов в наличии</span>
            </div>
            <div className="stat">
              <b>14 дней</b>
              <span>гарантия на установку</span>
            </div>
            <div className="stat">
              <b>14 дней</b>
              <span>на возврат</span>
            </div>
            <div className="stat">
              <b>Фото и видео</b>
              <span>каждого мотора до покупки</span>
            </div>
          </div>
        </div>

        <section id="catalog" className="container section" style={{ scrollMarginTop: 80 }}>
          <h2 className="h2">Каталог двигателей</h2>
          <p className="lead-text">Ищите по коду, OEM или модели — или выберите марку, топливо и привод.</p>
          <Suspense fallback={<div style={{ minHeight: 600 }} />}>
            <Catalog cards={cards} />
          </Suspense>
        </section>

        <section id="vin" className="container section" style={{ scrollMarginTop: 80 }}>
          <div className="vin">
            <div>
              <h2 className="h2">Не знаете код двигателя?</h2>
              <p>Оставьте телефон и VIN — менеджер подберёт подходящий мотор из наличия или под заказ и перезвонит в течение 15 минут.</p>
            </div>
            <LeadForm type="vin" />
          </div>
        </section>

        <section id="terms" className="container section" style={{ scrollMarginTop: 80 }}>
          <h2 className="h2">Гарантия, доставка и оплата</h2>
          <p className="lead-text">Покупать двигатель дистанционно не страшно — вот что мы гарантируем каждому покупателю.</p>
          <div className="terms">
            {TERMS.map((x) => (
              <div key={x.t} className="term">
                <b>{x.t}</b>
                <p>{x.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="order" className="container section" style={{ scrollMarginTop: 80 }}>
          <div className="order">
            <div>
              <h2 className="h2">Toyota, Lexus, Chevrolet — привезём под заказ</h2>
              <p>
                Основной склад — моторы Mercedes‑Benz, но двигатели Toyota, Lexus и Chevrolet мы тоже возим из США. Если нужного
                нет в каталоге, пришлите VIN или код двигателя — найдём подходящий мотор, сообщим цену и срок поставки.
              </p>
              <div className="order-links">
                <a href="/?brand=toyota#catalog">Toyota в наличии</a>
                <a href="/?brand=lexus#catalog">Lexus в наличии</a>
                <a href="/?brand=chevrolet#catalog">Chevrolet в наличии</a>
              </div>
            </div>
            <a href="#vin" className="btn btn-primary">
              Заказать подбор по VIN
            </a>
          </div>
        </section>

        <section id="delivery" className="container section" style={{ scrollMarginTop: 80 }}>
          <h2 className="h2">Как мы привозим двигатели</h2>
          <p className="lead-text">От аукциона до нашего склада — каждый мотор проходит один и тот же путь.</p>
          <div className="steps">
            <div className="promo">
              <video controls preload="none" playsInline poster="/video/promo.jpg">
                <source src="/video/promo.mp4" type="video/mp4" />
              </video>
            </div>
            <ol className="step-list">
              {STEPS.map((s, i) => (
                <li key={s.t}>
                  <span className="step-num">{i + 1}</span>
                  <div>
                    <b>{s.t}</b>
                    <span>{s.d}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="mercedes" className="container section" style={{ scrollMarginTop: 80 }}>
          <h2 className="h2">Контрактные двигатели Mercedes‑Benz</h2>
          <div className="seo-text">
            <p>
              Сейчас в наличии {mbCount} {plural(mbCount, 'двигатель', 'двигателя', 'двигателей')} Mercedes‑Benz — бензиновые и
              дизельные, для A, B, C, E, S‑класса, CLA, CLS, GLK, GLC, GLE, ML, GL, GLS, Viano и Sprinter. Моторы сняты с автомобилей из США с
              небольшим пробегом: у каждого указан год, пробег, OEM‑номер и автомобиль‑донор.
            </p>
            <p>
              Найдите двигатель по коду — M271, M272, M274, M276, M264, M270, OM642, OM651 — или по модели автомобиля. Если не
              уверены в коде, менеджер бесплатно сверит совместимость по VIN и подберёт мотор с нужной модификацией и креплениями.
            </p>
          </div>
          {mbCodes.length > 0 && (
            <div className="code-links">
              {mbCodes.map((c) => (
                <a key={c} href={`/?brand=mb&q=${encodeURIComponent(c)}#catalog`}>
                  Двигатель {c}
                </a>
              ))}
            </div>
          )}
        </section>

        <section id="faq" className="container section" style={{ scrollMarginTop: 80 }}>
          <h2 className="h2" style={{ marginBottom: 24 }}>
            Частые вопросы
          </h2>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        </section>

        <section id="contacts" className="container section">
          <div className="cta">
            <div>
              <h2>Не нашли свой двигатель?</h2>
              <p>Назовите VIN или модель авто — подскажем подходящий мотор и сроки. {site.hours}.</p>
            </div>
            <div className="cta-btns">
              <TrackLink goal="call" goalParams={{ from: 'cta' }} href={telHref} className="btn btn-primary">
                <PhoneIcon size={18} /> Позвонить
              </TrackLink>
              {wa && (
                <TrackLink goal="whatsapp" goalParams={{ from: 'cta' }} href={wa} className="btn btn-wa">
                  <WhatsAppIcon size={20} /> WhatsApp
                </TrackLink>
              )}
              {tg && (
                <TrackLink goal="telegram" goalParams={{ from: 'cta' }} href={tg} className="btn btn-tg">
                  <TelegramIcon size={18} /> Telegram
                </TrackLink>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
