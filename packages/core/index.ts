import { createHmac, randomBytes } from 'crypto';

// ── ID Generation ────────────────────────────────────────────────────────────

export function deriveDisplayId(seed: string, salt: string): string {
  const hash = createHmac('sha256', salt).update(seed).digest('hex');
  let num = BigInt('0x' + hash);
  const zero = BigInt(0);
  const base = BigInt(36);
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  let result = '';
  while (num > zero) {
    result = chars[Number(num % base)] + result;
    num = num / base;
  }
  result = result.padStart(10, '0').slice(-10);
  return 'BOX-' + result;
}

// ── IP Utilities ─────────────────────────────────────────────────────────────

export function clientIp(remoteAddr: string, httpCfConnectingIp?: string): string {
  const remote = remoteAddr ?? '0.0.0.0';
  if (httpCfConnectingIp && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(httpCfConnectingIp.trim())) {
    return httpCfConnectingIp.trim();
  }
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(remote)) return remote;
  return '0.0.0.0';
}

export function hashIp(ip: string, salt: string): string {
  return createHmac('sha256', salt + '_ip').update(ip).digest('hex');
}

// ── Rate Limiting ────────────────────────────────────────────────────────────

export interface RateLimitRule {
  max: number;
  windowSeconds: number;
}

export const RATE_LIMIT_RULES: Record<string, RateLimitRule> = {
  auth: { max: 5, windowSeconds: 300 },
  post: { max: 8, windowSeconds: 300 },
  report: { max: 5, windowSeconds: 300 },
};

export function checkRate(
  action: string,
  ipHash: string,
  dbHitCount: number,
  windowStart: Date,
  ruleKey: string = 'post'
): { allowed: boolean; remaining: number; resetAt: Date } {
  const rule = RATE_LIMIT_RULES[ruleKey] || RATE_LIMIT_RULES.post;
  const now = new Date();
  const windowMs = rule.windowSeconds * 1000;
  const elapsed = now.getTime() - windowStart.getTime();

  let allowed = true;
  let remaining = rule.max - dbHitCount;
  let resetAt = new Date(now.getTime() + windowMs);

  if (elapsed > windowMs) {
    allowed = true;
    remaining = rule.max - 1;
  } else if (dbHitCount >= rule.max) {
    allowed = false;
    resetAt = new Date(windowStart.getTime() + windowMs);
  }

  return { allowed, remaining, resetAt };
}

// ── Password Hashing ─────────────────────────────────────────────────────────

export function hashPassword(password: string): string {
  return createHmac('sha256', 'thebox').update(password).digest('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// ── Time Helpers ─────────────────────────────────────────────────────────────

export function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function expiryLabel(expiryAt: Date | string | null): string {
  if (!expiryAt) return '∞';
  const left = new Date(expiryAt).getTime() - Date.now();
  if (left <= 0) return 'expired';
  if (left < 3600000) return `dies in ${Math.floor(left / 60000)}m`;
  if (left < 86400000) return `dies in ${Math.floor(left / 3600000)}h`;
  return `dies in ${Math.floor(left / 86400000)}d`;
}

export function sanitizeTopic(topic: string): string {
  return topic.toLowerCase().trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

export const TTL_OPTIONS: Record<number, string> = {
  0: 'Never (text only)',
  3600: '1 Hour',
  21600: '6 Hours',
  86400: '1 Day',
  259200: '3 Days',
  604800: '1 Week',
  1296000: '15 Days',
  2592000: '30 Days',
};
