export interface User {
  id: string;           // Supabase UUID
  display_id: string;   // BOX-XXXXXXXXXX
  created_at: Date;
  age_confirmed: boolean;
  terms_version?: string;
}

export interface Post {
  id: string;           // UUID mapped from BIGSERIAL
  user_id: string;      // display_id or UUID
  topic: string;
  content: string;
  media_path?: string;
  media_type: 'none' | 'image' | 'video';
  expiry_at?: Date;
  is_hidden: boolean;
  report_count: number;
  echo_count: number;
  created_at: Date;
  reply_count?: number;
}

export interface Topic {
  id: string;
  name: string;
  is_private: boolean;
  default_ttl: number;
  created_by: string;
  invite_token?: string;
  invite_generated_at?: Date;
}

export interface AuthState {
  isLoggedIn: boolean;
  display_id: string | null;
  loading: boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  reset_at: Date;
}

export interface MediaMetadata {
  path: string;
  type: 'image' | 'video' | 'document';
  size: number;
  width?: number;
  height?: number;
}
