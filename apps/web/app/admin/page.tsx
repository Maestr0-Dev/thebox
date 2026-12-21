'use client';

import { useState, useEffect } from 'react';

type Section = 'dashboard' | 'users' | 'documents' | 'announcements' | 'analytics' | 'settings' | 'audit';

export default function AdminPage() {
  const [section, setSection] = useState<Section>('dashboard');
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/stats').then(r => r.json()).then(j => {
      if (j.ok) { setAdmin({ role: 'admin' }); }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif', color: '#6366f1' }}>Loading...</div>;

  if (!admin) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif', gap: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111318' }}>Access Denied</h1>
      <p style={{ color: '#6b7280' }}>You need admin privileges to access this panel.</p>
      <a href="/box" style={{ color: '#6366f1', textDecoration: 'none', fontWeight: 600 }}>← Back to BoxIt</a>
    </div>
  );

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
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter',sans-serif", background: '#f8f9fb', color: '#111318' }}>
      {/* Sidebar */}
      <aside style={{ width: 240, background: '#fff', borderRight: '1px solid #e5e7eb', padding: '24px 16px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 32, padding: '0 8px' }}>
          <img src="/logo-dark.png" alt="boxit" style={{ height: 24 }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', letterSpacing: 1 }}>ADMIN</span>
        </div>
        {nav.map(n => (
          <button key={n.key} onClick={() => setSection(n.key)} style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px',
            border: 'none', background: section === n.key ? '#eef2ff' : 'transparent',
            color: section === n.key ? '#6366f1' : '#4b5563', fontFamily: 'Inter,sans-serif',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 10, marginBottom: 4, textAlign: 'left',
          }}>
            <i className={`fa-solid ${n.icon}`} style={{ width: 18 }} />
            {n.label}
          </button>
        ))}
        <div style={{ marginTop: 'auto', padding: '16px 8px', borderTop: '1px solid #e5e7eb' }}>
          <a href="/box" style={{ fontSize: 12, color: '#6366f1', textDecoration: 'none', fontWeight: 600 }}>← Back to BoxIt</a>
        </div>
      </aside>

      {/* Main content */}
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
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: '20px 24px', flex: 1, minWidth: 160 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</span>
        <i className={`fa-solid ${icon}`} style={{ color: '#6366f1', fontSize: 14 }} />
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: '#111318' }}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
    </div>
  );
}

function DashboardSection() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { fetch('/api/admin/stats').then(r => r.json()).then(j => j.ok && setStats(j.data)); }, []);

  if (!stats) return <div style={{ padding: 40, color: '#6b7280' }}>Loading statistics...</div>;

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Dashboard</h1>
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

      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>User Registrations (30d)</h3>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            {stats.registrations?.length ? `${stats.registrations.length} days of data` : 'No data yet'}
          </div>
        </div>
        <div style={{ flex: 1, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Message Activity (30d)</h3>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            {stats.messagesByDay?.length ? `${stats.messagesByDay.length} days of data` : 'No data yet'}
          </div>
        </div>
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
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Users</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>{total} registered users</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadUsers(search)}
          placeholder="Search by BOX ID..." style={{ flex: 1, padding: '10px 16px', border: '1px solid #e5e7eb', borderRadius: 12, fontSize: 13, outline: 'none' }} />
        <button onClick={() => loadUsers(search)} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Search</button>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fb' }}>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>BOX ID</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>STATUS</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>CREATED</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>LAST SEEN</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u: any) => (
              <tr key={u.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#6366f1' }}>{u.display_id}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: u.is_suspended ? '#fef2f2' : '#f0fdf4', color: u.is_suspended ? '#dc2626' : '#16a34a' }}>
                    {u.is_suspended ? 'SUSPENDED' : 'ACTIVE'}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{u.last_seen_at ? new Date(u.last_seen_at).toLocaleDateString() : '-'}</td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button onClick={async () => {
                    await fetch('/api/admin/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: u.is_suspended ? 'reactivate' : 'suspend', userId: u.id }) });
                    loadUsers(search);
                  }} style={{ fontSize: 11, fontWeight: 600, padding: '4px 12px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', color: u.is_suspended ? '#16a34a' : '#dc2626' }}>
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
  const [fileUrl, setFileUrl] = useState('');

  const loadDocs = async () => {
    const r = await fetch('/api/admin/content?action=all-documents');
    const j = await r.json();
    if (j.ok) setDocs(j.data);
  };
  useEffect(() => { loadDocs(); }, []);

  const upload = async () => {
    await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upload-document', doc_type: docType, version, file_path: fileUrl, title: docType.replace(/_/g, ' '), requires_acceptance: true }) });
    setVersion(''); setFileUrl(''); loadDocs();
  };

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Legal Documents</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Upload and manage platform policies</p>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Upload New Document</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select value={docType} onChange={e => setDocType(e.target.value)} style={{ padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13 }}>
            <option value="privacy_policy">Privacy Policy</option>
            <option value="terms_of_service">Terms of Service</option>
            <option value="community_guidelines">Community Guidelines</option>
          </select>
          <input value={version} onChange={e => setVersion(e.target.value)} placeholder="Version (e.g. 2.0)" style={{ padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13, width: 140 }} />
          <input value={fileUrl} onChange={e => setFileUrl(e.target.value)} placeholder="PDF URL" style={{ flex: 1, padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13 }} />
          <button onClick={upload} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Publish</button>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, overflow: 'hidden' }}>
        {docs.map((d: any) => (
          <div key={d.id} style={{ padding: '14px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{d.title || d.doc_type} — v{d.version}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>{d.published_at ? new Date(d.published_at).toLocaleDateString() : ''}</div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: d.is_active ? '#f0fdf4' : '#f9fafb', color: d.is_active ? '#16a34a' : '#9ca3af' }}>
              {d.is_active ? 'ACTIVE' : 'INACTIVE'}
            </span>
          </div>
        ))}
        {!docs.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No documents uploaded yet</div>}
      </div>
    </div>
  );
}

function AnnouncementsSection() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');

  const load = async () => {
    const r = await fetch('/api/admin/content?action=announcements');
    const j = await r.json();
    if (j.ok) setAnnouncements(j.data);
  };
  useEffect(() => { load(); }, []);

  const publish = async () => {
    if (!title || !content) return;
    await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish-announcement', title, content, category }) });
    setTitle(''); setContent(''); load();
  };

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Announcements</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Manage the General box — official announcements</p>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Publish Announcement</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Announcement title" style={{ padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13 }} />
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Content..." rows={4} style={{ padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13, resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={category} onChange={e => setCategory(e.target.value)} style={{ padding: '10px 14px', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 13 }}>
              <option value="general">General News</option>
              <option value="product">Product Updates</option>
              <option value="maintenance">Maintenance</option>
              <option value="security">Security</option>
              <option value="important">Important Notices</option>
            </select>
            <button onClick={publish} style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Publish</button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {announcements.map((a: any) => (
          <div key={a.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {a.is_pinned && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', background: '#fef3c7', color: '#d97706', borderRadius: 6 }}>PINNED</span>}
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', background: '#eef2ff', color: '#6366f1', borderRadius: 6 }}>{a.category?.toUpperCase()}</span>
              </div>
              <span style={{ fontSize: 11, color: '#9ca3af' }}>{new Date(a.created_at).toLocaleDateString()}</span>
            </div>
            <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{a.title}</h4>
            <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.6 }}>{a.content}</p>
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>— {a.author_name}</div>
          </div>
        ))}
        {!announcements.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', background: '#fff', borderRadius: 16 }}>No announcements yet</div>}
      </div>
    </div>
  );
}

