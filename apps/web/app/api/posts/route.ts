import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { posts, users, topics } from '@/lib/schema';
import { auth } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const body = await request.json();
    const { topic = 'general', content, parent_id } = body;
    if (!content?.trim()) return NextResponse.json({ ok: false, error: 'Content required' }, { status: 400 });

    const cleanTopic = topic.toLowerCase().replace(/[^a-z0-9_-]/g, '');

    // Ensure topic exists
    const existing = await db.select().from(topics).where(eq(topics.name, cleanTopic)).limit(1);
    if (!existing.length) return NextResponse.json({ ok: false, error: 'This box does not exist or has been deleted.' }, { status: 404 });
    if (!existing.length) {
      await db.insert(topics).values({ name: cleanTopic, isPrivate: false, createdBy: session.user.id });
    }

    const result = await db.insert(posts).values({
      userId: session.user.id,
      topic: cleanTopic,
      content: content.trim(),
      parentId: parent_id || null,
    }).returning({ id: posts.id });

    return NextResponse.json({ ok: true, data: { post_id: result[0].id } });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });
    const { topic } = await request.json();
    if (!topic) return NextResponse.json({ ok: false, error: 'topic required' }, { status: 400 });
    await db.delete(posts).where(eq(posts.topic, topic));
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}