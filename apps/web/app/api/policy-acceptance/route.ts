import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// GET: check if user needs to accept policies
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: true, data: { needsAcceptance: false, missing: [] } });

    const activeDocs = await db.execute(sql`
      SELECT doc_type, version, title, file_path FROM legal_documents
      WHERE is_active = TRUE AND requires_acceptance = TRUE
    `);

    if (!activeDocs.rows.length) return NextResponse.json({ ok: true, data: { needsAcceptance: false, missing: [] } });

    const acceptances = await db.execute(sql`
      SELECT doc_type, doc_version FROM policy_acceptances WHERE user_id = ${session.user.id}
    `);
    const accepted = new Set((acceptances.rows as any[]).map(a => `${a.doc_type}:${a.doc_version}`));
    const missing = (activeDocs.rows as any[]).filter(d => !accepted.has(`${d.doc_type}:${d.version}`));

    return NextResponse.json({
      ok: true,
      data: {
        needsAcceptance: missing.length > 0,
        missing: missing.map(d => ({ type: d.doc_type, version: d.version, title: d.title, file_path: d.file_path })),
      },
    });
  } catch {
    return NextResponse.json({ ok: true, data: { needsAcceptance: false, missing: [] } });
  }
}

// POST: accept policies
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });

    const { acceptances } = await request.json();
    if (!acceptances?.length) return NextResponse.json({ ok: false, error: 'No acceptances provided' }, { status: 400 });

    for (const a of acceptances) {
      await db.execute(sql`
        INSERT INTO policy_acceptances (user_id, doc_type, doc_version) VALUES (${session.user.id}, ${a.doc_type}, ${a.doc_version})
        ON CONFLICT DO NOTHING
      `);
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
