'use client';

import { useState, useEffect } from 'react';

type Section = 'dashboard' | 'users' | 'documents' | 'announcements' | 'analytics' | 'settings' | 'audit';

export default function AdminPage() {
  const [section, setSection] = useState<Section>('dashboard');
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    fetch('/api/admin/stats').then(r => r.json()).then(j => {
      if (j.ok) {
        setAdmin({ role: 'admin' });
      } else {
        setAttempts(prev => prev + 1);
        // Ban after 3 attempts
        if (attempts >= 2) {
          fetch('/api/admin/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'auto-ban' }),
          }).catch(() => {});
        }
        // Redirect away silently
        window.location.href = '/box';
      }
      setLoading(false);
    }).catch(() => {
      window.location.href = '/box';
    });
  }, []);

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif', color: '#6366f1' }}>Loading...</div>;

  if (!admin) return null;

  const nav: { key: Section; label: string; icon: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'fa-chart-line' },
    { key: 'users', label: 'Users', icon: 'fa-users' },
    { key: 'documents', label: 'Legal Docs', icon: 'fa-file-pdf' },
    { key: 'announcements', label: 'Announcements', icon: 'fa-bullhorn' },
    { key: 'analytics', label: 'Analytics', icon: 'fa-chart-bar' },
    { key: 'settings', label: 'Settings', icon: 'fa-gear' },
    { key: 'audit', label: 'Audit Logs', icon: 'fa-clock-rotate-left' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter',sans-serif", background: '#0a0a0f', color: '#e8e8e8' }}>
      <aside style={{ width: 240, background: '#0f0f14', borderRight: '1px solid #1a1a22', padding: '24px 16px', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 32, padding: '0 8px' }}>
          <img src="/logo-dark.png" alt="boxit" style={{ height: 24 }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', letterSpacing: 1 }}>ADMIN</span>
        </div>
        {nav.map(n => (
          <button key={n.key} onClick={() => setSection(n.key)} style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px',
            border: 'none', background: section === n.key ? '#1a1a22' : 'transparent',
            color: section === n.key ? '#6366f1' : '#9ca3af', fontFamily: 'Inter,sans-serif',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 10, marginBottom: 4, textAlign: 'left',
          }}>
            <i className={`fa-solid ${n.icon}`} style={{ width: 18 }} />
            {n.label}
          </button>
        ))}
        <div style={{ marginTop: 'auto', padding: '16px 8px', borderTop: '1px solid #1a1a22' }}>
          <a href="/box" style={{ fontSize: 12, color: '#6366f1', textDecoration: 'none', fontWeight: 600 }}>← Back to BoxIt</a>
        </div>
      </aside>

      <main style={{ flex: 1, padding: '32px 40px', maxWidth: 1200 }}>
        {section === 'dashboard' && <DashboardSection />}
        {section === 'users' && <UsersSection />}
        {section === 'documents' && <DocumentsSection />}
        {section === 'announcements' && <AnnouncementsSection />}
        {section === 'analytics' && <AnalyticsSection />}
        {section === 'settings' && <SettingsSection />}
        {section === 'audit' && <AuditSection />}
      </main>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: string }) {
  return (
    <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, padding: '20px 24px', flex: 1, minWidth: 160 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</span>
        <i className={`fa-solid ${icon}`} style={{ color: '#6366f1', fontSize: 14 }} />
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: '#e8e8e8' }}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
    </div>
  );
}

function DashboardSection() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { fetch('/api/admin/stats').then(r => r.json()).then(j => j.ok && setStats(j.data)); }, []);
  if (!stats) return <div style={{ padding: 40, color: '#6b7280' }}>Loading...</div>;
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, color: '#e8e8e8' }}>Dashboard</h1>
      <p style={{ color: '#6b7280', marginBottom: 28 }}>Real-time platform statistics</p>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 28 }}>
        <StatCard label="Total Users" value={stats.totalUsers} icon="fa-users" />
        <StatCard label="DAU" value={stats.dau} icon="fa-user-check" />
        <StatCard label="WAU" value={stats.wau} icon="fa-chart-line" />
        <StatCard label="MAU" value={stats.mau} icon="fa-chart-bar" />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 28 }}>
        <StatCard label="New Today" value={stats.newRegistrations} icon="fa-user-plus" />
        <StatCard label="Total Boxes" value={stats.totalBoxes} icon="fa-box" />
        <StatCard label="Total Messages" value={stats.totalMessages} icon="fa-message" />
        <StatCard label="Suspended" value={stats.suspendedAccounts} icon="fa-ban" />
      </div>
    </div>
  );
}