function AnalyticsSection() {
  return <div><h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Analytics</h1><p style={{ color: '#6b7280' }}>Detailed analytics — coming with dashboard data.</p></div>;
}

function SettingsSection() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const load = async () => { const r = await fetch('/api/admin/content?action=settings'); const j = await r.json(); if (j.ok) setSettings(j.data); };
  useEffect(() => { load(); }, []);

  const toggle = async (key: string, value: any) => {
    await fetch('/api/admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'update-setting', key, value }) });
    load();
  };

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Platform Settings</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Configure platform-wide settings</p>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #f3f4f6' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Maintenance Mode</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Disable platform for maintenance</div>
          </div>
          <button onClick={() => toggle('maintenance_mode', !settings.maintenance_mode)} style={{
            padding: '8px 20px', border: 'none', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            background: settings.maintenance_mode ? '#fef2f2' : '#f0fdf4', color: settings.maintenance_mode ? '#dc2626' : '#16a34a',
          }}>
            {settings.maintenance_mode ? 'ON' : 'OFF'}
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Registration Open</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Allow new user registrations</div>
          </div>
          <button onClick={() => toggle('registration_open', !settings.registration_open)} style={{
            padding: '8px 20px', border: 'none', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            background: settings.registration_open ? '#f0fdf4' : '#fef2f2', color: settings.registration_open ? '#16a34a' : '#dc2626',
          }}>
            {settings.registration_open ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AuditSection() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    fetch('/api/admin/content?action=audit-logs').then(r => r.json()).then(j => {
      if (j.ok) { setLogs(j.data.logs); setTotal(j.data.total); }
    });
  }, []);

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Audit Logs</h1>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>{total} recorded events</p>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fb' }}>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>TIME</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>ADMIN</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>ACTION</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>TARGET</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>OUTCOME</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l: any) => (
              <tr key={l.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                <td style={{ padding: '10px 16px', fontSize: 11, color: '#6b7280' }}>{new Date(l.created_at).toLocaleString()}</td>
                <td style={{ padding: '10px 16px', fontSize: 12 }}>{l.admin_email || l.admin_id}</td>
                <td style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6366f1' }}>{l.action}</td>
                <td style={{ padding: '10px 16px', fontSize: 12, color: '#4b5563' }}>{l.target_type}: {l.target_id}</td>
                <td style={{ padding: '10px 16px' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: '#f0fdf4', color: '#16a34a' }}>{l.outcome}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.length && <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No audit logs yet</div>}
      </div>
    </div>
  );
}
