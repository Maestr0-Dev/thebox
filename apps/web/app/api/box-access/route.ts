import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// GET: return all unlocked boxes for current user
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: true, data: [] });

    const result = await db.execute(
      sql`SELECT topic FROM box_access WHERE user_id = ${session.user.id}`
    );
    return NextResponse.json({ ok: true, data: (result.rows || []).map((r: any) => r.topic) });
  } catch (e: any) {
    return NextResponse.json({ ok: true, data: [] });
  }
}

// POST: save unlocked box for current user
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { topic } = await request.json();
    if (!topic) return NextResponse.json({ ok: false, error: 'topic required' }, { status: 400 });

    await db.execute(
      sql`INSERT INTO box_access (user_id, topic) VALUES (${session.user.id}, ${topic}) ON CONFLICT DO NOTHING`
    );
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
