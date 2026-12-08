import { describe, expect, it } from 'vitest';
import { cleanOem, inferFuel, normalizeCode, parseFeed, slugify, splitYears } from '../src/lib/feed';

const ad = (extra: string) => `<Ad>
  <Id>33210433420</Id>
  <Price>540000</Price>
  <Condition>Б/у</Condition>
  <CountryExpedition>Германия</CountryExpedition>
  <Make>Mercedes-Benz</Make>
  <Model>GLC-класс</Model>
  <Generation>X254 (2022—2026)</Generation>
  <Images><Image url="https://cdn.example/1.jpg"/><Image url="https://cdn.example/2.jpg"/></Images>
  ${extra}
</Ad>`;

const xml = `<?xml version="1.0" encoding="UTF-8"?><Ads formatVersion="3">
${ad(`<Title>Двигатель Mercedes-Benz GLC X254 254.920</Title>
  <EngineSparePartType>Двигатель в сборе</EngineSparePartType>
  <Description><![CDATA[<ul><li><strong>Год</strong>: 2025</li><li><strong>Тип КПП</strong>: АКПП, полный привод</li></ul><p>Двигатель Mercedes-Benz GLC X254 2025 года, бензин 2.0, пробег 15 тыс. км. Цена без навесного.</p>]]></Description>
  <CompatibleCars><CompatibleCar><Make>Mercedes-Benz</Make><Model>C-класс</Model><Generation>W206</Generation></CompatibleCar></CompatibleCars>`)}
<Ad><Id>1</Id><Price>5000</Price><Make>Mercedes-Benz</Make><Title>Ручка багажника</Title></Ad>
</Ads>`;

describe('parseFeed', () => {
  const [e, ...rest] = parseFeed(xml);

  it('берёт только двигатели', () => {
    expect(rest).toHaveLength(0);
  });

  it('нормализует поля', () => {
    expect(e.title).toBe('Mercedes‑Benz M254.920');
    expect(e.code).toBe('M254.920');
    expect(e.brand).toBe('mb');
    expect(e.generation).toBe('X254');
    expect(e.generationYears).toBe('2022—2026');
    expect(e.year).toBe('2025');
    expect(e.volume).toBe('2.0');
    expect(e.fuel).toBe('petrol');
    expect(e.drive).toBe('awd');
    expect(e.mileage).toBe(15);
    expect(e.withoutAttachments).toBe(true);
    expect(e.images).toEqual(['https://cdn.example/1.jpg', 'https://cdn.example/2.jpg']);
    expect(e.compatible).toEqual([{ make: 'Mercedes-Benz', model: 'C-класс', generation: 'W206' }]);
    expect(e.slug).toBe('mercedes-benz-m254-920-33210433420');
    expect(e.rank).toBe(0);
  });
});

describe('cleanOem', () => {
  it('убирает склеенные повторы', () => {
    expect(cleanOem('642950642950642')).toEqual(['642950']);
    expect(cleanOem('266920266920')).toEqual(['266920']);
  });
  it('делит списки', () => {
    expect(cleanOem('A2760102906, 276952')).toEqual(['A2760102906', '276952']);
  });
  it('берёт номер запчасти, если OEM пуст', () => {
    expect(cleanOem('', '266.920-266920')).toEqual(['266920']);
  });
});

describe('коды и топливо', () => {
  it('добавляет префикс Mercedes', () => {
    expect(normalizeCode('254.920', 'mb')).toBe('M254.920');
    expect(normalizeCode('642.950', 'mb')).toBe('OM642.950');
    expect(normalizeCode('M651.911', 'mb')).toBe('OM651.911');
    expect(normalizeCode('2GR-FE', 'lexus')).toBe('2GR-FE');
  });
  it('определяет топливо по коду, если в тексте его нет', () => {
    expect(inferFuel('', 'OM642.950', '', 'mb')).toBe('diesel');
    expect(inferFuel('', '', '271946', 'mb')).toBe('petrol');
    expect(inferFuel('2.5 гибрид', '', '', 'toyota')).toBe('hybrid');
  });
});

describe('утилиты', () => {
  it('splitYears', () => {
    expect(splitYears('W211/S211 рестайлинг (2006—2009)')).toEqual({ gen: 'W211/S211 рестайлинг', years: '2006—2009' });
  });
  it('slugify', () => {
    expect(slugify('Mercedes‑Benz C-класс 17/1-10')).toBe('mercedes-benz-c-klass-17-1-10');
  });
});
