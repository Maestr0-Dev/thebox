import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { users } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';

function generateBoxId() {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  const bytes = randomBytes(10);
  let id = '';
  for (let i = 0; i < 10; i++) id += chars[bytes[i] % 36];
  return 'BOX-' + id;
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) {
      return NextResponse.json({ ok: true, data: { authenticated: false, display_id: null } });
    }

    let result = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
    let profile = result[0];

    // Generate BOX ID if user doesn't have one
    if (!profile?.displayId) {
      const boxId = generateBoxId();
      await db.update(users).set({ displayId: boxId }).where(eq(users.id, session.user.id));
      profile = { ...profile, displayId: boxId };
    }

    return NextResponse.json({
      ok: true,
      data: {
        authenticated: true,
        has_identity: true,
        display_id: profile?.displayId || 'BOX-??????????',
      },
    });
  } catch {
    return NextResponse.json({ ok: true, data: { authenticated: false, display_id: null } });
  }
}
