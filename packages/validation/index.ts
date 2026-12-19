import { z } from 'zod';

// Auth validation
export const seedSchema = z.string()
  .min(6, 'Secret phrase must be at least 6 characters')
  .max(256, 'Secret phrase is too long');

export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(512, 'Password is too long');

// Post creation validation
export const topicSchema = z.string()
  .min(2, 'Topic name must be at least 2 characters')
  .max(40, 'Topic name is too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Topic name must be lowercase alphanumeric + hyphen/underscore');

export const contentSchema = z.string()
  .min(1, 'Please write something or attach a file before posting');

export const mediaSchema = z.object({
  file: z.any(),  // Will be validated by MIME type
  category: z.enum(['image', 'video', 'document']).optional(),
});

// Topic validation
export const passkeySchema = z.string()
  .min(4, 'Access key must be at least 4 characters')
  .max(100, 'Access key is too long');

// Rate limit validation
export const rateLimitActionSchema = z.enum(['auth', 'post', 'report']);

// Language toggle
export const langSchema = z.enum(['en', 'fr']);

// Age confirmation
export const ageConfirmSchema = z.boolean().default(false);

// Terms version
export const termsVersionSchema = z.string().optional();

// Create private topic
export const createPrivateTopicSchema = z.object({
  topic: topicSchema,
  passkey: passkeySchema,
});

// Echo toggle
export const echoSchema = z.object({
  postId: z.string(),
});
