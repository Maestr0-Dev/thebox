import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { interactions, posts } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { post_id } = await request.json();
    if (!post_id) return NextResponse.json({ ok: false, error: 'post_id required' }, { status: 400 });

    const existing = await db.select().from(interactions)
      .where(and(eq(interactions.userId, session.user.id), eq(interactions.postId, post_id), eq(interactions.interactionType, 'echo')))
      .limit(1);

    if (existing.length) {
      await db.delete(interactions).where(and(eq(interactions.userId, session.user.id), eq(interactions.postId, post_id)));
      await db.execute(sql`UPDATE posts SET echo_count = GREATEST(echo_count - 1, 0) WHERE id = ${post_id}`);
    } else {
      await db.insert(interactions).values({ userId: session.user.id, postId: post_id, interactionType: 'echo' });
      await db.execute(sql`UPDATE posts SET echo_count = echo_count + 1 WHERE id = ${post_id}`);
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
