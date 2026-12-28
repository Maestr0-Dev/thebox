import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts, users } from '@/lib/schema';
import { eq, and, isNull, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic');
    const limit = Math.min(parseInt(searchParams.get('limit') || '30'), 50);

    let where = and(eq(posts.isHidden, false), isNull(posts.parentId));
    if (topic && topic !== 'all') where = and(where, eq(posts.topic, topic));

    const results = await db
      .select({
        id: posts.id,
        display_id: users.displayId,
        guest_name: posts.guestName,
        topic: posts.topic,
        content: posts.content,
        media_path: posts.mediaPath,
        media_type: posts.mediaType,
        expiry_at: posts.expiryAt,
        echo_count: posts.echoCount,
        created_at: posts.createdAt,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .where(where)
      .orderBy(desc(posts.id))
      .limit(limit);

    return NextResponse.json({ ok: true, data: results.map((p) => ({ ...p, reply_count: 0 })) });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
