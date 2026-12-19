'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase-client';

export default function SignInPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // If already authenticated, route to appropriate page
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        fetch('/api/auth/me')
          .then((r) => r.json())
          .then((json) => {
            if (json.data?.has_identity) {
              window.location.href = '/auth/login';
            } else {
              window.location.href = '/auth/setup';
            }
          })
          .catch(() => setCheckingAuth(false));
      } else {
        setCheckingAuth(false);
      }
    });
  }, []);

  const signInWithGoogle = async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.5 }}>LOADING...</div>
    );
  }

  return (
    <div
      style={{
        background: 'var(--surface, #0d0d0d)',
        border: '1px solid var(--border2, #252525)',
        borderRadius: 12,
        padding: 32,
        width: '100%',
        maxWidth: 420,
      }}
    >
      <div
        style={{
          fontFamily: "'Syne', sans-serif",
          fontSize: 18,
          fontWeight: 800,
          letterSpacing: 4,
          marginBottom: 24,
          textTransform: 'uppercase',
          color: 'var(--white, #fff)',
        }}
      >
        IDENTIFY
      </div>

      <p
        style={{
          fontSize: 12,
          color: 'var(--text2, #aaa)',
          lineHeight: 1.8,
          marginBottom: 28,
        }}
      >
        Sign in with Google to create or recover your anonymous BOX identity.
        Your Google account is never visible to other users.
      </p>

      {error && (
        <div
          style={{
            fontSize: 11,
            color: 'var(--danger, #ff2d55)',
            marginBottom: 16,
            padding: 10,
            border: '1px solid var(--danger, #ff2d55)',
            borderRadius: 6,
          }}
        >
          {error}
        </div>
      )}

      {/* Google Sign-In Button */}
      <button
        onClick={signInWithGoogle}
        disabled={loading}
        style={{
          width: '100%',
          background: '#fff',
          color: '#333',
          border: '1px solid var(--border2, #252525)',
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 13,
          fontWeight: 600,
          padding: 14,
          cursor: 'pointer',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          opacity: loading ? 0.6 : 1,
          transition: 'all .15s',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {loading ? 'REDIRECTING...' : 'SIGN IN WITH GOOGLE'}
      </button>

      <div
        style={{
          marginTop: 24,
          fontSize: 10,
          color: 'var(--muted, #555)',
          textAlign: 'center',
          lineHeight: 1.8,
          letterSpacing: 0.5,
        }}
      >
        We use Google only to verify you are a real person.
        <br />
        Your identity stays anonymous.
      </div>
    </div>
  );
}
