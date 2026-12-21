import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin, logAudit } from '@/lib/admin-auth';
import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// GET /api/admin/stats — real platform statistics
export async function GET(request: Request) {
  const { admin, error, status } = await requireAdmin(request);
  if (error) return NextResponse.json({ ok: false, error }, { status });

  try {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [users, activeDay, activeWeek, activeMonth, newUsers, boxes, messages, suspended] = await Promise.all([
      db.execute(sql`SELECT COUNT(*) as c FROM users`),
      db.execute(sql`SELECT COUNT(DISTINCT user_id) as c FROM posts WHERE created_at > ${dayAgo}`),
      db.execute(sql`SELECT COUNT(DISTINCT user_id) as c FROM posts WHERE created_at > ${weekAgo}`),
      db.execute(sql`SELECT COUNT(DISTINCT user_id) as c FROM posts WHERE created_at > ${monthAgo}`),
      db.execute(sql`SELECT COUNT(*) as c FROM users WHERE created_at > ${dayAgo}`),
      db.execute(sql`SELECT COUNT(*) as c FROM topics`),
      db.execute(sql`SELECT COUNT(*) as c FROM posts`),
      db.execute(sql`SELECT COUNT(*) as c FROM users WHERE is_suspended = TRUE`),
    ]);

    // User registrations over time (last 30 days)
    const registrations = await db.execute(sql`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM users WHERE created_at > ${monthAgo}
      GROUP BY DATE(created_at) ORDER BY date
    `);

    // Message activity over time
    const messagesByDay = await db.execute(sql`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM posts WHERE created_at > ${monthAgo}
      GROUP BY DATE(created_at) ORDER BY date
    `);

    // Box creation over time
    const boxesByDay = await db.execute(sql`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM topics WHERE created_at > ${monthAgo}
      GROUP BY DATE(created_at) ORDER BY date
    `);

    return NextResponse.json({
      ok: true,
      data: {
        totalUsers: Number(users.rows[0]?.c || 0),
        dau: Number(activeDay.rows[0]?.c || 0),
        wau: Number(activeWeek.rows[0]?.c || 0),
        mau: Number(activeMonth.rows[0]?.c || 0),
        newRegistrations: Number(newUsers.rows[0]?.c || 0),
        totalBoxes: Number(boxes.rows[0]?.c || 0),
        totalMessages: Number(messages.rows[0]?.c || 0),
        suspendedAccounts: Number(suspended.rows[0]?.c || 0),
        registrations: registrations.rows,
        messagesByDay: messagesByDay.rows,
        boxesByDay: boxesByDay.rows,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

// GET /api/admin/users — user management
export async function POST(request: Request) {
  const { admin, error, status } = await requireAdmin(request, 'admin');
  if (error) return NextResponse.json({ ok: false, error }, { status });

  try {
    const { action, ...body } = await request.json();

    switch (action) {
      case 'search': {
        const { query = '', page = 1, limit = 20 } = body;
        const offset = (page - 1) * limit;
        const users = await db.execute(sql`
          SELECT id, display_id, email, created_at, last_seen_at, is_suspended
          FROM users
          WHERE display_id ILIKE ${'%' + query + '%'}
          ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}
        `);
        const count = await db.execute(sql`SELECT COUNT(*) as c FROM users WHERE display_id ILIKE ${'%' + query + '%'}`);
        return NextResponse.json({ ok: true, data: { users: users.rows, total: Number(count.rows[0]?.c || 0) } });
      }

      case 'suspend': {
        await db.execute(sql`UPDATE users SET is_suspended = TRUE WHERE id = ${body.userId}`);
        await logAudit(admin!.id, admin!.email || '', 'user.suspend', 'user', body.userId, { reason: body.reason });
        return NextResponse.json({ ok: true });
      }

      case 'reactivate': {
        await db.execute(sql`UPDATE users SET is_suspended = FALSE WHERE id = ${body.userId}`);
        await logAudit(admin!.id, admin!.email || '', 'user.reactivate', 'user', body.userId);
        return NextResponse.json({ ok: true });
      }

      case 'add_note': {
        await db.execute(sql`UPDATE users SET admin_notes = ${body.note} WHERE id = ${body.userId}`);
        await logAudit(admin!.id, admin!.email || '', 'user.add_note', 'user', body.userId);
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
