'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { createClient } from '@/lib/supabase-client';

// ── Types ──────────────────────────────────────────────────────────────────
interface Post {
  id: string;
  display_id: string;
  topic: string;
  content: string;
  media_path?: string | null;
  media_type: 'none' | 'image' | 'video';
  expiry_at?: string | null;
  echo_count: number;
  created_at: string;
  reply_count?: number;
}

interface Reply {
  id: string;
  display_id: string;
  content: string;
  created_at: string;
}

interface Topic {
  name: string;
  is_private: boolean;
  post_count: number;
}

interface ActiveTopic {
  topic: string;
  cnt: number;
  is_private: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function timeAgo(dateStr: string): string {
  const d = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (d < 60) return `${d}s`;
  if (d < 3600) return `${Math.floor(d / 60)}m`;
  if (d < 86400) return `${Math.floor(d / 3600)}h`;
  return `${Math.floor(d / 86400)}d`;
}

function expiryLabel(expiryAt?: string | null): string {
  if (!expiryAt) return '∞';
  const left = new Date(expiryAt).getTime() - Date.now();
  if (left <= 0) return 'expired';
  if (left < 3600000) return `dies in ${Math.floor(left / 60000)}m`;
  if (left < 86400000) return `dies in ${Math.floor(left / 3600000)}h`;
  return `dies in ${Math.floor(left / 86400000)}d`;
}

// Scatter positions for discovery buttons — creates a natural, non-grid layout
function getScatterStyle(index: number, total: number, cnt: number): React.CSSProperties {
  // Vary size by activity
  const maxCnt = Math.max(...Array(1).fill(cnt), 1);
  const sizeScale = Math.min(1, cnt / (maxCnt || 1));

  // Scatter: use a deterministic pseudo-random based on index
  const seed = (index * 2654435761) % 1000 / 1000;
  const seed2 = (index * 40503 + 12345) % 1000 / 1000;

  // Varying padding, font-size, and margin for scattered feel
  const basePadding = 10 + seed * 14;
  const baseFontSize = 12 + seed2 * 6 + sizeScale * 3;
  const rotate = (seed - 0.5) * 6; // subtle rotation
  const offsetY = (seed2 - 0.5) * 20;

  return {
    padding: `${basePadding}px ${basePadding + 6}px`,
    fontSize: `${baseFontSize}px`,
    transform: `rotate(${rotate}deg) translateY(${offsetY}px)`,
    marginBottom: `${8 + seed * 12}px`,
    marginRight: `${8 + seed2 * 16}px`,
  };
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function BoxPage() {
  const [displayId, setDisplayId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTopic, setActiveTopic] = useState<string | null>(null); // null = discovery
  const [topics, setTopics] = useState<Topic[]>([]);
  const [activeTopics, setActiveTopics] = useState<ActiveTopic[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subPanel, setSubPanel] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => { try { return (localStorage.getItem('box_theme') as 'dark' | 'light') || 'light'; } catch { return 'light'; } });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postTopic, setPostTopic] = useState('general');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [echoedPosts, setEchoedPosts] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'discovery' | 'box' | 'myposts' | 'search' | 'notifs'>('discovery');
  const [searchResults, setSearchResults] = useState<Post[]>([]);
  const [searching, setSearching] = useState(false);
  // Private Boxes
  const [createBoxOpen, setCreateBoxOpen] = useState(false);
  const [unlockBoxOpen, setUnlockBoxOpen] = useState(false);
  const [inviteUnlockOpen, setInviteUnlockOpen] = useState(false);
  const [newBoxName, setNewBoxName] = useState('');
  const [newBoxPasskey, setNewBoxPasskey] = useState('');
  const [isPrivateBox, setIsPrivateBox] = useState(true);
  const [unlockBoxName, setUnlockBoxName] = useState('');
  const [unlockBoxPasskey, setUnlockBoxPasskey] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [boxError, setBoxError] = useState('');
  const [unlockedBoxes, setUnlockedBoxes] = useState<Set<string>>(new Set());
  // Notifications
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifCount, setNotifCount] = useState(0);
  const [myBoxes, setMyBoxes] = useState<any[]>([]);
  const [boxSettings, setBoxSettings] = useState<string | null>(null);
  const [newPasskey, setNewPasskey] = useState('');

  // ── Auth ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        if ('PushManager' in window && isLoggedIn) {
          reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: undefined }).catch(() => {});
        }
      }).catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); setInstallPrompt(e); });
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((json) => {
        if (json.data?.authenticated) {
          setIsLoggedIn(true);
          // Check policy acceptance
          fetch('/api/policy-acceptance').then(r=>r.json()).then(p=>{if(p.data?.needsAcceptance)window.location.href='/auth/accept-policies';});
          setDisplayId(json.data.display_id || null);
          // Load permanent box access from DB
          fetch('/api/box-access').then(r => r.json()).then(b => {
            if (b.data?.length) setUnlockedBoxes(new Set(b.data));
          }).catch(() => {});
          // Check for new announcements
          fetch('/api/admin/content?action=announcements').then(r => r.json()).then(a => {
            if (a.ok && a.data?.length) {
              const latest = a.data[0];
              const seen = localStorage.getItem('box_seen_announcement');
              if (seen !== String(latest.id)) setAnnouncement(latest);
            }
          }).catch(() => {});
        }
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));

    // Handle invite link: /join/{name} redirects here with ?topic=name
    const params = new URLSearchParams(window.location.search);
    const inviteTopic = params.get('topic');
    if (inviteTopic) {
      window.history.replaceState({}, '', '/box');
      // Verify box exists before navigating
      fetch(`/api/get-topics?q=${encodeURIComponent(inviteTopic)}`)
        .then(r => r.json())
        .then(json => {
          const exists = json.ok && (json.data || []).some((t: any) => t.name === inviteTopic);
          if (!exists) {
            setDeletedBox(inviteTopic);
          } else {
            setActiveTopic(inviteTopic);
            setView('box');
            if (!localStorage.getItem('box_guest_name')) {
              setShowNameModal(true);
            }
          }
        })
        .catch(() => setDeletedBox(inviteTopic));
    }
  }, []);

  // ── Theme ────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('box_theme', theme);
    const logo = document.getElementById('header-logo') as HTMLImageElement;
    if (logo) logo.src = theme === 'dark' ? '/logo-dark.png' : '/logo-light.png';
  }, [theme]);

  // ── Lock body scroll when sidebar/modal is open ──────────────────────────
  useEffect(() => {
    const anyOpen = sidebarOpen || authModalOpen || postModalOpen;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen, authModalOpen, postModalOpen]);

  // ── Data ─────────────────────────────────────────────────────────────────
  const loadTopics = useCallback(async () => {
    try {
      const res = await fetch('/api/get-topics');
      const json = await res.json();
      if (json.ok) setTopics(json.data || []);
    } catch { setTopics([]); }
  }, []);

  const loadActiveTopics = useCallback(async () => {
    try {
      const res = await fetch('/api/active-topics');
      const json = await res.json();
      if (json.ok) setActiveTopics(json.data || []);
    } catch { setActiveTopics([]); }
  }, []);

  const loadPosts = useCallback(async (topic: string) => {
    setPostsLoading(true);
    try {
      const url = topic === 'all'
        ? '/api/get-overview-posts'
        : `/api/get-posts?topic=${encodeURIComponent(topic)}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.ok) setPosts(json.data || []);
    } catch { setPosts([]); }
    setPostsLoading(false);
  }, []);

  useEffect(() => {
    loadTopics();
    loadActiveTopics();
  }, [loadTopics, loadActiveTopics]);

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    const { authClient } = await import('@/lib/auth-client');
    await authClient.signOut();
    setIsLoggedIn(false);
    setDisplayId(null);
    setSidebarOpen(false);
  };

  const [signingIn, setSigningIn] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [menuPost, setMenuPost] = useState<string | null>(null);
  const [swipedPost, setSwipedPost] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [createdBoxData, setCreatedBoxData] = useState<any>(null);
  const [deletedBox, setDeletedBox] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<any>(null);
  const [guestName, setGuestName] = useState<string>('');
  const [guestNameInput, setGuestNameInput] = useState('');
  const [showNameModal, setShowNameModal] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem('box_guest_name');
    if (saved) setGuestName(saved);
  }, []);
  useEffect(() => {
    const close = () => setMenuPost(null);
    if (menuPost) { document.addEventListener('click', close); return () => document.removeEventListener('click', close); }
  }, [menuPost]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTopics, setRecentTopics] = useState<string[]>([]);
  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const { authClient } = await import('@/lib/auth-client');
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/box',
      });
      if (result?.data?.url) {
        window.location.href = result.data.url;
      }
    } catch (e) {
      console.error('Google sign-in error:', e);
      setSigningIn(false);
    }
  };

  const closeSidebar = () => setSidebarOpen(false);
  const openSidebar = () => setSidebarOpen(true);

  const navigateToTopic = (topic: string) => {
    // Verify box exists on server — never create from a missing reference
    fetch(`/api/get-topics?q=${encodeURIComponent(topic)}`)
      .then(r => r.json())
      .then(json => {
        const exists = json.ok && (json.data || []).some((t: any) => t.name === topic);
        if (!exists) {
          setDeletedBox(topic);
          return;
        }

        const topicData = (json.data || []).find((t: any) => t.name === topic);
        const isPrivate = topicData?.is_private || false;

        if (isPrivate) {
          if (isLoggedIn && unlockedBoxes.has(topic)) {
            // Already unlocked
          } else if (isLoggedIn) {
            fetch('/api/box-access')
              .then(r => r.json())
              .then(json2 => {
                const hasAccess = (json2.data || []).includes(topic);
                if (hasAccess) {
                  setUnlockedBoxes(prev => new Set([...prev, topic]));
                  setActiveTopic(topic);
                  setView('box');
                  setSubPanel(null);
                  closeSidebar();
                } else {
                  setUnlockBoxName(topic);
                  setUnlockBoxOpen(true);
                  setBoxError('');
                }
              })
              .catch(() => {
                setUnlockBoxName(topic);
                setUnlockBoxOpen(true);
                setBoxError('');
              });
            return;
          } else {
            setUnlockBoxName(topic);
            setUnlockBoxOpen(true);
            setBoxError('');
            return;
          }
        }

        setActiveTopic(topic);
        setView('box');
        setSubPanel(null);
        closeSidebar();
        setPickerOpen(false);
        setDiscoverSearch('');
        if (!isLoggedIn && !guestName) {
          setShowNameModal(true);
        }
      })
      .catch(() => {
        // Network error — show unavailable
        setDeletedBox(topic);
      });
  };

  const navigateToDiscovery = () => {
    setActiveTopic(null);
    setView('discovery');
    setSubPanel(null);
    closeSidebar();
    setSearchQuery('');
  };

  // ── Favorites ────────────────────────────────────────────────────────────
  const toggleFavorite = (topic: string) => {
    setFavorites(prev => {
      const next = prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic];
      localStorage.setItem('box_favorites', JSON.stringify(next));
      return next;
    });
  };

  // ── Track recent topics ──────────────────────────────────────────────────
  useEffect(() => {
    if (activeTopic && activeTopic !== 'discovery') {
      setRecentTopics(prev => {
        const next = [activeTopic, ...prev.filter(t => t !== activeTopic)].slice(0, 4);
        localStorage.setItem('box_recent', JSON.stringify(next));
        return next;
      });
    }
  }, [activeTopic]);

  // Load favorites and recent from localStorage
  useEffect(() => {
    try {
      const fav = JSON.parse(localStorage.getItem('box_favorites') || '[]');
      const rec = JSON.parse(localStorage.getItem('box_recent') || '[]');
      setFavorites(fav);
      setRecentTopics(rec);
    } catch {}
  }, []);

  const navigateToMyPosts = () => {
    setView('myposts');
    setSubPanel(null);
    closeSidebar();
    setSearchQuery('');
  };

  // ── Private Boxes ────────────────────────────────────────────────────────
  const handleCreateBox = () => {
    if (!newBoxName.trim()) { setBoxError('Please enter a box name.'); return; }
    if (isPrivateBox && !newBoxPasskey.trim()) { setBoxError('Please choose an access key.'); return; }
    setBoxError('');
    fetch('/api/create-private-box', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newBoxName.trim(),
        passkey: isPrivateBox ? newBoxPasskey.trim() : '',
        is_private: isPrivateBox,
      }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.ok) {
          setCreateBoxOpen(false);
          setNewBoxName('');
          setNewBoxPasskey('');
          setUnlockedBoxes((prev) => new Set([...prev, json.data.name]));
          // Add to topics state immediately
          setTopics(prev => [...prev, { name: json.data.name, is_private: isPrivateBox, post_count: 0 }]);
          setCreatedBoxData({ name: json.data.name, invite_token: json.data.invite_token });
          loadTopics();
          loadActiveTopics();
        } else {
          setBoxError(json.error || 'Failed to create box.');
        }
      })
      .catch(() => setBoxError('Could not connect.'));
  };

  const handleUnlockBox = () => {
    if (!unlockBoxName.trim() || !unlockBoxPasskey.trim()) { setBoxError('Fill in all fields.'); return; }
    setBoxError('');
    fetch('/api/unlock-box', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: unlockBoxName.trim(), passkey: unlockBoxPasskey.trim() }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.ok) {
          setUnlockBoxOpen(false);
          setUnlockBoxName('');
          setUnlockBoxPasskey('');
          setUnlockedBoxes((prev) => new Set([...prev, json.data.name]));
          // Save to DB for permanent access
          fetch('/api/box-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic: json.data.name }),
          }).catch(() => {});
          // Navigate directly
          setActiveTopic(json.data.name);
          setView('box');
          setSubPanel(null);
          closeSidebar();
        } else {
          setBoxError(json.error || 'Incorrect access key.');
        }
      })
      .catch(() => setBoxError('Could not connect.'));
  };

  const handleInviteUnlock = () => {
    const raw = inviteToken.trim();
    if (!raw) { setBoxError('Paste an invite link.'); return; }
    setBoxError('');

    // Extract box name from URL like /join/boxname or just use raw name
    let boxName = raw;
    const joinMatch = raw.match(/\/join\/([^\/\?]+)/);
    if (joinMatch) boxName = decodeURIComponent(joinMatch[1]);
    boxName = boxName.replace(/[^a-zA-Z0-9_-]/g, '');

    if (!boxName) { setBoxError('Invalid invite link.'); return; }

    // Navigate to the box directly
    setInviteUnlockOpen(false);
    setInviteToken('');
    setUnlockedBoxes((prev) => new Set([...prev, boxName]));
    navigateToTopic(boxName);
  };

  // ── Gesture handlers ─────────────────────────────────────────────────────
  const onTouchStart = (e: React.TouchEvent, postId: string) => {
    swipeStart.current = { x: e.touches[0].clientX, id: postId };
    holdTimer.current = setTimeout(() => setHoldMenuPost(postId), 500);
  };
  const onTouchMove = (e: React.TouchEvent, postId: string) => {
    if (!swipeStart.current || swipeStart.current.id !== postId) return;
    const dx = e.touches[0].clientX - swipeStart.current.x;
    if (dx > 80) {
      setSwipedPost(postId);
      swipeStart.current = null;
      if (holdTimer.current) clearTimeout(holdTimer.current);
    }
  };
  const onTouchEnd = () => {
    swipeStart.current = null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
  };

  // ── My Boxes ─────────────────────────────────────────────────────────────
  const loadMyBoxes = useCallback(async () => {
    try {
      const res = await fetch('/api/my-boxes');
      const json = await res.json();
      if (json.ok) setMyBoxes(json.data);
    } catch {}
  }, []);

  const toggleBoxSettings = (name: string) => {
    setBoxSettings(boxSettings === name ? null : name);
  };

  const manageBox = async (action: string, name: string, extra?: any) => {
    try {
      const res = await fetch('/api/manage-box', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, name, ...extra }),
      });
      const json = await res.json();
      if (json.ok) {
        loadMyBoxes();
        loadTopics();
        loadActiveTopics();
        if (action === 'delete') setBoxSettings(null);
      }
    } catch {}
  };

  const confirmDeleteBox = async () => {
    const name = confirmDelete;
    if (!name) return;
    try {
      // Delete all posts in the box
      await fetch('/api/posts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: name }),
      });
      // Delete the box
      const res = await fetch('/api/manage-box', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', name }),
      });
      const json = await res.json();
      if (json.ok) {
        // Remove from recent, unlocked, favorites
        setRecentTopics(prev => prev.filter(t => t !== name));
        setUnlockedBoxes(prev => { const n = new Set(prev); n.delete(name); return n; });
        setFavorites(prev => prev.filter(t => t !== name));
        loadMyBoxes();
        loadTopics();
        loadActiveTopics();
        // Remove from recent bar
        setRecentTopics(prev => prev.filter(t => t !== name));
        try { localStorage.setItem('box_recent', JSON.stringify(recentTopics.filter(t => t !== name))); } catch {}
        if (activeTopic === name) navigateToDiscovery();
      }
    } catch {}
    setConfirmDelete(null);
    setBoxSettings(null);
  };

  // ── Notifications ────────────────────────────────────────────────────────
  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      const json = await res.json();
      if (json.ok) {
        setNotifications(json.data);
        setNotifCount(json.data.length);
      }
    } catch {}
  }, []);

  const navigateToNotifications = () => {
    setView('notifs');
    setSubPanel(null);
    closeSidebar();
    loadNotifications();
  };

  // ── Auth gate ─────────────────────────────────────────────────────────────
  const requireAuth = useCallback(() => {
    if (!isLoggedIn && !guestName) {
      setShowNameModal(true);
      return false;
    }
    return true;
  }, [isLoggedIn, guestName]);

  // Load boxes when My Boxes panel opens
  useEffect(() => {
    if (subPanel === 'privatetopics' && isLoggedIn) loadMyBoxes();
    if (subPanel === 'notifications' && isLoggedIn) loadNotifications();
  }, [subPanel, isLoggedIn, loadMyBoxes, loadNotifications]);

  // ── Submit post (non-blocking, optimistic) ───────────────────────────────
  const handleSubmitPost = () => {
    if (!postContent.trim()) return;
    if (!isLoggedIn && !guestName) { setPostModalOpen(false); setShowNameModal(true); return; }

    const content = postContent.trim();
    const topic = activeTopic && activeTopic !== 'discovery' ? activeTopic : 'general';

    // Optimistic: close modal + show post immediately
    setPostContent('');
    setPostModalOpen(false);

    const optimisticPost: Post = {
      id: `temp-${Date.now()}`,
      display_id: isLoggedIn ? (displayId ?? 'Anonymous') : guestName,
      topic,
      content,
      media_type: 'none',
      expiry_at: null,
      echo_count: 0,
      created_at: new Date().toISOString(),
      reply_count: 0,
    };
    setPosts((prev) => [optimisticPost, ...prev]);

    // Background send
    fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, content, ttl: 0, parent_id: null, guest_name: isLoggedIn ? undefined : guestName }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.ok) {
          setPosts((prev) =>
            prev.map((p) => (p.id === optimisticPost.id ? { ...p, id: String(json.data.post_id) } : p))
          );
          loadActiveTopics();
        } else {
          setPosts((prev) => prev.filter((p) => p.id !== optimisticPost.id));
        }
      })
      .catch(() => {
        setPosts((prev) => prev.filter((p) => p.id !== optimisticPost.id));
      });
  };

  // Filter discovery topics
  const filteredActiveTopics = useMemo(() => {
    if (!discoverSearch.trim()) return activeTopics;
    const q = discoverSearch.trim().toLowerCase();
    return activeTopics.filter((t) => t.topic.toLowerCase().includes(q));
  }, [activeTopics, discoverSearch]);

  // ── My Posts ─────────────────────────────────────────────────────────────
  const loadMyPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const res = await fetch('/api/my-posts');
      const json = await res.json();
      if (json.ok) setPosts(json.data || []);
    } catch { setPosts([]); }
    setPostsLoading(false);
  }, []);

  // ── Search ───────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      if (json.ok) setSearchResults(json.data);
    } catch {}
    setSearching(false);
  }, []);

  // ── Echo toggle ──────────────────────────────────────────────────────────
  const toggleEcho = (postId: string) => {
    if (!isLoggedIn && !guestName) { setShowNameModal(true); return; }

    const wasEchoed = echoedPosts.has(postId);
    // Optimistic toggle
    setEchoedPosts((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });

    // Update count optimistically
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, echo_count: p.echo_count + (wasEchoed ? -1 : 1) } : p
      )
    );

    // Background send
    fetch('/api/echo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ post_id: parseInt(postId) }),
    }).catch(() => {
      // Revert on failure
      setEchoedPosts((prev) => {
        const next = new Set(prev);
        if (wasEchoed) next.add(postId);
        else next.delete(postId);
        return next;
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, echo_count: p.echo_count + (wasEchoed ? 1 : -1) } : p
        )
      );
    });
  };

  // ── Replies ──────────────────────────────────────────────────────────────
  const loadReplies = useCallback(async (postId: string) => {
    try {
      const res = await fetch(`/api/get-replies?parent_id=${postId}`);
      const json = await res.json();
      if (json.ok) setReplies((prev) => ({ ...prev, [postId]: json.data }));
    } catch {}
  }, []);

  // Load posts when view/activeTopic changes
  useEffect(() => {
    if (view === 'myposts') {
      loadMyPosts();
    } else if (view === 'box' && activeTopic && activeTopic !== 'discovery') {
      loadPosts(activeTopic);
    }
  }, [view, activeTopic, loadPosts, loadMyPosts]);

  // Search as user types (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length >= 2) {
        setView('search');
        handleSearch(searchQuery);
      } else if (view === 'search') {
        setView('discovery');
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch, view]);

  const toggleReplies = (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      setReplyingTo(null);
    } else {
      setExpandedPostId(postId);
      setReplyingTo(null);
      if (!replies[postId]) loadReplies(postId);
    }
  };

  const handleSubmitReply = (postId: string) => {
    if (!replyText.trim()) return;
    if (!isLoggedIn && !guestName) { setShowNameModal(true); return; }

    const content = replyText.trim();
    setReplyText('');

    // Optimistic reply
    const optimisticReply: Reply = {
      id: `temp-${Date.now()}`,
      display_id: isLoggedIn ? (displayId ?? 'Anonymous') : guestName,
      content,
      created_at: new Date().toISOString(),
    };
    setReplies((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] || []), optimisticReply],
    }));

    // Background send
    fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'general', content, ttl: 0, parent_id: parseInt(postId), guest_name: isLoggedIn ? undefined : guestName }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.ok) {
          setReplies((prev) => ({
            ...prev,
            [postId]: (prev[postId] || []).map((r) =>
              r.id === optimisticReply.id ? { ...r, id: String(json.data.post_id) } : r
            ),
          }));
        } else {
          setReplies((prev) => ({
            ...prev,
            [postId]: (prev[postId] || []).filter((r) => r.id !== optimisticReply.id),
          }));
        }
      })
      .catch(() => {
        setReplies((prev) => ({
          ...prev,
          [postId]: (prev[postId] || []).filter((r) => r.id !== optimisticReply.id),
        }));
      });
  };

  // ── Loading state ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="layout">
        <header>
          <div className="logo-block">
            <img
              src={theme === 'dark' ? '/logo-dark.png' : '/logo-light.png'}
              alt="boxit"
              style={{ height: 28, transition: 'all .15s' }}
              id="header-logo"
            />
          </div>
          <div className="header-center" />
          <div className="header-right" />
        </header>
        <aside className="sidebar" />
        <main className="stream">
          <div className="loading"></div>
        </main>
      </div>
    );
  }

  const showDiscovery = view === 'discovery';
  const showMyPosts = view === 'myposts';
  const showSearch = view === 'search';
  const showBoxFeed = view === 'box';

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="layout">
      {/* ── Header ── */}
      <header>
        <div className="logo-block">
          <img src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"} alt="boxit" style={{ height: 28, transition: "all .15s" }} />
        </div>
        <div className="header-center" />
        <div className="header-right">
          {!isLoggedIn && (
            <button className="btn-sm" onClick={() => setAuthModalOpen(true)}>IDENTIFY</button>
          )}
          <button className="hamburger-btn" onClick={openSidebar} aria-label="Open menu">
            ☰
          </button>
        </div>
      </header>

      {/* ── Sidebar overlay backdrop (mobile) ── */}
      {sidebarOpen && (
        <div className="sidebar-backdrop open" onClick={closeSidebar} />
      )}

      {/* ── Sidebar (off-canvas on mobile) ── */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* User section */}
        {isLoggedIn ? (
          <div className="sidebar-user">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-uid-label">YOUR ID</div>
              <div className="sidebar-uid">{displayId ?? '—'}</div>
            </div>
            <button className="sidebar-logout" onClick={handleLogout}>EXIT</button>
          </div>
        ) : (
          <div
            className="sidebar-user"
            style={{ cursor: 'pointer' }}
            onClick={() => setAuthModalOpen(true)}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-uid-label">NOT IDENTIFIED</div>
              <div className="sidebar-uid" style={{ color: 'var(--blue)' }}>Tap to sign in</div>
            </div>
            <i className="fa-solid fa-right-to-bracket" style={{ color: 'var(--blue)', fontSize: 14 }} />
          </div>
        )}

        <div className="sidebar-nav">
          {/* Discovery — always visible */}
          <button
            className={`nav-item ${view === 'discovery' ? 'active' : ''}`}
            onClick={navigateToDiscovery}
          >
            <span className="nav-icon"><i className="fa-solid fa-compass" /></span> Discovery
          </button>

          {/* Logged-in only items */}
          {isLoggedIn ? (
            <>
              <button className={`nav-item ${subPanel === 'mytopics' ? 'active' : ''}`} onClick={() => setSubPanel('mytopics')}>
                <span className="nav-icon"><i className="fa-solid fa-heart" /></span> Favorites
                <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>›</span>
              </button>
              <button
                className={`nav-item ${view === 'notifs' ? 'active' : ''}`}
                onClick={() => setSubPanel('notifications')}
              >
                <span className="nav-icon"><i className="fa-regular fa-bell" /></span> Notifications
                {notifCount > 0 && <span className="nav-badge visible">{notifCount}</span>}
              </button>
              <button className={`nav-item ${subPanel === 'privatetopics' ? 'active' : ''}`} onClick={() => setSubPanel('privatetopics')}>
                <span className="nav-icon"><i className="fa-solid fa-lock" /></span> My Boxes
                <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>›</span>
              </button>
            </>
          ) : (
            /* Not logged in — show items but require auth on click */
            <>
              <button className="nav-item" onClick={() => requireAuth()}>
                <span className="nav-icon"><i className="fa-solid fa-heart" /></span> Favorites
              </button>
              <button className="nav-item" onClick={() => requireAuth()}>
                <span className="nav-icon"><i className="fa-regular fa-bell" /></span> Notifications
              </button>
              <button className="nav-item" onClick={() => requireAuth()}>
                <span className="nav-icon"><i className="fa-solid fa-lock" /></span> My Boxes
              </button>
            </>
          )}
        </div>

        {/* Sub-panel: Favorites */}
        {subPanel === 'mytopics' && (
          <div className="sub-panel open">
            <div className="sub-panel-header">
              <button className="sub-panel-back" onClick={() => setSubPanel(null)}>‹</button>
              <span className="sub-panel-title">FAVORITES</span>
            </div>
            <div className="sub-panel-body">
              {favorites.length === 0 ? (
                <div style={{ padding: '24px 16px', fontSize: 10, color: 'var(--muted)', letterSpacing: 1, textAlign: 'center' }}>
                  No favorites yet.<br />Tap the heart on any box to add it here.
                </div>
              ) : (
                favorites.map((name) => (
                  <div
                    key={name}
                    className="ptopic-card"
                    onClick={() => { navigateToTopic(name); setSubPanel(null); }}
                  >
                    <div className="ptopic-card-name">
                      <i className="fa-solid fa-heart" style={{ color: '#f43f5e', fontSize: 10, marginRight: 4 }} /> #{name}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Sub-panel: Notifications */}
        {subPanel === 'notifications' && (
          <div className="sub-panel open">
            <div className="sub-panel-header">
              <button className="sub-panel-back" onClick={() => setSubPanel(null)}>‹</button>
              <span className="sub-panel-title">NOTIFICATIONS</span>
            </div>
            <div className="sub-panel-body">
              {notifications.length === 0 ? (
                <div style={{ padding: '24px 16px', fontSize: 10, color: 'var(--muted)', letterSpacing: 1, textAlign: 'center' }}>
                  No unread notifications.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.topic}
                    className="ptopic-card"
                    onClick={() => { navigateToTopic(n.topic); setSubPanel(null); }}
                  >
                    <div className="ptopic-card-name">
                      <i className="fa-solid fa-hashtag" style={{ fontSize: 10, marginRight: 4 }} /> {n.topic}
                    </div>
                    <div className="ptopic-card-meta">
                      <span style={{ background: 'var(--blue)', color: '#fff', fontSize: 9, padding: '1px 5px', borderRadius: 8 }}>{n.count}</span>
                      {' '}unread
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Sub-panel: My Boxes */}
        {subPanel === 'privatetopics' && (
          <div className="sub-panel open">
            <div className="sub-panel-header">
              <button className="sub-panel-back" onClick={() => setSubPanel(null)}>‹</button>
              <span className="sub-panel-title">MY BOXES</span>
            </div>
            <div className="sub-panel-body">
              <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                <button
                  onClick={() => { setCreateBoxOpen(true); setBoxError(''); }}
                  style={{ width: '100%', background: 'var(--blue)', border: 'none', color: '#fff', fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, fontWeight: 700, padding: 9, borderRadius: 7, cursor: 'pointer', letterSpacing: 1 }}
                >
                  + CREATE BOX
                </button>
              </div>
              {myBoxes.map((b) => (
                <div key={b.name} className="ptopic-card" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => navigateToTopic(b.name)}>
                    <div className="ptopic-card-name" style={{ paddingRight: 30 }}>
                      {b.is_private && <i className="fa-solid fa-lock lock-icon" />} #{b.name}
                    </div>
                    <div className="ptopic-card-meta">{b.post_count} post{b.post_count !== 1 ? 's' : ''}</div>
                  </div>
                  <button
                    className="ptopic-action-btn"
                    onClick={(e) => { e.stopPropagation(); toggleBoxSettings(b.name); }}
                    title="Settings"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  >
                    <i className="fa-solid fa-gear" />
                  </button>
                </div>
              ))}
              {myBoxes.length === 0 && (
                <div style={{ padding: '24px 16px', fontSize: 10, color: 'var(--muted)', letterSpacing: 1, textAlign: 'center' }}>
                  No boxes yet.<br />Tap the button above to create one.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Sub-panel: Topics */}
        {subPanel === 'topics' && (
          <div className="sub-panel open">
            <div className="sub-panel-header">
              <button className="sub-panel-back" onClick={() => setSubPanel(null)}>‹</button>
              <span className="sub-panel-title">BOXES</span>
            </div>
            <div className="sub-panel-body">
              <button
                className={`topic-link ${showDiscovery ? 'active' : ''}`}
                onClick={navigateToDiscovery}
              >
                Discovery
              </button>
              {topics.map((t) => (
                <button
                  key={t.name}
                  className={`topic-link ${activeTopic === t.name ? 'active' : ''} ${t.is_private ? 'locked-topic' : ''}`}
                  onClick={() => navigateToTopic(t.name)}
                >
                  <span>{t.is_private && <i className="fa-solid fa-lock lock-icon" />} #{t.name}</span>
                  <span className="cnt">{t.post_count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Theme toggle */}
        <div className="theme-toggle">
          <span className="theme-label">
            <i className={`fa ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`} />{' '}
            {theme === 'dark' ? 'LIGHT MODE' : 'DARK MODE'}
          </span>
          <label className="toggle-switch">
            <input type="checkbox" checked={theme === 'light'} onChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
            <div className="toggle-track" />
            <div className="toggle-thumb" />
          </label>
        </div>

        {installPrompt && (
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)' }}>
            <button
              onClick={() => { installPrompt.prompt(); installPrompt.userChoice.then(() => setInstallPrompt(null)); }}
              style={{ width: '100%', background: 'var(--gradient)', color: '#fff', border: 'none', fontFamily: 'Inter,sans-serif', fontSize: 12, fontWeight: 700, padding: '10px', borderRadius: 12, cursor: 'pointer' }}
            >
              <i className="fa-solid fa-download" /> Download the App
            </button>
          </div>
        )}
        <div className="sidebar-footer">NOTHING LEAVES THE BOX</div>
      </aside>

      {/* ── Stream ── */}
      <main className="stream">
        {/* Topic bar — recent boxes + favorite heart */}
        <div className="topic-bar" style={{ borderBottom: 'none' }}>
          {!showDiscovery && activeTopic && (
            <button
              className="fav-heart-btn"
              onClick={() => toggleFavorite(activeTopic)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 18, flexShrink: 0, padding: '4px 8px',
                color: favorites.includes(activeTopic) ? '#f43f5e' : 'var(--muted)',
                transition: 'all .2s',
              }}
              title={favorites.includes(activeTopic) ? 'Remove from favorites' : 'Add to favorites'}
            >
              <i className={`${favorites.includes(activeTopic) ? 'fa-solid' : 'fa-regular'} fa-heart`} />
            </button>
          )}
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', flex: 1 }}>
            <button
              className={`topic-pill ${showDiscovery ? 'active' : ''}`}
              onClick={navigateToDiscovery}
            >
              <i className="fa-solid fa-compass pill-lock" /> Discover
            </button>
            {recentTopics.map((t) => (
              <button
                key={t}
                className={`topic-pill ${activeTopic === t ? 'active' : ''}`}
                onClick={() => navigateToTopic(t)}
              >
                #{t}
              </button>
            ))}
          </div>
        </div>

        {/* Topic picker expanded */}
        {pickerOpen && (
          <div className="topic-picker-expanded open">
            <div className="topic-picker-grid">
              {topics.slice(0, 10).map((t) => (
                <button key={t.name} className="topic-picker-item" onClick={() => navigateToTopic(t.name)}>
                  #{t.name}
                </button>
              ))}
              <button className="topic-picker-more" onClick={() => { setPickerOpen(false); openSidebar(); setSubPanel('topics'); }}>
                More →
              </button>
            </div>
          </div>
        )}

        {/* ── DISCOVERY VIEW (replaces All Feeds) ── */}
        {/* ── SEARCH RESULTS ── */}

        {/* ── SEARCH RESULTS ── */}
        {showSearch && (
          <div id="posts-wrap">
            <div className="discovery-section-label" style={{ padding: '12px 16px 0' }}>
              SEARCH RESULTS FOR "{searchQuery}"
            </div>
            {searching ? (
              <div className="loading">SEARCHING...</div>
            ) : searchResults.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><i className="fa-solid fa-magnifying-glass" /></div>
                <div className="empty-title">NO RESULTS</div>
                <div className="empty-body">Try a different search term.</div>
              </div>
            ) : (
              searchResults.map((p) => (
                <article key={p.id} className="post" onClick={() => navigateToTopic(p.topic)}>
                  <div className="post-inner">
                    <div className="post-avatar">{p.display_id.slice(-2).toUpperCase()}</div>
                    <div className="post-content">
                      
                      <div className="post-meta">
                        <span className="post-uid">{p.display_id}</span>
                        <span className="post-time">{timeAgo(p.created_at)}</span>
                      </div>
                      <div className="post-body">{p.content}</div>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* ── MY POSTS ── */}
        {showMyPosts && (
          <div id="posts-wrap">
            <div className="discovery-section-label" style={{ padding: '12px 16px 0' }}>MY POSTS</div>
            {postsLoading ? (
              <div className="loading">LOADING...</div>
            ) : posts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><i className="fa-solid fa-pen" /></div>
                <div className="empty-title">NO POSTS YET</div>
                <div className="empty-body">Posts you create will appear here.</div>
              </div>
            ) : (
              posts.map((p) => (
                <article key={p.id} className="post is-mine">
                  <div className="post-inner">
                    <div className="post-avatar mine">{p.display_id.slice(-2).toUpperCase()}</div>
                    <div className="post-content">
                      
                      <div className="post-meta">
                        <span className="post-uid">{p.display_id}</span>
                        <span className="post-time">{timeAgo(p.created_at)}</span>
                        <span className={`post-expiry ${!p.expiry_at ? 'forever' : ''}`}>{expiryLabel(p.expiry_at)}</span>
                      </div>
                      <div className="post-body">{p.content}</div>
                      <div className="post-footer">
                        <button className="pfooter-btn blue" onClick={(e) => { e.stopPropagation(); toggleReplies(p.id); }}>
                          <i className="fa-solid fa-reply" /> {(replies[p.id]?.length ?? p.reply_count ?? 0)}
                        </button>
                        <button className={`pfooter-btn echo-btn ${echoedPosts.has(p.id) ? 'echoed' : ''}`} onClick={(e) => { e.stopPropagation(); toggleEcho(p.id); }}>
                          <i className="fa-solid fa-bolt" /> {p.echo_count}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* ── DISCOVERY / BOX FEED ── */}
        {showDiscovery ? (
          <div className="discovery-wrap">
            {/* Header */}
            <div className="discovery-header">
              <div className="discovery-title">DISCOVER</div>
              <div className="discovery-subtitle">Browse Boxes and join the conversations that interest you.</div>
            </div>

            {/* CTA buttons */}
            <div className="discovery-actions">
              <button className="btn-primary discovery-cta" onClick={() => requireAuth() && (setCreateBoxOpen(true), setBoxError(''))}>
                <i className="fa-solid fa-plus" /> Create a Box
              </button>
              {installPrompt && (
                <button className="btn-sm discovery-cta-secondary" onClick={() => { installPrompt.prompt(); installPrompt.userChoice.then(() => setInstallPrompt(null)); }}>
                  <i className="fa-solid fa-download" /> Download App
                </button>
              )}
            </div>

            {/* Search */}
            <div className="discovery-search">
              <i className="fa-solid fa-magnifying-glass" />
              <input
                type="text"
                placeholder="Search boxes…"
                value={discoverSearch}
                onChange={(e) => setDiscoverSearch(e.target.value)}
                autoComplete="off"
              />
            </div>

            {/* Active Boxes — scattered */}
            <div className="discovery-section-label">ACTIVE BOXES</div>

            {filteredActiveTopics.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><i className="fa-solid fa-box-open" /></div>
                <div className="empty-title">NO BOXES YET</div>
                <div className="empty-body">Be the first to create one!</div>
              </div>
            ) : (
              <div className="discovery-scatter">
                {filteredActiveTopics.slice(0, 20).map((t, i) => (
                  <button
                    key={t.topic}
                    className={`discovery-topic-btn ${t.is_private ? 'is-private' : ''}`}
                    style={getScatterStyle(i, filteredActiveTopics.length, t.cnt)}
                    onClick={() => navigateToTopic(t.topic)}
                  >
                    <span className="discovery-topic-name">
                      {t.is_private && <i className="fa-solid fa-lock" />} #{t.topic}
                    </span>
                    <span className="discovery-topic-count">{t.cnt} post{t.cnt !== 1 ? 's' : ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ── TOPIC FEED VIEW ── */
          <div id="posts-wrap">
            {postsLoading ? (
              <div className="loading">LOADING...</div>
            ) : posts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><i className="fa-solid fa-box-open" /></div>
                <div className="empty-title">NOTHING IN THE BOX</div>
                <div className="empty-body">Be the first to post something.</div>
              </div>
            ) : (
              posts.map((p) => (
                <article
                  id={`post-${p.id}`}
                  key={p.id}
                  className={`post ${p.display_id === displayId ? 'is-mine' : ''}`}
                >
                  <div className="post-inner">
                    <div className={`post-avatar ${p.display_id === displayId ? 'mine' : ''}`}>
                      {p.display_id.slice(-2).toUpperCase()}
                    </div>
                    <div className="post-content">
                      <div className="post-meta">
                        <span className="post-uid">{p.display_id}</span>
                        <span className="post-time">{timeAgo(p.created_at)}</span>
                        <span className={`post-expiry ${!p.expiry_at ? 'forever' : ''}`}>{expiryLabel(p.expiry_at)}</span>
                      </div>
                      <div className="post-body">{p.content}</div>
                      {p.media_path && p.media_type === 'image' && (
                        <div className="post-media-wrap">
                          <img src={p.media_path} alt="" />
                        </div>
                      )}
                      <div className="post-footer">
                        <span style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 'auto' }}>{replies[p.id]?.length ?? p.reply_count ?? 0} replies</span>
                      </div>

                      {/* Reply input */}
                      {swipedPost === p.id && (
                        <div className="reply-input-row" style={{ marginTop: 8 }}>
                          <input
                            type="text" className="finput" placeholder="Reply…"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                                handleSubmitReply(p.id);
                                setSwipedPost(null);
                              }
                            }}
                          />
                          <button className="overlay-send-btn" onClick={() => { handleSubmitReply(p.id); setSwipedPost(null); }}>
                            <i className="fa-solid fa-reply" />
                          </button>
                        </div>
                      )}

                      {/* Inline replies */}
                      {expandedPostId === p.id && (
                        <div className="replies-area open">
                          {(replies[p.id] || []).map((r) => (
                            <div key={r.id} className={`reply ${r.display_id === displayId ? 'is-mine' : ''}`}>
                              {/* Quoted parent */}
                              <div
                                style={{ fontSize: 10, color: 'var(--muted)', opacity: .6, marginBottom: 4, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}
                                onClick={() => { document.getElementById('post-' + p.id)?.scrollIntoView({ behavior: 'smooth' }); }}
                              >
                                <i className="fa-solid fa-reply" style={{ fontSize: 8, marginRight: 4 }} />
                                {p.content.substring(0, 20)}{p.content.length > 20 ? '…' : ''}
                              </div>
                              <div className="reply-meta">
                                <span className="post-uid">{r.display_id}</span>
                                <span className="post-time">{timeAgo(r.created_at)}</span>
                              </div>
                              <div className="reply-body">{r.content}</div>
                            </div>
                          ))}
                          {/* Reply input */}
                          <div className="reply-input-row">
                            <input
                              type="text"
                              className="finput"
                              placeholder="Write a reply…"
                              value={replyingTo === p.id ? replyText : ''}
                              onChange={(e) => { setReplyingTo(p.id); setReplyText(e.target.value); }}
                              onFocus={() => setReplyingTo(p.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && replyText.trim() && replyingTo === p.id) {
                                  handleSubmitReply(p.id);
                                }
                              }}
                            />
                            <button
                              className="overlay-send-btn"
                              disabled={!replyText.trim() || replyingTo !== p.id}
                              onClick={() => handleSubmitReply(p.id)}
                            >
                              <i className="fa-solid fa-reply" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </main>

      {/* ── FABs ── */}
      {!showDiscovery && (
        <button id="fab" onClick={() => setPostModalOpen(true)} title="New Post">+</button>
      )}
      

      {/* ── Auth Modal ── */}
      {authModalOpen && (
        <div className="modal-bg open" onClick={() => setAuthModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setAuthModalOpen(false)}>×</button>
            <div className="modal-title">IDENTIFY</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.8 }}>
              Sign in with Google to create or recover your anonymous BOX identity.
              Your Google account is never visible to other users.
            </div>
            <button className="btn-primary" onClick={handleGoogleSignIn} disabled={signingIn}>
              <i className="fa-brands fa-google" /> {signingIn ? 'REDIRECTING...' : 'SIGN IN WITH GOOGLE'}
            </button>
            <div className="hint-text" style={{ marginTop: 14, textAlign: 'center' }}>Nothing Leaves The Box</div>
          </div>
        </div>
      )}

      {/* ── Post Composer Modal ── */}
      {postModalOpen && (
        <div className="modal-bg open" onClick={() => setPostModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setPostModalOpen(false)}>×</button>
            <div className="modal-title">SEND</div>
            {!isLoggedIn && !guestName ? (
              <div>
                <p style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 16 }}>
                  You need to identify yourself before posting.
                </p>
                <button className="btn-primary" onClick={() => { setPostModalOpen(false); setAuthModalOpen(true); }}>IDENTIFY</button>
              </div>
            ) : (
              <div>
                {/* Current box display (read-only) */}
                <div style={{
                  background: 'var(--blue-dim)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '8px 12px',
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  color: 'var(--blue)',
                }}>
                  <i className="fa-solid fa-hashtag" style={{ fontSize: 10 }} />
                  <span>{activeTopic && activeTopic !== 'discovery' ? activeTopic : 'general'}</span>
                </div>
                <div className="fgroup">
                  <label className="flabel">What&apos;s in the box…</label>
                  <textarea
                    className="finput"
                    rows={4}
                    placeholder="what's in the box…"
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    autoFocus
                  />
                </div>
                <button
                  className="btn-primary"
                  disabled={!postContent.trim()}
                  onClick={handleSubmitPost}
                >
                  SEND
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ── Create Box Modal ── */}
      {createBoxOpen && isLoggedIn && (
        <div className="modal-bg open" onClick={() => setCreateBoxOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setCreateBoxOpen(false)}>×</button>
            <div className="modal-title">CREATE A BOX</div>

            {/* Private/Public toggle */}
            <div style={{ display: 'flex', gap: 0, marginBottom: 18, border: '1px solid var(--border2)', borderRadius: 8, overflow: 'hidden' }}>
              <button
                onClick={() => setIsPrivateBox(false)}
                style={{
                  flex: 1, padding: 10, border: 'none',
                  background: !isPrivateBox ? 'var(--blue)' : 'var(--surface)',
                  color: !isPrivateBox ? '#fff' : 'var(--text2)',
                  fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, fontWeight: 700,
                  letterSpacing: 1, cursor: 'pointer', transition: 'all .15s',
                }}
              >
                <i className="fa-solid fa-globe" /> PUBLIC
              </button>
              <button
                onClick={() => setIsPrivateBox(true)}
                style={{
                  flex: 1, padding: 10, border: 'none',
                  background: isPrivateBox ? 'var(--blue)' : 'var(--surface)',
                  color: isPrivateBox ? '#fff' : 'var(--text2)',
                  fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, fontWeight: 700,
                  letterSpacing: 1, cursor: 'pointer', transition: 'all .15s',
                }}
              >
                <i className="fa-solid fa-lock" /> PRIVATE
              </button>
            </div>

            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.8 }}>
              {isPrivateBox
                ? 'Only people with your access key or invite link can see and post here.'
                : 'Anyone can see and post in this box.'}
            </div>

            <div className="fgroup">
              <label className="flabel">Box Name</label>
              <input className="finput" value={newBoxName} onChange={(e) => setNewBoxName(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))} placeholder="e.g. mygroup-2025" maxLength={40} />
              <div className="hint-text">Letters, numbers, hyphens and underscores only.</div>
            </div>

            {isPrivateBox && (
              <div className="fgroup">
                <label className="flabel">Access Key</label>
                <input className="finput" type="password" value={newBoxPasskey} onChange={(e) => setNewBoxPasskey(e.target.value)} placeholder="choose an access key…" />
                <div className="hint-text">At least 4 characters. Anyone you share this with can unlock the box.</div>
              </div>
            )}

            {boxError && <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 12, padding: 8, border: '1px solid var(--danger)', borderRadius: 5 }}>{boxError}</div>}
            <button className="btn-primary" onClick={handleCreateBox}>CREATE BOX</button>
          </div>
        </div>
      )}

      {/* ── Unlock Private Box Modal ── */}
      {unlockBoxOpen && (
        <div className="modal-bg open" onClick={() => setUnlockBoxOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setUnlockBoxOpen(false)}>×</button>
            <div className="modal-title">PRIVATE BOX</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.8 }}>
              Enter the access key you received to get in.
            </div>
            <div className="fgroup">
              <label className="flabel">Box Name</label>
              <input className="finput" value={unlockBoxName} onChange={(e) => setUnlockBoxName(e.target.value)} placeholder="box name…" />
            </div>
            <div className="fgroup">
              <label className="flabel">Access Key</label>
              <input className="finput" type="password" value={unlockBoxPasskey} onChange={(e) => setUnlockBoxPasskey(e.target.value)} placeholder="enter your access key…" onKeyDown={(e) => { if (e.key === 'Enter') handleUnlockBox(); }} />
            </div>
            {boxError && <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 12, padding: 8, border: '1px solid var(--danger)', borderRadius: 5 }}>{boxError}</div>}
            <button className="btn-primary" onClick={handleUnlockBox}>UNLOCK</button>
          </div>
        </div>
      )}

      {/* ── Unlock by Invite Modal ── */}
      {inviteUnlockOpen && (
        <div className="modal-bg open" onClick={() => setInviteUnlockOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setInviteUnlockOpen(false)}>×</button>
            <div className="modal-title">ENTER INVITE LINK</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.8 }}>
              Paste the invite link you received to unlock a private box.
            </div>
            <div className="fgroup">
              <label className="flabel">Your Invite Link</label>
              <input className="finput" value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} placeholder="paste your invite link here…" onKeyDown={(e) => { if (e.key === 'Enter') handleInviteUnlock(); }} />
            </div>
            {boxError && <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 12, padding: 8, border: '1px solid var(--danger)', borderRadius: 5 }}>{boxError}</div>}
            <button className="btn-primary" onClick={handleInviteUnlock}>UNLOCK</button>
          </div>
        </div>
      )}
      {/* ── Deleted Box Popup ── */}
      {deletedBox && (
        <div className="modal-bg open" onClick={() => setDeletedBox(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <button className="modal-close" onClick={() => setDeletedBox(null)}>×</button>
            <div className="modal-title" style={{ color: 'var(--danger)' }}>BOX DELETED</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.8, marginBottom: 20 }}>
              The box <strong>#{deletedBox}</strong> has been deleted and no one can post here anymore.
            </div>
            <button className="btn-primary" onClick={() => {
              setRecentTopics(prev => prev.filter(t => t !== deletedBox));
              setDeletedBox(null);
              navigateToDiscovery();
            }}>OK</button>
          </div>
        </div>
      )}

      {/* ── Guest Name Modal ── */}
      {showNameModal && (
        <div className="modal-bg open">
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div className="modal-title">ENTER YOUR NAME</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.7 }}>
              Choose any name — real or fake. This will identify your messages in this conversation.
            </div>
            <input
              className="finput"
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="Your display name…"
              maxLength={30}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && guestNameInput.trim()) {
                  setGuestName(guestNameInput.trim());
                  localStorage.setItem('box_guest_name', guestNameInput.trim());
                  setShowNameModal(false);
                  setGuestNameInput('');
                }
              }}
            />
            <button
              className="btn-primary"
              disabled={!guestNameInput.trim()}
              onClick={() => {
                setGuestName(guestNameInput.trim());
                localStorage.setItem('box_guest_name', guestNameInput.trim());
                setShowNameModal(false);
                setGuestNameInput('');
              }}
              style={{ marginTop: 12 }}
            >
              JOIN
            </button>
          </div>
        </div>
      )}

      {/* ── Announcement Popup ── */}
      {announcement && (
        <div className="modal-bg open" onClick={() => { localStorage.setItem('box_seen_announcement', String(announcement.id)); setAnnouncement(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <button className="modal-close" onClick={() => { localStorage.setItem('box_seen_announcement', String(announcement.id)); setAnnouncement(null); }}>×</button>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📢</div>
              <div className="modal-title" style={{ marginBottom: 4 }}>{announcement.title}</div>
              <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', background: 'var(--blue-dim)', color: 'var(--blue)', borderRadius: 8 }}>{announcement.category?.toUpperCase()}</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.8, marginBottom: 20 }}>{announcement.content}</div>
            <button className="btn-primary" onClick={() => { localStorage.setItem('box_seen_announcement', String(announcement.id)); setAnnouncement(null); }}>GOT IT</button>
          </div>
        </div>
      )}

      {/* ── Box Settings Modal ── */}
      {boxSettings && !confirmDelete && (
        <div className="modal-bg open" onClick={() => setBoxSettings(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <button className="modal-close" onClick={() => setBoxSettings(null)}>×</button>
            <div className="modal-title">#{boxSettings}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="ptopic-action-btn" style={{ padding: 10, fontSize: 11 }} onClick={() => {
                const token = btoa(boxSettings + ':' + Date.now()); navigator.clipboard.writeText(window.location.origin + '/join/' + token);
                setBoxSettings(null);
              }}>
                <i className="fa-solid fa-copy" /> Copy Invite Link
              </button>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="finput" type="password" placeholder="new access key…" value={newPasskey} onChange={(e) => setNewPasskey(e.target.value)} style={{ flex: 1, fontSize: 11, padding: '8px 10px' }} />
                <button className="ptopic-action-btn" style={{ padding: '8px 12px' }} onClick={() => {
                  if (newPasskey.length >= 4) { manageBox('change_passkey', boxSettings, { passkey: newPasskey }); setNewPasskey(''); setBoxSettings(null); }
                }}>Save</button>
              </div>
              <button className="ptopic-action-btn danger" style={{ padding: 10, fontSize: 11, color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => setConfirmDelete(boxSettings)}>
                <i className="fa-solid fa-trash" /> Delete Box
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {confirmDelete && (
        <div className="modal-bg open" onClick={() => setConfirmDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div className="modal-title" style={{ color: 'var(--danger)' }}>DELETE BOX</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.8, marginBottom: 20 }}>
              Are you sure you want to delete <strong>#{confirmDelete}</strong>?
              <br /><br />
              This will <strong>permanently delete</strong>:
              <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                <li>The box itself</li>
                <li>All messages in the box</li>
                <li>All replies</li>
              </ul>
              <strong>This action cannot be undone.</strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-primary" style={{ background: 'var(--danger)', marginTop: 0 }} onClick={confirmDeleteBox}>
                YES, DELETE
              </button>
              <button className="btn-primary" style={{ background: 'var(--border2)', color: 'var(--text)', marginTop: 0 }} onClick={() => setConfirmDelete(null)}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Box Created Success Modal ── */}
      {createdBoxData && (
        <div className="modal-bg open" onClick={() => setCreatedBoxData(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <button className="modal-close" onClick={() => setCreatedBoxData(null)}>×</button>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>🎉</div>
              <div className="modal-title" style={{ marginBottom: 8 }}>BOX CREATED!</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.8 }}>
                Your box <strong>#{createdBoxData.name}</strong> is ready.
                Share the invite link below to bring people in.
              </div>
            </div>
            <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 12px', marginBottom: 12, wordBreak: 'break-all', fontSize: 11, color: 'var(--blue)', fontFamily: 'monospace' }}>
              {window.location.origin}/join/{createdBoxData.name}
            </div>
            <button className="btn-primary" onClick={() => {
              const token = btoa(createdBoxData.name + ':' + Date.now()); navigator.clipboard.writeText(window.location.origin + '/join/' + token);
            }}>
              <i className="fa-solid fa-copy" /> COPY LINK
            </button>
            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', marginTop: 12, lineHeight: 1.6 }}>
              You can find this link again in the settings of this box in "My Boxes".
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
