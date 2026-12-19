import { randomBytes, createHmac } from 'crypto';
import * as argon2 from 'argon2';

// ── BOX ID Generation ────────────────────────────────────────────────────────

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * Generate a random BOX ID in the format BOX-xxxxxxxxxx.
 * Uses crypto.randomBytes for secure randomness.
 */
export function generateBoxId(): string {
  const bytes = randomBytes(10);
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += ALPHABET[bytes[i] % 36];
  }
  return 'BOX-' + result;
}

/**
 * Derive a deterministic BOX ID from a seed + Google sub (for reference/future use).
 * Not used in current flow — kept for compatibility.
 */
export function deriveBoxId(seed: string, googleSub: string, globalSalt: string): string {
  const salt = globalSalt + ':' + googleSub;
  const hash = createHmac('sha256', salt).update(seed.trim()).digest('hex');
  let num = BigInt('0x' + hash);
  const zero = BigInt(0);
  const base = BigInt(36);
  let result = '';
  while (num > zero) {
    result = ALPHABET[Number(num % base)] + result;
    num = num / base;
  }
  result = result.padStart(10, '0').slice(-10);
  return 'BOX-' + result;
}

// ── Password Hashing ─────────────────────────────────────────────────────────

/**
 * Hash a password using Argon2id.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

/**
 * Verify a password against an Argon2id hash.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

// ── Validation ───────────────────────────────────────────────────────────────

/**
 * Validate password strength.
 * Returns null if valid, or error message.
 */
export function validatePassword(password: string): string | null {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (password.length > 512) {
    return 'Password is too long.';
  }
  return null;
}

/**
 * Validate BOX ID format.
 */
export function validateBoxId(boxId: string): boolean {
  return /^BOX-[A-Za-z0-9]{10}$/.test(boxId);
}

// ── Rate Limiting ────────────────────────────────────────────────────────────

export const AUTH_RATE_LIMIT = {
  maxAttempts: 5,
  windowSeconds: 300,
};

export function hashIp(ip: string, salt: string): string {
  return createHmac('sha256', salt + '_ip').update(ip).digest('hex');
}
