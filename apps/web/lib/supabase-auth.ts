import { auth } from './auth';

export interface GoogleUser {
  id: string;
  googleSub: string;
  email?: string;
}

/**
 * Get current session user from Better Auth.
 */
export async function getGoogleUser(): Promise<GoogleUser | null> {
  try {
    const session = await auth.api.getSession({
      headers: new Headers(),
    });
    if (!session?.user) return null;
    return {
      id: session.user.id,
      googleSub: (session.user as any).googleSub || session.user.id,
      email: session.user.email || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Get current user's BOX identity from database.
 */
export async function getCurrentIdentity() {
  const user = await getGoogleUser();
  if (!user) return null;

  const { db } = await import('./db');
  const { users } = await import('./schema');
  const { eq } = await import('drizzle-orm');

  const result = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  return result[0] || null;
}

export async function createSupabaseServer() {
  // Compatibility stub — use db directly instead
  const { db } = await import('./db');
  return db;
}
