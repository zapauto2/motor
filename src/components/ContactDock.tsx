import { telHref, telegramHref, whatsappHref } from '@/lib/site';
import { PhoneIcon, TelegramIcon, WhatsAppIcon } from './Icons';
import { TrackLink } from './TrackLink';

/**
 * Быстрая связь на всех страницах:
 * на компьютере — круглые кнопки мессенджеров справа внизу,
 * на телефоне — нижняя панель «Позвонить / WhatsApp / Telegram».
 */
export function ContactDock({ message }: { message?: string }) {
  const wa = whatsappHref(message ?? 'Здравствуйте! Подскажите по двигателю.');
  const tg = telegramHref(message ?? 'Здравствуйте! Подскажите по двигателю.');
  return (
    <>
      <div className="float" aria-label="Быстрая связь">
        {wa && (
          <TrackLink goal="whatsapp" href={wa} className="wa" aria-label="Написать в WhatsApp">
            <WhatsAppIcon size={28} />
          </TrackLink>
        )}
        {tg && (
          <TrackLink goal="telegram" href={tg} className="tg" aria-label="Написать в Telegram">
            <TelegramIcon size={26} />
          </TrackLink>
        )}
        {!wa && !tg && (
          <TrackLink goal="call" href={telHref} className="ph" aria-label="Позвонить">
            <PhoneIcon size={24} />
          </TrackLink>
        )}
      </div>
      <div className="mbar">
        <TrackLink goal="call" href={telHref} className="btn btn-primary">
          <PhoneIcon size={18} /> Позвонить
        </TrackLink>
        {wa && (
          <TrackLink goal="whatsapp" href={wa} className={`btn btn-wa${tg ? ' icon' : ''}`} aria-label="WhatsApp">
            <WhatsAppIcon size={22} />
            {!tg && ' WhatsApp'}
          </TrackLink>
        )}
        {tg && (
          <TrackLink goal="telegram" href={tg} className={`btn btn-tg${wa ? ' icon' : ''}`} aria-label="Telegram">
            <TelegramIcon size={20} />
            {!wa && ' Telegram'}
          </TrackLink>
        )}
      </div>
    </>
  );
}
