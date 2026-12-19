'use client';

import { useState, useEffect } from 'react';

export default function SetupPage() {
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [displayId, setDisplayId] = useState<string | null>(null);
  const [created, setCreated] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json) => {
        if (!json.data?.authenticated) {
          window.location.href = '/auth/signin';
        } else if (json.data?.has_identity) {
          window.location.href = '/box';
        } else {
          setCheckingAuth(false);
        }
      })
      .catch(() => setCheckingAuth(false));
  }, []);

  const handleSetup = async () => {
    setError('');

    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== password2) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();

      if (!json.ok) {
        setError(json.error || 'Failed to create identity.');
        setLoading(false);
        return;
      }

      setDisplayId(json.data.display_id);
      setCreated(true);
      setTimeout(() => {
        window.location.href = '/box';
      }, 2500);
    } catch {
      setError('Could not connect. Please try again.');
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.5 }}>LOADING...</div>;
  }

  if (created && displayId) {
    return (
      <div
        style={{
          background: 'var(--surface, #0d0d0d)',
          border: '1px solid var(--border2, #252525)',
          borderRadius: 12,
          padding: 32,
          width: '100%',
          maxWidth: 420,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 24, marginBottom: 16 }}>✅</div>
        <div
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: 3,
            marginBottom: 16,
            color: 'var(--white, #fff)',
            textTransform: 'uppercase',
          }}
        >
          IDENTITY CREATED
        </div>
        <div
          style={{
            background: 'var(--bg, #000)',
            border: '1px solid var(--border2, #252525)',
            borderRadius: 8,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 22,
              fontWeight: 700,
              color: 'var(--blue, #007BFF)',
            }}
          >
            {displayId}
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text2, #aaa)', lineHeight: 1.8 }}>
          Your BOX ID is ready. Redirecting you to TheBox...
        </div>
      </div>
    );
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
        CREATE YOUR IDENTITY
      </div>

      <p style={{ fontSize: 11, color: 'var(--text2, #aaa)', lineHeight: 1.8, marginBottom: 20 }}>
        Your BOX ID will be generated automatically. Choose a password to protect it.
      </p>
      <p style={{ fontSize: 11, color: 'var(--warn, #ff9500)', lineHeight: 1.8, marginBottom: 24 }}>
        ⚠ Write your password down somewhere safe — if you lose it, you'll need to reset via Google.
      </p>

      {/* Password Fields */}
      <div style={{ marginBottom: 16 }}>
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

      <div style={{ marginBottom: 24 }}>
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
          Confirm Password
        </label>
        <input
          type="password"
          value={password2}
          onChange={(e) => setPassword2(e.target.value)}
          placeholder="••••••••"
          onKeyDown={(e) => { if (e.key === 'Enter') handleSetup(); }}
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
        onClick={handleSetup}
        disabled={loading || !password || !password2}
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
          opacity: (loading || !password || !password2) ? 0.5 : 1,
        }}
      >
        {loading ? 'CREATING...' : 'CREATE MY IDENTITY'}
      </button>
    </div>
  );
}
