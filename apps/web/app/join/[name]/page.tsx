import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const boxName = decodeURIComponent(name || '');
  
  return {
    title: `Join #${boxName} on boxit`,
    description: `You're invited to join the conversation called "${boxName}". Click to join and talk freely.`,
    openGraph: {
      title: `Join #${boxName} on boxit`,
      description: `You're invited to join the conversation called "${boxName}". Click to join and talk freely.`,
      images: ['/logo.png'],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `Join #${boxName} on boxit`,
      description: `You're invited to join the conversation called "${boxName}".`,
      images: ['/logo.png'],
    },
  };
}

export default async function JoinPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const boxName = decodeURIComponent(name || '');

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f8f9fb',
      fontFamily: "'Inter', sans-serif",
      padding: '2rem',
    }}>
      {/* Logo */}
      <div style={{
        fontSize: 42,
        fontWeight: 800,
        letterSpacing: -1,
        color: '#111318',
        marginBottom: 8,
      }}>
        box<span style={{ position: 'relative' }}>i<span style={{
          position: 'absolute',
          top: -4,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #e879a0, #a855f7, #f97316, #3b82f6)',
        }}></span></span>t
      </div>

      {/* Invitation message */}
      <div style={{
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: 20,
        padding: '32px 40px',
        textAlign: 'center',
        maxWidth: 480,
        width: '100%',
        boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
      }}>
        <div style={{
          fontSize: 15,
          fontWeight: 600,
          color: '#111318',
          marginBottom: 8,
        }}>
          You're invited to join the conversation
        </div>
        <div style={{
          fontSize: 28,
          fontWeight: 800,
          color: '#6366f1',
          marginBottom: 16,
        }}>
          #{boxName}
        </div>
        <div style={{
          fontSize: 13,
          color: '#4b5563',
          lineHeight: 1.7,
          marginBottom: 24,
        }}>
          Click below to join and talk freely.
        </div>
        <a
          href={`/box?topic=${encodeURIComponent(boxName)}`}
          style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #e879a0, #a855f7, #f97316, #3b82f6)',
            color: '#fff',
            border: 'none',
            fontFamily: "'Inter', sans-serif",
            fontSize: 15,
            fontWeight: 700,
            padding: '14px 32px',
            borderRadius: 14,
            cursor: 'pointer',
            textDecoration: 'none',
            transition: 'all .2s',
          }}
        >
          Join the Conversation
        </a>
      </div>

      {/* Tagline */}
      <div style={{
        marginTop: 24,
        fontSize: 12,
        color: '#9ca3af',
        letterSpacing: 1,
      }}>
        create a chat. share the link. talk freely.
      </div>
    </div>
  );
}
