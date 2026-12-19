import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Better Auth API handler.
 * Handles all authentication endpoints:
 *   POST /api/auth/[...all] - sign-in, sign-up, sign-out, etc.
 */
export async function POST(request: NextRequest) {
  return auth.handler(request);
}

export async function GET(request: NextRequest) {
  return auth.handler(request);
}
