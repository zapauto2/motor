import { site } from '@/lib/site';
import { MetrikaHits } from './MetrikaHits';

/**
 * Яндекс Метрика — официальный код счётчика, вставленный прямо в HTML страницы (в <head>),
 * как требует Метрика: так его видит проверка счётчика и он срабатывает до загрузки React.
 * Счётчики: NEXT_PUBLIC_YM_ID (через запятую), по умолчанию 114972794 и 114973376.
 */
function code(ids: string[]) {
  // Официальный загрузчик Метрики. Для нескольких счётчиков — один общий tag.js (без ?id=):
  // проверено на живом сайте, что с ним хиты и Вебвизор идут в оба счётчика.
  // С отдельными tag.js?id=… на одной странице данные получал только один счётчик.
  const init = (id: string) =>
    `ym(${id}, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});`;
  return `window.dataLayer = window.dataLayer || [];
(function(m,e,t,r,i,k,a){
  m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
  m[i].l=1*new Date();
  for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
})(window, document,'script','https://mc.yandex.ru/metrika/tag.js', 'ym');
${ids.map(init).join('\n')}`;
}

/** Код счётчика — в <head> */
export function MetrikaHead() {
  const ids = site.metrikaIds;
  if (!ids.length) return null;
  return <script type="text/javascript" dangerouslySetInnerHTML={{ __html: code(ids) }} />;
}

/** <noscript> и учёт переходов между страницами без перезагрузки — в <body> */
export function MetrikaBody() {
  const ids = site.metrikaIds;
  if (!ids.length) return null;
  return (
    <>
      <noscript>
        <div>
          {ids.map((id) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={`https://mc.yandex.ru/watch/${id}`} style={{ position: 'absolute', left: '-9999px' }} alt="" />
          ))}
        </div>
      </noscript>
      <MetrikaHits ids={ids} />
    </>
  );
}
