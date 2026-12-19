import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts, users, topics, linkedTopics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and, ne, desc, inArray } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: true, data: [] });

    // Get user's created boxes
    const myBoxes = await db.select({ name: topics.name }).from(topics).where(eq(topics.createdBy, session.user.id));
    const myBoxNames = myBoxes.map(b => b.name);

    // Get user's favorite boxes from linked_topics
    const linked = await db.select({ topic: linkedTopics.topic }).from(linkedTopics).where(eq(linkedTopics.userId, session.user.id));
    const favBoxes = linked.map(l => l.topic);

    // Combine: boxes user created or favorited
    const watchBoxes = [...new Set([...myBoxNames, ...favBoxes])];
    if (!watchBoxes.length) return NextResponse.json({ ok: true, data: [] });

    // Get replies to user's posts in those boxes (unread = not seen)
    const myPosts = await db.select({ id: posts.id }).from(posts).where(eq(posts.userId, session.user.id));
    const myPostIds = myPosts.map(p => p.id);
    if (!myPostIds.length) return NextResponse.json({ ok: true, data: [] });

    const replies = await db
      .select({
        topic: posts.topic,
        content: posts.content,
        created_at: posts.createdAt,
        display_id: users.displayId,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .where(and(
        ne(posts.userId, session.user.id),
        eq(posts.isHidden, false),
        inArray(posts.topic, watchBoxes)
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
      latest: items[0]?.content?.substring(0, 60),
    }));

    return NextResponse.json({ ok: true, data });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
