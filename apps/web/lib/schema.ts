import { pgTable, text, timestamp, boolean, integer, uuid, varchar, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ── Users (Better Auth compatible + TheBox extensions) ──────────────────────
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').unique(),
  emailVerified: boolean('email_verified').default(false),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  
  // TheBox identity fields
  displayId: varchar('display_id', { length: 20 }).unique().notNull(),
  passwordHash: text('password_hash'),
  ageConfirmed: boolean('age_confirmed').default(false),
  termsVersion: varchar('terms_version', { length: 10 }).default('1.0'),
  lastSeenAt: timestamp('last_seen_at').defaultNow(),
  lastNotifSeen: timestamp('last_notif_seen'),
  
  // Google OAuth
  googleSub: text('google_sub').unique(),
}, (table) => ({
  displayIdIdx: uniqueIndex('idx_users_display_id').on(table.displayId),
  googleSubIdx: uniqueIndex('idx_users_google_sub').on(table.googleSub),
  lastSeenIdx: index('idx_users_last_seen').on(table.lastSeenAt),
}));

// ── Better Auth Sessions ───────────────────────────────────────────────────
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').unique().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
}, (table) => ({
  userIdIdx: index('idx_sessions_user_id').on(table.userId),
}));

// ── Better Auth Accounts (OAuth + credentials) ─────────────────────────────
export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_accounts_user_id').on(table.userId),
}));

// ── Better Auth Verifications ───────────────────────────────────────────────
export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// ── Topics (Boxes) ──────────────────────────────────────────────────────────
export const topics = pgTable('topics', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 40 }).unique().notNull(),
  isPrivate: boolean('is_private').default(false),
  passKeyHash: text('pass_key_hash'),
  defaultTtl: integer('default_ttl').default(86400),
  createdBy: text('created_by').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
  inviteToken: varchar('invite_token', { length: 64 }),
  inviteGeneratedAt: timestamp('invite_generated_at'),
}, (table) => ({
  nameIdx: uniqueIndex('idx_topics_name').on(table.name),
}));

// ── Posts ───────────────────────────────────────────────────────────────────
export const posts = pgTable('posts', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  parentId: integer('parent_id'),
  topic: varchar('topic', { length: 40 }).notNull().default('general'),
  content: text('content').notNull(),
  mediaPath: text('media_path'),
  mediaType: varchar('media_type', { length: 10 }).default('none'),
  expiryAt: timestamp('expiry_at'),
  isHidden: boolean('is_hidden').default(false),
  reportCount: integer('report_count').default(0),
  echoCount: integer('echo_count').default(0),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  topicFeedIdx: index('idx_posts_topic_feed').on(table.topic, table.isHidden, table.expiryAt),
  overviewIdx: index('idx_posts_overview').on(table.isHidden, table.parentId, table.expiryAt, table.topic),
  parentIdx: index('idx_posts_parent').on(table.parentId, table.isHidden),
  userIdx: index('idx_posts_user').on(table.userId, table.isHidden, table.parentId),
}));

// ── Interactions (Echo/Like) ───────────────────────────────────────────────
export const interactions = pgTable('interactions', {
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  interactionType: varchar('interaction_type', { length: 20 }).default('echo'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  pk: uniqueIndex('idx_interactions_pk').on(table.userId, table.postId, table.interactionType),
}));

// ── Post Reports ────────────────────────────────────────────────────────────
export const postReports = pgTable('post_reports', {
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  reportedAt: timestamp('reported_at').defaultNow(),
}, (table) => ({
  pk: uniqueIndex('idx_post_reports_pk').on(table.userId, table.postId),
}));

// ── Hidden Posts ────────────────────────────────────────────────────────────
export const hiddenPosts = pgTable('hidden_posts', {
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  hiddenAt: timestamp('hidden_at').defaultNow(),
}, (table) => ({
  pk: uniqueIndex('idx_hidden_posts_pk').on(table.userId, table.postId),
}));

// ── Linked Topics (Favorites/Bookmarks) ─────────────────────────────────────
export const linkedTopics = pgTable('linked_topics', {
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: varchar('guest_name', { length: 50 }),
  topic: varchar('topic', { length: 40 }).notNull(),
  lastSeenPostId: integer('last_seen_post_id').default(0),
  linkedAt: timestamp('linked_at').defaultNow(),
}, (table) => ({
  pk: uniqueIndex('idx_linked_topics_pk').on(table.userId, table.topic),
}));

// ── Security Events ─────────────────────────────────────────────────────────
export const securityEvents = pgTable('security_events', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  eventType: varchar('event_type', { length: 40 }).notNull(),
  userId: text('user_id'),
  ipHash: varchar('ip_hash', { length: 64 }),
  detail: varchar('detail', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});

// ── Relations ───────────────────────────────────────────────────────────────
export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, { fields: [posts.userId], references: [users.id] }),
  parent: one(posts, { fields: [posts.parentId], references: [posts.id] }),
  replies: many(posts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

// Combined schema export for Better Auth
export const schema = {
  users,
  sessions,
  accounts,
  verifications,
  topics,
  posts,
  interactions,
  postReports,
  hiddenPosts,
  linkedTopics,
  securityEvents,
};
