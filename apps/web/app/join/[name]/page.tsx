import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  let boxName = decodeURIComponent(name || '');
  try { const d = atob(boxName); boxName = d.split(':')[0]; } catch {}
  return {
    title: `Join #${boxName} on boxit`,
    description: `You're invited to join the conversation called "${boxName}".`,
    openGraph: {
      title: `Join #${boxName} on boxit`,
      description: `You're invited to join the conversation called "${boxName}".`,
      images: ['/logo-light.png'],
      type: 'website',
    },
  };
}

export default async function JoinPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  let boxName = decodeURIComponent(name || '');
  try { const d = atob(boxName); boxName = d.split(':')[0]; } catch {}

  // Verify box exists — never show invitation for deleted/nonexistent boxes
  let boxExists = false;
  try {
    const result = await db.select({ id: topics.id }).from(topics).where(eq(topics.name, boxName)).limit(1);
    boxExists = result.length > 0;
  } catch {
    boxExists = false;
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: '2rem',
      background: '#f8f9fb', fontFamily: "'Inter', sans-serif",
    }}>
      <img src="/logo-light.png" alt="boxit" style={{ height: 48, marginBottom: 32 }} />

      <div style={{
        background: '#fff', border: '1px solid #e5e7eb', borderRadius: 20,
        padding: '32px 40px', textAlign: 'center', maxWidth: 420, width: '100%',
        boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
      }}>
        {boxExists ? (
          <>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111318', marginBottom: 8 }}>
              You're invited to join
            </div>
            <div style={{
              fontSize: 22, fontWeight: 800, color: '#6366f1', marginBottom: 16,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              maxWidth: '100%', padding: '0 8px',
            }}>
              #{boxName}
            </div>
            <div style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.7, marginBottom: 24 }}>
              Join the conversation and talk freely.
            </div>
            <a
              href={`/box?topic=${encodeURIComponent(boxName)}`}
              style={{
                display: 'inline-block', background: 'linear-gradient(135deg, #e879a0, #a855f7, #f97316, #3b82f6)',
                color: '#fff', border: 'none', fontFamily: "'Inter', sans-serif",
                fontSize: 15, fontWeight: 700, padding: '14px 32px', borderRadius: 14,
                cursor: 'pointer', textDecoration: 'none',
              }}
            >
              Join the Conversation
            </a>
          </>
        ) : (
          <>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🚫</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#111318', marginBottom: 8 }}>
              This box is no longer available
            </div>
            <div style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.7, marginBottom: 24 }}>
              The conversation you're looking for has been deleted or doesn't exist.
            </div>
            <a
              href="/box"
              style={{
                display: 'inline-block', background: '#6366f1', color: '#fff',
                fontFamily: "'Inter', sans-serif", fontSize: 14, fontWeight: 600,
                padding: '12px 28px', borderRadius: 14, textDecoration: 'none',
              }}
            >
              Go to BoxIt
            </a>
          </>
        )}
      </div>

      <div style={{ marginTop: 24, fontSize: 12, color: '#9ca3af', letterSpacing: 1 }}>
        create a chat. share the link. talk freely.
      </div>
    </div>
  );
}
