import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts, users } from '@/lib/schema';
import { eq, and, asc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parentId = searchParams.get('parent_id');
    if (!parentId) return NextResponse.json({ ok: false, error: 'parent_id required' }, { status: 400 });

    const results = await db
      .select({
        id: posts.id,
        display_id: users.displayId,
        content: posts.content,
        created_at: posts.createdAt,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .where(and(eq(posts.parentId, parseInt(parentId)), eq(posts.isHidden, false)))
      .orderBy(asc(posts.createdAt))
      .limit(500);

    return NextResponse.json({ ok: true, data: results });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
