'use client';

import { useState, useEffect } from 'react';

export default function AcceptPoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/policy-acceptance').then(r => r.json()).then(j => {
      if (j.ok && j.data?.needsAcceptance) {
        setPolicies(j.data.missing || []);
      } else {
        window.location.href = '/box';
      }
      setLoading(false);
    });
  }, []);

  const handleAccept = async () => {
    setSubmitting(true);
    const acceptances = policies.map(p => ({ doc_type: p.type, doc_version: p.version }));
    await fetch('/api/policy-acceptance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acceptances }),
    });
    window.location.href = '/box';
  };

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif' }}>Loading...</div>;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f8f9fb', fontFamily: "'Inter',sans-serif" }}>
      <img src="/logo-light.png" alt="boxit" style={{ height: 48, marginBottom: 32 }} />
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 20, padding: 32, maxWidth: 440, width: '100%' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8, color: '#111318' }}>Agree to our policies</h1>
        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 24, lineHeight: 1.7 }}>
          Please review and agree to the following policies to continue.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
          {policies.map(p => (
            <a key={p.type} href={p.file_path || '#'} target="_blank" rel="noopener" style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
              border: '1px solid #e5e7eb', borderRadius: 12, textDecoration: 'none',
              color: '#6366f1', fontWeight: 600, fontSize: 14,
            }}>
              <i className="fa-solid fa-file-lines" />
              <span style={{ flex: 1 }}>{p.title || p.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
              <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: 11 }} />
            </a>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 20, padding: '12px 16px', background: '#f8f9fb', borderRadius: 12 }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#6366f1' }} />
          <span style={{ fontSize: 13, color: '#111318', fontWeight: 500 }}>I have read and agree to all the policies above</span>
        </label>

        <button
          onClick={handleAccept}
          disabled={!agreed || submitting}
          style={{
            width: '100%', padding: '14px', background: agreed ? '#6366f1' : '#d1d5db',
            color: '#fff', border: 'none', borderRadius: 14, fontSize: 14, fontWeight: 700,
            cursor: agreed ? 'pointer' : 'not-allowed',
          }}
        >
          {submitting ? 'ACCEPTING...' : 'ACCEPT AND CONTINUE'}
        </button>
      </div>
    </div>
  );
}
