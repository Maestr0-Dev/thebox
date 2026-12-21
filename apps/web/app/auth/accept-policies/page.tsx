'use client';

import { useState, useEffect } from 'react';

export default function AcceptPoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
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

  const allChecked = policies.length > 0 && policies.every(p => accepted[p.type]);

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif' }}>Loading...</div>;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f8f9fb', fontFamily: "'Inter',sans-serif" }}>
      <img src="/logo-light.png" alt="boxit" style={{ height: 40, marginBottom: 24 }} />
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 20, padding: 32, maxWidth: 480, width: '100%' }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Accept Our Policies</h1>
        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 24, lineHeight: 1.7 }}>
          Before continuing, please read and accept the following BoxIt policies.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
          {policies.map(p => (
            <div key={p.type} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{p.title || p.type.replace(/_/g, ' ')}</div>
                  <div style={{ fontSize: 11, color: '#9ca3af' }}>Version {p.version}</div>
                </div>
                {p.file_path && (
                  <a href={p.file_path} target="_blank" rel="noopener" style={{ fontSize: 11, color: '#6366f1', fontWeight: 600, textDecoration: 'none' }}>
                    <i className="fa-solid fa-file-pdf" /> View PDF
                  </a>
                )}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!accepted[p.type]}
                  onChange={e => setAccepted(prev => ({ ...prev, [p.type]: e.target.checked }))}
                  style={{ width: 16, height: 16, accentColor: '#6366f1' }}
                />
                <span style={{ fontSize: 12, color: '#4b5563' }}>I have read and accept the {p.title || p.type.replace(/_/g, ' ')}</span>
              </label>
            </div>
          ))}
        </div>

        <button
          onClick={handleAccept}
          disabled={!allChecked || submitting}
          style={{
            width: '100%', padding: '14px', background: allChecked ? '#6366f1' : '#d1d5db',
            color: '#fff', border: 'none', borderRadius: 14, fontSize: 14, fontWeight: 700,
            cursor: allChecked ? 'pointer' : 'not-allowed',
          }}
        >
          {submitting ? 'ACCEPTING...' : 'ACCEPT AND CONTINUE'}
        </button>
      </div>
    </div>
  );
}
