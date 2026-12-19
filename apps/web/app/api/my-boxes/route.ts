import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics, posts } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: true, data: [] });

    const results = await db
      .select({
        name: topics.name,
        is_private: topics.isPrivate,
        invite_token: topics.inviteToken,
        created_at: topics.createdAt,
        post_count: sql<number>`COUNT(${posts.id})`,
      })
      .from(topics)
      .leftJoin(posts, eq(posts.topic, topics.name))
      .where(eq(topics.createdBy, session.user.id))
      .groupBy(topics.name, topics.isPrivate, topics.inviteToken, topics.createdAt)
      .orderBy(topics.createdAt);

    return NextResponse.json({
      ok: true,
      data: results.map(t => ({ ...t, post_count: Number(t.post_count) })),
    });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
