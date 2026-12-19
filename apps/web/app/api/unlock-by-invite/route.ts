import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { token } = await request.json();
    if (!token || token.length !== 64) return NextResponse.json({ ok: false, error: 'Invalid invite link' }, { status: 400 });

    const box = await db.select().from(topics).where(eq(topics.inviteToken, token)).limit(1);
    if (!box.length) return NextResponse.json({ ok: false, error: 'Invalid or expired invite link' }, { status: 404 });

    return NextResponse.json({ ok: true, data: { name: box[0].name, unlocked: true } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
