import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

export async function getAdminUser(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return null;

    const result = await db.execute(
      sql`SELECT role, is_active FROM admin_roles WHERE user_id = ${session.user.id} AND is_active = TRUE LIMIT 1`
    );
    if (!result.rows.length) return null;

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: result.rows[0].role as 'super_admin' | 'admin' | 'moderator',
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(request: Request, minRole?: 'super_admin' | 'admin') {
  const admin = await getAdminUser(request);
  if (!admin) return { admin: null, error: 'Not authorized', status: 403 };

  if (minRole === 'super_admin' && admin.role !== 'super_admin') {
    return { admin: null, error: 'Super admin access required', status: 403 };
  }
  if (minRole === 'admin' && admin.role === 'moderator') {
    return { admin: null, error: 'Admin access required', status: 403 };
  }

  return { admin, error: null, status: 200 };
}

export async function logAudit(adminId: string, adminEmail: string, action: string, targetType: string, targetId: string, details: any = {}, outcome = 'success') {
  try {
    await db.execute(
      sql`INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, details, outcome)
      VALUES (${adminId}, ${adminEmail}, ${action}, ${targetType}, ${targetId}, ${JSON.stringify(details)}, ${outcome})`
    );
  } catch {}
}
