import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { dropCatalogCache, getEngines } from '@/lib/catalog';

/**
 * Принудительно перечитать фид и обновить страницы.
 * POST /api/revalidate  с заголовком  Authorization: Bearer <REVALIDATE_SECRET>
 */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const auth = req.headers.get('authorization') || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  dropCatalogCache();
  const engines = await getEngines();
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, count: engines.length });
}
