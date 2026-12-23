'use client';

import { useState, useEffect } from 'react';

export default function AcceptPoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [allChecked, setAllChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [viewingPolicy, setViewingPolicy] = useState<any>(null);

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
        <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Agree to our policies</h1>
        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 24, lineHeight: 1.7 }}>
          To continue using BoxIt, please review and agree to our policies.
        </p>

        {/* Policy links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
          {policies.map(p => (
            <button
              key={p.type}
              onClick={() => setViewingPolicy(p)}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '14px 16px', border: '1px solid #e5e7eb', borderRadius: 12,
                background: '#f8f9fb', cursor: 'pointer', width: '100%', textAlign: 'left',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#111318' }}>{p.title || p.type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>v{p.version}</div>
              </div>
              <i className="fa-solid fa-chevron-right" style={{ color: '#9ca3af', fontSize: 12 }} />
            </button>
          ))}
        </div>

        {/* Policy viewer */}
        {viewingPolicy && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
            <div style={{ background: '#fff', borderRadius: 20, maxWidth: 600, width: '100%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{viewingPolicy.title || viewingPolicy.type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</div>
                <button onClick={() => setViewingPolicy(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#9ca3af' }}>×</button>
              </div>
              <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
                {viewingPolicy.file_path ? (
                  <iframe src={viewingPolicy.file_path} style={{ width: '100%', height: '100%', border: 'none', minHeight: 400 }} />
                ) : (
                  <p style={{ color: '#6b7280', fontSize: 13 }}>Policy content not available yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Single checkbox */}
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 24 }}>
          <input
            type="checkbox"
            checked={allChecked}
            onChange={e => setAllChecked(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: '#6366f1' }}
          />
          <span style={{ fontSize: 13, color: '#4b5563' }}>I have read and agree to all the policies listed above</span>
        </label>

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
