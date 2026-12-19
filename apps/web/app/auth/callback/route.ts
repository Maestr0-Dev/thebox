import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/signin?error=no_code`);
  }

  const cookieStore = await cookies();

  // Create response with cookies
  const response = NextResponse.redirect(`${origin}/auth/setup`);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            // Also set on the response
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { error, data } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error('OAuth exchange error:', error);
    return NextResponse.redirect(`${origin}/auth/signin?error=exchange_failed`);
  }

  const userId = data.user?.id;
  if (!userId) {
    return NextResponse.redirect(`${origin}/auth/signin?error=no_user`);
  }

  // Check if user has an existing BOX identity
  const { data: profile } = await supabase
    .from('users')
    .select('display_id')
    .eq('id', userId)
    .single();

  // Update redirect URL based on identity status
  const redirectPath = profile ? '/auth/login' : '/auth/setup';
  const finalResponse = NextResponse.redirect(`${origin}${redirectPath}`);

  // Copy all cookies to final response
  cookieStore.getAll().forEach((cookie) => {
    finalResponse.cookies.set(cookie.name, cookie.value, cookie);
  });

  return finalResponse;
}
