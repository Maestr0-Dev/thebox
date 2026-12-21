import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin, logAudit } from '@/lib/admin-auth';
import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// GET — public/admin content endpoints
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    switch (action) {
      // Public: get active announcements
      case 'announcements': {
        const result = await db.execute(sql`
          SELECT id, title, content, category, is_pinned, author_name, created_at
          FROM announcements WHERE is_published = TRUE
          ORDER BY is_pinned DESC, created_at DESC LIMIT 50
        `);
        return NextResponse.json({ ok: true, data: result.rows });
      }

      // Public: get active legal documents
      case 'documents': {
        const result = await db.execute(sql`
          SELECT id, doc_type, version, title, file_path, published_at
          FROM legal_documents WHERE is_active = TRUE ORDER BY doc_type
        `);
        return NextResponse.json({ ok: true, data: result.rows });
      }

      // Public: get platform settings
      case 'settings': {
        const result = await db.execute(sql`SELECT key, value FROM platform_settings`);
        const settings: Record<string, any> = {};
        for (const row of result.rows as any[]) settings[row.key] = row.value;
        return NextResponse.json({ ok: true, data: settings });
      }

      // Public: check if user needs to accept policies
      case 'check-acceptance': {
        const admin = await getAdminFromSession(request);
        if (!admin) return NextResponse.json({ ok: true, data: { needsAcceptance: false } });

        const activeDocs = await db.execute(sql`
          SELECT doc_type, version FROM legal_documents WHERE is_active = TRUE AND requires_acceptance = TRUE
        `);
        if (!activeDocs.rows.length) return NextResponse.json({ ok: true, data: { needsAcceptance: false } });

        const acceptances = await db.execute(sql`
          SELECT doc_type, doc_version FROM policy_acceptances WHERE user_id = ${admin.id}
        `);
        const accepted = new Set((acceptances.rows as any[]).map(a => `${a.doc_type}:${a.doc_version}`));
        const needs = (activeDocs.rows as any[]).filter(d => !accepted.has(`${d.doc_type}:${d.version}`));

        return NextResponse.json({ ok: true, data: { needsAcceptance: needs.length > 0, missing: needs } });
      }

      // Admin: get audit logs
      case 'audit-logs': {
        const { admin, error, status } = await requireAdmin(request);
        if (error) return NextResponse.json({ ok: false, error }, { status });
        const { page = 1, limit = 50 } = Object.fromEntries(searchParams);
        const offset = (Number(page) - 1) * Number(limit);
        const result = await db.execute(sql`
          SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ${Number(limit)} OFFSET ${offset}
        `);
        const count = await db.execute(sql`SELECT COUNT(*) as c FROM audit_logs`);
        return NextResponse.json({ ok: true, data: { logs: result.rows, total: Number(count.rows[0]?.c || 0) } });
      }

      // Admin: get all documents (including inactive)
      case 'all-documents': {
        const { admin, error, status } = await requireAdmin(request);
        if (error) return NextResponse.json({ ok: false, error }, { status });
        const result = await db.execute(sql`SELECT * FROM legal_documents ORDER BY doc_type, published_at DESC`);
        return NextResponse.json({ ok: true, data: result.rows });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

// POST — admin mutations
export async function POST(request: Request) {
  const { admin, error, status } = await requireAdmin(request, 'admin');
  if (error) return NextResponse.json({ ok: false, error }, { status });

  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'publish-announcement': {
        await db.execute(sql`
          INSERT INTO announcements (title, content, category, is_pinned, is_published, author_id, author_name, is_scheduled, scheduled_at)
          VALUES (${body.title}, ${body.content}, ${body.category || 'general'}, ${body.is_pinned || false}, ${body.is_published !== false}, ${admin!.id}, ${admin!.name || 'BoxIt'}, ${body.is_scheduled || false}, ${body.scheduled_at || null})
        `);
        await logAudit(admin!.id, admin!.email || '', 'announcement.create', 'announcement', body.title);
        return NextResponse.json({ ok: true });
      }

      case 'edit-announcement': {
        await db.execute(sql`
          UPDATE announcements SET title = ${body.title}, content = ${body.content}, category = ${body.category || 'general'}, is_pinned = ${body.is_pinned || false}, updated_at = NOW()
          WHERE id = ${body.id}
        `);
        await logAudit(admin!.id, admin!.email || '', 'announcement.edit', 'announcement', String(body.id));
        return NextResponse.json({ ok: true });
      }

      case 'delete-announcement': {
        await db.execute(sql`DELETE FROM announcements WHERE id = ${body.id}`);
        await logAudit(admin!.id, admin!.email || '', 'announcement.delete', 'announcement', String(body.id));
        return NextResponse.json({ ok: true });
      }

      case 'upload-document': {
        // Deactivate old version
        await db.execute(sql`UPDATE legal_documents SET is_active = FALSE WHERE doc_type = ${body.doc_type}`);
        await db.execute(sql`
          INSERT INTO legal_documents (doc_type, version, title, file_path, is_active, requires_acceptance, published_by)
          VALUES (${body.doc_type}, ${body.version}, ${body.title || body.doc_type}, ${body.file_path}, TRUE, ${body.requires_acceptance !== false}, ${admin!.id})
        `);
        await logAudit(admin!.id, admin!.email || '', 'document.upload', 'document', `${body.doc_type}:${body.version}`);
        return NextResponse.json({ ok: true });
      }

      case 'update-setting': {
        await db.execute(sql`
          INSERT INTO platform_settings (key, value, updated_by, updated_at) VALUES (${body.key}, ${JSON.stringify(body.value)}, ${admin!.id}, NOW())
          ON CONFLICT (key) DO UPDATE SET value = ${JSON.stringify(body.value)}, updated_by = ${admin!.id}, updated_at = NOW()
        `);
        await logAudit(admin!.id, admin!.email || '', 'setting.update', 'setting', body.key, { value: body.value });
        return NextResponse.json({ ok: true });
      }

      case 'accept-policies': {
        // This is called by regular users, not admins — handled separately
        return NextResponse.json({ ok: false, error: 'Use user endpoint' }, { status: 400 });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

async function getAdminFromSession(request: Request) {
  try {
    const { auth } = await import('@/lib/auth');
    const session = await auth.api.getSession({ headers: request.headers });
    return session?.user || null;
  } catch {
    return null;
  }
}
