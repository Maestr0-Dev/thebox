'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase-client';

export default function CreateIdentityPage() {
  const [seed, setSeed] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [ageOk, setAgeOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setError('');

    if (!seed || seed.length < 6) {
      setError('Secret phrase must be at least 6 characters.');
      return;
    }
    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== password2) {
      setError('Passwords do not match.');
      return;
    }
    if (!ageOk) {
      setError('You must confirm you are 13 or older.');
      return;
    }
    if (!termsOk) {
      setError('You must agree to the Terms & Conditions.');
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setError('You must sign in with Google first.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/create-identity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seed,
          password,
          age_confirmed: true,
          terms_version: '1.0',
        }),
      });
      const json = await res.json();

      if (!json.ok) {
        setError(json.error || 'Failed to create identity.');
        setLoading(false);
        return;
      }

      window.location.href = '/box';
    } catch {
      setError('Could not connect. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        background: 'var(--bg)',
        color: 'var(--text)',
      }}
    >
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 28, fontWeight: 800, letterSpacing: 5, marginBottom: 8 }}>
        THE<span style={{ color: 'var(--blue)' }}>BOX</span>
      </div>
      <p style={{ color: 'var(--muted)', letterSpacing: 3, fontSize: 10, textTransform: 'uppercase', marginBottom: 32 }}>
        Create Your Anonymous Identity
      </p>

      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border2)',
          borderRadius: 10,
          padding: 28,
          width: '100%',
          maxWidth: 420,
        }}
      >
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 800, letterSpacing: 4, marginBottom: 20, textTransform: 'uppercase' }}>
          CREATE IDENTITY
        </div>

        <p style={{ fontSize: 11, color: 'var(--text2)', lineHeight: 1.8, marginBottom: 16 }}>
          Choose a secret phrase and password. Your seed is never stored — only the derived BOX ID.
        </p>
        <p style={{ fontSize: 11, color: 'var(--warn)', lineHeight: 1.8, marginBottom: 20 }}>
          ⚠ Write them down somewhere safe — if you lose them, your account cannot be recovered.
        </p>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 5 }}>
            Secret Phrase
          </label>
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="choose a long unique phrase…"
            style={{
              width: '100%', background: 'var(--bg)', border: '1px solid var(--border2)',
              color: 'var(--text)', fontFamily: "'IBM Plex Mono',monospace", fontSize: 12,
              padding: '8px 12px', outline: 'none', borderRadius: 5,
            }}
          />
          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
            The longer and more unique, the better. This is never saved anywhere.
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 5 }}>
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{
              width: '100%', background: 'var(--bg)', border: '1px solid var(--border2)',
              color: 'var(--text)', fontFamily: "'IBM Plex Mono',monospace", fontSize: 12,
              padding: '8px 12px', outline: 'none', borderRadius: 5,
            }}
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 5 }}>
            Confirm Password
          </label>
          <input
            type="password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            placeholder="••••••••"
            style={{
              width: '100%', background: 'var(--bg)', border: '1px solid var(--border2)',
              color: 'var(--text)', fontFamily: "'IBM Plex Mono',monospace", fontSize: 12,
              padding: '8px 12px', outline: 'none', borderRadius: 5,
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, cursor: 'pointer' }} onClick={() => setAgeOk(!ageOk)}>
          <input type="checkbox" checked={ageOk} readOnly style={{ width: 14, height: 14, accentColor: 'var(--blue)' }} />
          <span style={{ fontSize: 11, color: 'var(--text2)' }}>I confirm that I am 13 years of age or older</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, cursor: 'pointer' }} onClick={() => setTermsOk(!termsOk)}>
          <input type="checkbox" checked={termsOk} readOnly style={{ width: 14, height: 14, accentColor: 'var(--blue)' }} />
          <span style={{ fontSize: 11, color: 'var(--text2)' }}>
            I have read and agree to the <span style={{ color: 'var(--blue)', textDecoration: 'underline', cursor: 'pointer' }}>Terms &amp; Conditions</span>
          </span>
        </div>

        {error && (
          <div style={{ fontSize: 11, color: 'var(--danger)', margin: '12px 0', padding: 8, border: '1px solid var(--danger)', borderRadius: 5 }}>
            {error}
          </div>
        )}

        <button
          onClick={handleCreate}
          disabled={loading}
          style={{
            width: '100%',
            background: 'var(--blue)',
            color: '#fff',
            border: 'none',
            fontFamily: "'Syne',sans-serif",
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: 4,
            padding: 12,
            cursor: 'pointer',
            textTransform: 'uppercase',
            borderRadius: 7,
            marginTop: 6,
            opacity: loading ? 0.5 : 1,
          }}
        >
          {loading ? 'CREATING…' : 'CREATE MY IDENTITY'}
        </button>
      </div>
    </div>
  );
}
