import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { createHmac, randomBytes } from 'crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const body = await request.json();
    const { name, passkey = '', is_private = true } = body;
    if (!name?.trim()) return NextResponse.json({ ok: false, error: 'Box name required' }, { status: 400 });

    const cleanName = name.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const existing = await db.select().from(topics).where(eq(topics.name, cleanName)).limit(1);
    if (existing.length) return NextResponse.json({ ok: false, error: 'Box already exists' }, { status: 409 });

    const passKeyHash = is_private && passkey && passkey.length >= 4
      ? createHmac('sha256', process.env.ID_SALT || 'salt').update(passkey).digest('hex')
      : null;

    const result = await db.insert(topics).values({
      name: cleanName,
      isPrivate: is_private,
      passKeyHash,
      createdBy: session.user.id,
      inviteToken: randomBytes(32).toString('hex'),
      inviteGeneratedAt: new Date(),
    }).returning({ name: topics.name, inviteToken: topics.inviteToken });

    return NextResponse.json({ ok: true, data: { name: result[0].name, invite_token: result[0].inviteToken } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
