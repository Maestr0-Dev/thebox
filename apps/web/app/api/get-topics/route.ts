import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics, posts } from '@/lib/schema';
import { eq, sql, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

let cache: { data: any; ts: number } | null = null;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';

    if (cache && Date.now() - cache.ts < 30000 && !q) {
      return NextResponse.json({ ok: true, data: cache.data }, { headers: { 'Cache-Control': 's-maxage=30' } });
    }

    let query = db
      .select({
        name: topics.name,
        is_private: topics.isPrivate,
        post_count: sql<number>`COUNT(${posts.id})`,
      })
      .from(topics)
      .leftJoin(posts, eq(posts.topic, topics.name))
      .groupBy(topics.name, topics.isPrivate)
      .orderBy(desc(sql`COUNT(${posts.id})`))
      .limit(50);

    const results = await query;

    const data = results.map((t) => ({
      name: t.name,
      is_private: t.is_private,
      post_count: Number(t.post_count),
    }));

    if (!q) cache = { data, ts: Date.now() };
    return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 's-maxage=30' } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
