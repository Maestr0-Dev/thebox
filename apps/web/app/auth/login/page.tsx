'use client';

import { useState, useEffect } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [displayId, setDisplayId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json) => {
        if (!json.data?.authenticated) {
          window.location.href = '/auth/signin';
        } else if (!json.data?.has_identity) {
          window.location.href = '/auth/setup';
        } else {
          setDisplayId(json.data.display_id);
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        window.location.href = '/auth/signin';
      });
  }, []);

  const handleLogin = async () => {
    setError('');

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();

      if (!json.ok) {
        setError(json.error || 'Incorrect password.');
        setLoading(false);
        return;
      }

      window.location.href = '/box';
    } catch {
      setError('Could not connect. Please try again.');
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.5 }}>LOADING...</div>;
  }

  return (
    <div
      style={{
        background: 'var(--surface, #0d0d0d)',
        border: '1px solid var(--border2, #252525)',
        borderRadius: 12,
        padding: 28,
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
          marginBottom: 20,
          textTransform: 'uppercase',
          color: 'var(--white, #fff)',
        }}
      >
        WELCOME BACK
      </div>

      {/* BOX ID Display */}
      {displayId && (
        <div
          style={{
            background: 'var(--bg, #000)',
            border: '1px solid var(--border2, #252525)',
            borderRadius: 8,
            padding: 12,
            marginBottom: 20,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 9,
              letterSpacing: 2,
              color: 'var(--muted, #555)',
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            YOUR IDENTITY
          </div>
          <div
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 16,
              fontWeight: 700,
              color: 'var(--blue, #007BFF)',
            }}
          >
            {displayId}
          </div>
        </div>
      )}

      <p style={{ fontSize: 11, color: 'var(--text2, #aaa)', lineHeight: 1.8, marginBottom: 24 }}>
        Enter your password to continue.
      </p>

      {/* Password Field */}
      <div style={{ marginBottom: 20 }}>
        <label
          style={{
            display: 'block',
            fontSize: 9,
            letterSpacing: 3,
            color: 'var(--muted, #555)',
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
          autoFocus
          style={{
            width: '100%',
            background: 'var(--bg, #000)',
            border: '1px solid var(--border2, #252525)',
            color: 'var(--text, #e8e8e8)',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 13,
            padding: '10px 12px',
            outline: 'none',
            borderRadius: 6,
            boxSizing: 'border-box',
          }}
        />
      </div>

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

      <button
        onClick={handleLogin}
        disabled={loading || !password}
        style={{
          width: '100%',
          background: 'var(--blue, #007BFF)',
          color: '#fff',
          border: 'none',
          fontFamily: "'Syne', sans-serif",
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: 4,
          padding: 12,
          cursor: 'pointer',
          textTransform: 'uppercase',
          borderRadius: 8,
          opacity: (loading || !password) ? 0.5 : 1,
        }}
      >
        {loading ? 'VERIFYING...' : 'ENTER THE BOX'}
      </button>

      <div
        style={{
          marginTop: 20,
          fontSize: 10,
          color: 'var(--muted, #555)',
          textAlign: 'center',
          letterSpacing: 0.5,
        }}
      >
        <a
          href="/auth/signin"
          style={{ color: 'var(--blue, #007BFF)', textDecoration: 'none' }}
        >
          ← Sign in with a different account
        </a>
      </div>
    </div>
  );
}
