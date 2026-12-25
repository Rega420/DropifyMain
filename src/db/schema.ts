import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('user'),
  inviteCodeUsed: text('invite_code_used').notNull(),
  ownInviteCode: text('own_invite_code').notNull().unique(),
  balance: doublePrecision('balance').notNull().default(0),
  lockedOrderBalance: doublePrecision('locked_order_balance').notNull().default(0),
  pendingBalance: doublePrecision('pending_balance').notNull().default(0),
  totalDeposits: doublePrecision('total_deposits').notNull().default(0),
  totalWithdrawals: doublePrecision('total_withdrawals').notNull().default(0),
  totalCommission: doublePrecision('total_commission').notNull().default(0),
  vipTier: text('vip_tier').notNull().default('Unranked'),
  banned: boolean('banned').notNull().default(false),
  avatarDataUrl: text('avatar_data_url'),
  withdrawalPasswordSet: boolean('withdrawal_password_set').notNull().default(false),
  withdrawalPasswordHash: text('withdrawal_password_hash'),
  withdrawalWallet: jsonb('withdrawal_wallet').$type<{
    network: 'TRC-20' | 'BEP-20';
    address: string;
    trc20Address?: string;
    bep20Address?: string;
    qrDataUrl?: string;
    locked?: boolean;
    changeRequested?: boolean;
  } | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const adminAuth = pgTable('admin_auth', {
  id: text('id').primaryKey(), // singleton 'primary'
  passcodeHash: text('passcode_hash'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const adminIpBlocks = pgTable('admin_ip_blocks', {
  ip: text('ip').primaryKey(),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  blocked: boolean('blocked').notNull().default(false),
  blockedAt: timestamp('blocked_at', { withTimezone: true }),
  lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }).notNull().defaultNow(),
  deviceModel: text('device_model'),
  browserOs: text('browser_os'),
});

export const inviteCodes = pgTable('invite_codes', {
  code: text('code').primaryKey(),
  createdBy: text('created_by').notNull(),
  maxUses: integer('max_uses').notNull().default(1),
  uses: integer('uses').notNull().default(0),
  active: boolean('active').notNull().default(true),
  usedBy: text('used_by'),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const transactions = pgTable('transactions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  username: text('username').notNull(),
  kind: text('kind').notNull(), // 'deposit' | 'withdraw' | 'reward'
  amount: doublePrecision('amount').notNull(),
  protocol: text('protocol').notNull(), // 'TRC-20' | 'BEP-20'
  referenceId: text('reference_id').notNull(),
  targetAddress: text('target_address'),
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  note: text('note'),
  principalAmount: doublePrecision('principal_amount'),
  commissionAmount: doublePrecision('commission_amount'),
  balanceDeducted: boolean('balance_deducted').notNull().default(false),
  balanceBefore: doublePrecision('balance_before'),
  balanceAfter: doublePrecision('balance_after'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tier: text('tier').notNull(), // 'VIP 1' | 'VIP 2' | 'VIP 3'
  catalogName: text('catalog_name').notNull(),
  title: text('title').notNull(),
  orderValue: doublePrecision('order_value').notNull(),
  commissionRate: doublePrecision('commission_rate').notNull().default(0),
  commissionAmount: doublePrecision('commission_amount').notNull().default(0),
  status: text('status').notNull().default('pending'),
  shippingDetails: jsonb('shipping_details').$type<{
    fullName: string;
    phone: string;
    country: string;
    city: string;
    postalCode: string;
    streetAddress: string;
    note?: string;
    referenceId?: string;
    giftUnlocked?: boolean;
  } | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const announcements = pgTable('announcements', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  author: text('author').notNull().default('Admin'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const personalNotices = pgTable('personal_notices', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  targetEmail: text('target_email').notNull(), // 'all' or specific user email
  readByEmails: jsonb('read_by_emails').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const activityEvents = pgTable('activity_events', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  actor: text('actor').notNull(),
  detail: text('detail').notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
});

export const userActivityLogs = pgTable('user_activity_logs', {
  id: text('id').primaryKey(),
  eventType: text('event_type').notNull(), // 'signup' | 'login' | 'logout'
  username: text('username').notNull(),
  email: text('email').notNull(),
  inviteCode: text('invite_code').notNull().default(''),
  sessionLabel: text('session_label').notNull().default('Server session'),
  timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
});

export const vipTiers = pgTable('vip_tiers', {
  id: text('id').primaryKey(), // 'VIP 1' | 'VIP 2' | 'VIP 3'
  name: text('name').notNull(),
  subtitle: text('subtitle').notNull(),
  rangeLabel: text('range_label').notNull(),
  minBalance: doublePrecision('min_balance').notNull().default(0),
  ratePercent: doublePrecision('rate_percent').notNull().default(4),
  maxOrders: integer('max_orders').notNull().default(25),
  enabled: boolean('enabled').notNull().default(true),
  accentBg: text('accent_bg').notNull(),
  accentText: text('accent_text').notNull(),
  iconDataUrl: text('icon_data_url'),
  code: text('code').notNull(),
  sampleTasks: jsonb('sample_tasks')
    .$type<Array<{ id: string; title: string; sku: string; value: number }>>()
    .notNull()
    .default([]),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const vipProducts = pgTable('vip_products', {
  id: text('id').primaryKey(),
  tierId: text('tier_id')
    .notNull()
    .references(() => vipTiers.id, { onDelete: 'cascade' }),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  basePrice: doublePrecision('base_price').notNull(),
  commissionRate: doublePrecision('commission_rate'),
  expectedReturn: doublePrecision('expected_return'),
  defaultQty: integer('default_qty').notNull().default(1),
  image: text('image').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const siteSettings = pgTable('site_settings', {
  id: text('id').primaryKey(), // singleton 'primary'
  brandName: text('brand_name').notNull(),
  announcement: text('announcement').notNull(),
  logoDataUrl: text('logo_data_url'),
  trc20Address: text('trc20_address').notNull(),
  bep20Address: text('bep20_address').notNull(),
  trc20QrDataUrl: text('trc20_qr_data_url'),
  bep20QrDataUrl: text('bep20_qr_data_url'),
  supportLabel: text('support_label').notNull(),
  supportUrl: text('support_url').notNull().default(''),
  supportEmail: text('support_email').notNull().default(''),
  serviceHours: text('service_hours').notNull().default('24 Hours'),
  paymentInstructions: text('payment_instructions').notNull().default(''),
  referralNote: text('referral_note').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const storeSettings = pgTable('store_settings', {
  id: text('id').primaryKey(), // singleton 'primary'
  enabled: boolean('enabled').notNull().default(true),
  storeName: text('store_name').notNull(),
  badgeLabel: text('badge_label').notNull(),
  subtitle: text('subtitle').notNull(),
  iconDataUrl: text('icon_data_url'),
  promoTitle: text('promo_title').notNull(),
  giftThreshold: integer('gift_threshold').notNull().default(3),
  trc20Address: text('trc20_address').notNull().default(''),
  trc20QrDataUrl: text('trc20_qr_data_url'),
  paymentProcedure: text('payment_procedure').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const storeProducts = pgTable('store_products', {
  id: text('id').primaryKey(),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  price: doublePrecision('price').notNull(),
  commissionRate: doublePrecision('commission_rate'),
  expectedReturn: doublePrecision('expected_return'),
  image: text('image').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const telegramSettings = pgTable('telegram_settings', {
  id: text('id').primaryKey(), // singleton 'primary'
  enabled: boolean('enabled').notNull().default(true),
  notifyAuth: boolean('notify_auth').notNull().default(true),
  notifyFinance: boolean('notify_finance').notNull().default(true),
  notifyTasks: boolean('notify_tasks').notNull().default(true),
  notifyAccount: boolean('notify_account').notNull().default(true),
  notifyAdmin: boolean('notify_admin').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

