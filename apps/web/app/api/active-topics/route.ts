import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics, posts } from '@/lib/schema';
import { eq, sql, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// Cache topics for 30 seconds
let cache: { data: any; ts: number } | null = null;

export async function GET() {
  try {
    if (cache && Date.now() - cache.ts < 30000) {
      return NextResponse.json({ ok: true, data: cache.data }, { headers: { 'Cache-Control': 's-maxage=30' } });
    }

    const results = await db
      .select({
        name: topics.name,
        is_private: topics.isPrivate,
        cnt: sql<number>`COUNT(${posts.id})`,
      })
      .from(topics)
      .leftJoin(posts, eq(posts.topic, topics.name))
      .groupBy(topics.name, topics.isPrivate)
      .orderBy(desc(sql`COUNT(${posts.id})`))
      .limit(20);

    const data = results.map((t) => ({
      topic: t.name,
      cnt: Number(t.cnt),
      is_private: t.is_private,
    }));

    cache = { data, ts: Date.now() };
    return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 's-maxage=30' } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
