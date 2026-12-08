import { NextResponse } from 'next/server';
import { getEngines } from '@/lib/catalog';

/** Каталог в JSON — для интеграций (CRM, фиды для рекламы). */
export async function GET() {
  const engines = await getEngines();
  return NextResponse.json(
    { count: engines.length, engines },
    { headers: { 'cache-control': 'public, s-maxage=600, stale-while-revalidate=3600' } },
  );
}
