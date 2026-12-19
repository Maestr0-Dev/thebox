import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { createHmac } from 'crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { name, passkey } = await request.json();
    if (!name || !passkey) return NextResponse.json({ ok: false, error: 'Missing fields' }, { status: 400 });

    const box = await db.select().from(topics).where(eq(topics.name, name)).limit(1);
    if (!box.length) return NextResponse.json({ ok: false, error: 'Box not found' }, { status: 404 });

    const hash = createHmac('sha256', process.env.ID_SALT || 'salt').update(passkey).digest('hex');
    if (hash !== box[0].passKeyHash) {
      return NextResponse.json({ ok: false, error: 'Incorrect access key' }, { status: 403 });
    }

    return NextResponse.json({ ok: true, data: { name: box[0].name, unlocked: true } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
