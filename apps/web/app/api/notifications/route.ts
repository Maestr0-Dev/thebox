import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts, users, topics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and, ne, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: true, data: [] });

    // Get replies to user's posts, grouped by topic
    const myPosts = await db.select({ id: posts.id }).from(posts).where(eq(posts.userId, session.user.id));
    const myPostIds = myPosts.map(p => p.id);
    if (!myPostIds.length) return NextResponse.json({ ok: true, data: [] });

    const replies = await db
      .select({
        id: posts.id,
        topic: posts.topic,
        content: posts.content,
        created_at: posts.createdAt,
        display_id: users.displayId,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .where(and(
        ne(posts.userId, session.user.id),
        eq(posts.isHidden, false)
      ))
      .orderBy(desc(posts.createdAt))
      .limit(50);

    // Group by topic
    const byTopic: Record<string, any[]> = {};
    for (const r of replies) {
      if (!byTopic[r.topic]) byTopic[r.topic] = [];
      byTopic[r.topic].push(r);
    }

    const data = Object.entries(byTopic).map(([topic, items]) => ({
      topic,
      count: items.length,
      latest: items[0]?.content?.substring(0, 80),
      latest_from: items[0]?.display_id,
      latest_at: items[0]?.created_at,
    }));

    return NextResponse.json({ ok: true, data });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
