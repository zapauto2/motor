import { NextResponse } from 'next/server';
import { deliverLead, rateLimited, validateLead } from '@/lib/lead';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Некорректный запрос' }, { status: 400 });
  }
  // Ловушка для ботов: скрытое поле, которое человек не заполняет
  if (body && typeof body === 'object' && (body as Record<string, unknown>).website) {
    return NextResponse.json({ ok: true });
  }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, error: 'Слишком много заявок, позвоните нам' }, { status: 429 });
  }
  const v = validateLead(body);
  if ('error' in v) return NextResponse.json({ ok: false, error: v.error }, { status: 422 });
  try {
    await deliverLead(v.lead);
  } catch {
    return NextResponse.json({ ok: false, error: 'Не получилось отправить — позвоните нам' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
