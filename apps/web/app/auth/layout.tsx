import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        background: 'var(--bg, #000)',
        color: 'var(--text, #e8e8e8)',
      }}
    >
      {/* Logo */}
      <a
        href="/box"
        style={{
          fontFamily: "'Syne', sans-serif",
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: 5,
          marginBottom: 8,
          color: 'var(--white, #fff)',
          textDecoration: 'none',
        }}
      >
        THE<span style={{ color: 'var(--blue, #007BFF)' }}>BOX</span>
      </a>
      <p
        style={{
          color: 'var(--muted, #555)',
          letterSpacing: 3,
          fontSize: 10,
          textTransform: 'uppercase',
          marginBottom: 32,
        }}
      >
        Nothing Leaves The Box
      </p>

      {children}
    </div>
  );
}
