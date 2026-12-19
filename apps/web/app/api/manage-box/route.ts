import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';
import { createHmac, randomBytes } from 'crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { action, name, passkey } = await request.json();
    const box = await db.select().from(topics).where(and(eq(topics.name, name), eq(topics.createdBy, session.user.id))).limit(1);
    if (!box.length) return NextResponse.json({ ok: false, error: 'Box not found' }, { status: 404 });

    switch (action) {
      case 'delete':
        await db.delete(topics).where(eq(topics.name, name));
        return NextResponse.json({ ok: true });

      case 'toggle_private':
        await db.update(topics).set({ isPrivate: !box[0].isPrivate }).where(eq(topics.name, name));
        return NextResponse.json({ ok: true });

      case 'change_passkey': {
        if (!passkey || passkey.length < 4) return NextResponse.json({ ok: false, error: 'Passkey too short' }, { status: 400 });
        const hash = createHmac('sha256', process.env.ID_SALT || 'salt').update(passkey).digest('hex');
        await db.update(topics).set({ passKeyHash: hash }).where(eq(topics.name, name));
        return NextResponse.json({ ok: true });
      }

      case 'new_invite': {
        const token = randomBytes(32).toString('hex');
        await db.update(topics).set({ inviteToken: token, inviteGeneratedAt: new Date() }).where(eq(topics.name, name));
        return NextResponse.json({ ok: true, data: { invite_token: token } });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