function UsersSection() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const loadUsers = async (q = '') => {
    const r = await fetch('/api/admin/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'search', query: q }) });
    const j = await r.json();
    if (j.ok) { setUsers(j.data.users); setTotal(j.data.total); }
  };
  useEffect(() => { loadUsers(); }, []);
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, color: '#e8e8e8' }}>Users</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>{total} registered</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadUsers(search)} placeholder="Search BOX ID..." style={{ flex: 1, padding: '10px 16px', background: '#151520', border: '1px solid #1a1a22', borderRadius: 12, fontSize: 13, color: '#e8e8e8', outline: 'none' }} />
        <button onClick={() => loadUsers(search)} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Search</button>
      </div>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: '#0f0f14' }}>
            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>BOX ID</th>
            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>STATUS</th>
            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>CREATED</th>
            <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>ACTIONS</th>
          </tr></thead>
          <tbody>
            {users.map((u: any) => (
              <tr key={u.id} style={{ borderTop: '1px solid #1a1a22' }}>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#6366f1' }}>{u.display_id}</td>
                <td style={{ padding: '12px 16px' }}><span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: u.is_suspended ? '#451a1a' : '#0a3a2a', color: u.is_suspended ? '#f87171' : '#4ade80' }}>{u.is_suspended ? 'SUSPENDED' : 'ACTIVE'}</span></td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button onClick={async () => { await fetch('/api/admin/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: u.is_suspended ? 'reactivate' : 'suspend', userId: u.id }) }); loadUsers(search); }} style={{ fontSize: 11, fontWeight: 600, padding: '4px 12px', border: '1px solid #1a1a22', borderRadius: 8, background: '#0f0f14', cursor: 'pointer', color: u.is_suspended ? '#4ade80' : '#f87171' }}>
                    {u.is_suspended ? 'Reactivate' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No users found</div>}
      </div>
    </div>
  );
}

function DocumentsSection() {
  const [docs, setDocs] = useState<any[]>([]);
  const [docType, setDocType] = useState('privacy_policy');
  const [version, setVersion] = useState('');
  const [fileName, setFileName] = useState('');
  const loadDocs = async () => { const r = await fetch('/api/admin/content?action=all-documents'); const j = await r.json(); if (j.ok) setDocs(j.data); };
  useEffect(() => { loadDocs(); }, []);
  const upload = async () => {
    if (!version || !fileName) return;
    await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upload-document', doc_type: docType, version, file_path: '/uploads/docs/' + fileName, title: docType.replace(/_/g, ' '), requires_acceptance: true }) });
    setVersion(''); setFileName(''); loadDocs();
  };
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, color: '#e8e8e8' }}>Legal Documents</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Upload and manage platform policies</p>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, padding: 24, marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: '#e8e8e8' }}>Upload New Document (PDF)</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select value={docType} onChange={e => setDocType(e.target.value)} style={{ padding: '10px 14px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 13, color: '#e8e8e8' }}>
            <option value="privacy_policy">Privacy Policy</option>
            <option value="terms_of_service">Terms of Service</option>
            <option value="community_guidelines">Community Guidelines</option>
          </select>
          <input value={version} onChange={e => setVersion(e.target.value)} placeholder="Version (e.g. 2.0)" style={{ padding: '10px 14px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 13, color: '#e8e8e8', width: 140 }} />
          <input type="file" accept=".pdf" onChange={e => { const f = e.target.files?.[0]; if (f) { setFileName(f.name); const fd = new FormData(); fd.append('file', f); fd.append('doc_type', docType); fd.append('version', version); fetch('/api/admin/content', { method: 'POST', body: fd }); } }} style={{ padding: '8px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 12, color: '#9ca3af' }} />
          <button onClick={upload} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Publish</button>
        </div>
      </div>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, overflow: 'hidden' }}>
        {docs.map((d: any) => (
          <div key={d.id} style={{ padding: '14px 20px', borderBottom: '1px solid #1a1a22', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontWeight: 600, fontSize: 13, color: '#e8e8e8' }}>{d.title || d.doc_type} — v{d.version}</div><div style={{ fontSize: 11, color: '#6b7280' }}>{d.published_at ? new Date(d.published_at).toLocaleDateString() : ''}</div></div>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: d.is_active ? '#0a3a2a' : '#1a1a22', color: d.is_active ? '#4ade80' : '#6b7280' }}>{d.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
          </div>
        ))}
        {!docs.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No documents</div>}
      </div>
    </div>
  );
}

function AnnouncementsSection() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const load = async () => { const r = await fetch('/api/admin/content?action=announcements'); const j = await r.json(); if (j.ok) setAnnouncements(j.data); };
  useEffect(() => { load(); }, []);
  const publish = async () => {
    if (!title || !content) return;
    await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish-announcement', title, content, category }) });
    setTitle(''); setContent(''); load();
  };
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, color: '#e8e8e8' }}>Announcements</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Published as popups on user login</p>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" style={{ padding: '10px 14px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 13, color: '#e8e8e8' }} />
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Content..." rows={4} style={{ padding: '10px 14px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 13, color: '#e8e8e8', resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={category} onChange={e => setCategory(e.target.value)} style={{ padding: '10px 14px', background: '#0f0f14', border: '1px solid #1a1a22', borderRadius: 10, fontSize: 13, color: '#e8e8e8' }}>
              <option value="general">General</option><option value="product">Product</option><option value="maintenance">Maintenance</option><option value="security">Security</option><option value="important">Important</option>
            </select>
            <button onClick={publish} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Publish</button>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {announcements.map((a: any) => (
          <div key={a.id} style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', background: '#1a1a22', color: '#6366f1', borderRadius: 6 }}>{a.category?.toUpperCase()}</span>
              <span style={{ fontSize: 11, color: '#6b7280' }}>{new Date(a.created_at).toLocaleDateString()}</span>
            </div>
            <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6, color: '#e8e8e8' }}>{a.title}</h4>
            <p style={{ fontSize: 13, color: '#9ca3af', lineHeight: 1.6 }}>{a.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsSection() { return <div><h1 style={{ fontSize: 28, fontWeight: 800, color: '#e8e8e8', marginBottom: 8 }}>Analytics</h1><p style={{ color: '#6b7280' }}>Coming soon</p></div>; }

function SettingsSection() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const load = async () => { const r = await fetch('/api/admin/content?action=settings'); const j = await r.json(); if (j.ok) setSettings(j.data); };
  useEffect(() => { load(); }, []);
  const toggle = async (key: string, value: any) => { await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'update-setting', key, value }) }); load(); };
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#e8e8e8', marginBottom: 8 }}>Settings</h1>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, padding: 24 }}>
        {['maintenance_mode', 'registration_open'].map(key => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #1a1a22' }}>
            <div><div style={{ fontWeight: 600, fontSize: 14, color: '#e8e8e8' }}>{key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</div></div>
            <button onClick={() => toggle(key, !settings[key])} style={{ padding: '8px 20px', border: 'none', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: settings[key] ? '#0a3a2a' : '#451a1a', color: settings[key] ? '#4ade80' : '#f87171' }}>{settings[key] ? 'ON' : 'OFF'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuditSection() {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => { fetch('/api/admin/content?action=audit-logs').then(r => r.json()).then(j => j.ok && setLogs(j.data.logs)); }, []);
  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#e8e8e8', marginBottom: 8 }}>Audit Logs</h1>
      <div style={{ background: '#151520', border: '1px solid #1a1a22', borderRadius: 16, overflow: 'hidden' }}>
        {logs.map((l: any) => (
          <div key={l.id} style={{ padding: '12px 20px', borderBottom: '1px solid #1a1a22', display: 'flex', justifyContent: 'space-between' }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: '#6366f1' }}>{l.action}</div><div style={{ fontSize: 11, color: '#6b7280' }}>{l.target_type}: {l.target_id}</div></div>
            <div style={{ fontSize: 11, color: '#6b7280' }}>{new Date(l.created_at).toLocaleString()}</div>
          </div>
        ))}
        {!logs.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No logs</div>}
      </div>
    </div>
  );
}
