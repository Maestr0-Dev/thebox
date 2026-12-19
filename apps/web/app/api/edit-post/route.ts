import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { post_id, content } = await request.json();
    if (!post_id || !content?.trim()) return NextResponse.json({ ok: false, error: 'Missing fields' }, { status: 400 });

    await db.update(posts).set({ content: content.trim() }).where(and(eq(posts.id, post_id), eq(posts.userId, session.user.id)));
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
