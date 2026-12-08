import Script from 'next/script';
import { site } from '@/lib/site';

/** Яндекс Метрика (счётчик по умолчанию 114954831, можно заменить через NEXT_PUBLIC_YM_ID). */
export function Metrika() {
  if (!/^\d+$/.test(site.metrikaId)) return null;
  const id = site.metrikaId;
  const tag = `https://mc.yandex.ru/metrika/tag.js?id=${id}`;
  return (
    <>
      <Script id="ym" strategy="afterInteractive">
        {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','${tag}','ym');
window.dataLayer=window.dataLayer||[];
ym(${id},'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});`}
      </Script>
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://mc.yandex.ru/watch/${id}`} style={{ position: 'absolute', left: '-9999px' }} alt="" />
        </div>
      </noscript>
    </>
  );
}
