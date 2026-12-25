import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { ensureSeeded } from './src/db/ensureSeed.ts';
import {
  activityEvents,
  adminAuth,
  adminIpBlocks,
  announcements,
  inviteCodes,
  orders,
  personalNotices,
  siteSettings,
  storeProducts,
  storeSettings,
  telegramSettings,
  transactions,
  userActivityLogs,
  users,
  vipProducts,
  vipTiers,
} from './src/db/schema.ts';
import {
  SEED_SITE_SETTINGS,
  SEED_STORE_SETTINGS,
  buildSeedStoreProducts,
} from './src/db/seedData.ts';
import {
  hashSecret,
  isSafeImageUrl,
  isSafeSupportUrl,
  roundMoney,
  signToken,
  verifyPlaintextConstantTime,
  verifySecretHash,
  verifyToken,
} from './src/lib/security.ts';
import {
  getTelegramStatusSnapshot,
  notifyTelegram,
  sendTelegramTestAlert,
  startTelegramCallbackPoller,
} from './src/lib/telegram.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MEMBER_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24h in-memory session
const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 4; // 4h admin unlock session

const ADMIN_ALLOWED_CATEGORIES = [
  'Home Needs',
  'Kitchen',
  'Tech & Audio',
  'Lighting',
  'Workspace',
  'Digital Utilities',
] as const;

type StoreCategory = (typeof ADMIN_ALLOWED_CATEGORIES)[number];

const TIER_IDS = ['VIP 1', 'VIP 2', 'VIP 3'] as const;
type VipTierId = (typeof TIER_IDS)[number];

const ADMIN_MAX_FAILED_ATTEMPTS = 5;

interface AdminIpBlockState {
  ip: string;
  failedAttempts: number;
  maxAttempts: number;
  remainingAttempts: number;
  blocked: boolean;
  blockedAt: string | null;
}

async function getAdminIpBlockState(ip: string): Promise<AdminIpBlockState> {
  const [row] = await db
    .select()
    .from(adminIpBlocks)
    .where(eq(adminIpBlocks.ip, ip))
    .limit(1);
  if (!row) {
    return {
      ip,
      failedAttempts: 0,
      maxAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
      remainingAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
      blocked: false,
      blockedAt: null,
    };
  }
  const failed = Math.max(0, Math.min(ADMIN_MAX_FAILED_ATTEMPTS, row.failedAttempts));
  const blocked = Boolean(row.blocked) || failed >= ADMIN_MAX_FAILED_ATTEMPTS;
  return {
    ip,
    failedAttempts: failed,
    maxAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
    remainingAttempts: blocked ? 0 : Math.max(0, ADMIN_MAX_FAILED_ATTEMPTS - failed),
    blocked,
    blockedAt: row.blockedAt ? row.blockedAt.toISOString() : null,
  };
}

async function recordAdminFailedAttempt(req: Request): Promise<AdminIpBlockState> {
  const ip = getClientIp(req);
  const deviceModel = getDeviceModel(req).slice(0, 120);
  const browserOs = getDeviceHint(req).slice(0, 80);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(adminIpBlocks)
      .where(eq(adminIpBlocks.ip, ip))
      .limit(1);

    const now = new Date();
    if (!existing) {
      const nextCount = 1;
      const blocked = nextCount >= ADMIN_MAX_FAILED_ATTEMPTS;
      await tx.insert(adminIpBlocks).values({
        ip,
        failedAttempts: nextCount,
        blocked,
        blockedAt: blocked ? now : null,
        lastAttemptAt: now,
        deviceModel,
        browserOs,
      });
      return {
        ip,
        failedAttempts: nextCount,
        maxAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
        remainingAttempts: blocked ? 0 : ADMIN_MAX_FAILED_ATTEMPTS - nextCount,
        blocked,
        blockedAt: blocked ? now.toISOString() : null,
      };
    }

    const nextCount = Math.min(ADMIN_MAX_FAILED_ATTEMPTS, existing.failedAttempts + 1);
    const blocked = existing.blocked || nextCount >= ADMIN_MAX_FAILED_ATTEMPTS;
    const blockedAt = existing.blockedAt ?? (blocked ? now : null);

    await tx
      .update(adminIpBlocks)
      .set({
        failedAttempts: nextCount,
        blocked,
        blockedAt,
        lastAttemptAt: now,
        deviceModel,
        browserOs,
      })
      .where(eq(adminIpBlocks.ip, ip));

    return {
      ip,
      failedAttempts: nextCount,
      maxAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
      remainingAttempts: blocked ? 0 : Math.max(0, ADMIN_MAX_FAILED_ATTEMPTS - nextCount),
      blocked,
      blockedAt: blockedAt ? blockedAt.toISOString() : null,
    };
  });
}

async function resetAdminIpAttempts(ip: string): Promise<void> {
  await db.delete(adminIpBlocks).where(eq(adminIpBlocks.ip, ip));
}

function isValidIpString(ip: string): boolean {
  return /^[0-9a-fA-F.:]{3,45}$/.test(ip);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i]! % chars.length];
  }
  return `DROP-${suffix}`;
}

function makeOwnReferralCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

function computeTierFromRows(
  equity: number,
  tierRows: Array<{ id: string; minBalance: number; enabled: boolean }>
): string {
  const sorted = tierRows
    .filter((t) => t.enabled !== false)
    .sort((a, b) => b.minBalance - a.minBalance);
  for (const tier of sorted) {
    if (equity >= tier.minBalance) return tier.id;
  }
  return 'Unranked';
}

function sanitizeUser(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role === 'admin_preview' ? ('admin_preview' as const) : ('user' as const),
    inviteCodeUsed: row.inviteCodeUsed,
    ownInviteCode: row.ownInviteCode,
    balance: roundMoney(row.balance),
    lockedOrderBalance: roundMoney(row.lockedOrderBalance),
    pendingBalance: roundMoney(row.pendingBalance),
    totalDeposits: roundMoney(row.totalDeposits),
    totalWithdrawals: roundMoney(row.totalWithdrawals),
    totalCommission: roundMoney(row.totalCommission),
    vipTier: row.vipTier,
    banned: row.banned,
    createdAt: row.createdAt.toISOString(),
    avatarDataUrl: row.avatarDataUrl ?? undefined,
    withdrawalPasswordSet: Boolean(row.withdrawalPasswordSet && row.withdrawalPasswordHash),
    withdrawalWallet: row.withdrawalWallet ?? undefined,
  };
}

function sanitizeTeamPeer(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: 'user' as const,
    inviteCodeUsed: row.inviteCodeUsed,
    ownInviteCode: row.ownInviteCode,
    balance: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    totalCommission: 0,
    vipTier: row.vipTier,
    banned: row.banned,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapTransaction(row: typeof transactions.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    username: row.username,
    kind: row.kind as 'deposit' | 'withdraw' | 'reward',
    amount: roundMoney(row.amount),
    protocol: (row.protocol === 'BEP-20' ? 'BEP-20' : 'TRC-20') as 'TRC-20' | 'BEP-20',
    referenceId: row.referenceId,
    targetAddress: row.targetAddress ?? undefined,
    status: row.status as 'pending' | 'approved' | 'rejected',
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : undefined,
    note: row.note ?? undefined,
    principalAmount: row.principalAmount ?? undefined,
    commissionAmount: row.commissionAmount ?? undefined,
    balanceDeducted: row.balanceDeducted,
    balanceBefore: row.balanceBefore ?? undefined,
    balanceAfter: row.balanceAfter ?? undefined,
  };
}

function mapOrder(row: typeof orders.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    tier: row.tier as VipTierId,
    catalogName: row.catalogName,
    title: row.title,
    orderValue: roundMoney(row.orderValue),
    commissionRate: row.commissionRate,
    commissionAmount: roundMoney(row.commissionAmount),
    status: row.status as
      | 'pending'
      | 'requested'
      | 'approved'
      | 'rejected'
      | 'completed'
      | 'incomplete',
    createdAt: row.createdAt.toISOString(),
  };
}

function mapSiteSettings(row: typeof siteSettings.$inferSelect) {
  return {
    brandName: row.brandName,
    announcement: row.announcement,
    logoDataUrl: row.logoDataUrl,
    trc20Address: row.trc20Address,
    bep20Address: row.bep20Address,
    trc20QrDataUrl: row.trc20QrDataUrl,
    bep20QrDataUrl: row.bep20QrDataUrl,
    supportLabel: row.supportLabel,
    supportUrl: row.supportUrl,
    supportEmail: row.supportEmail,
    serviceHours: row.serviceHours,
    paymentInstructions: row.paymentInstructions,
    referralNote: row.referralNote,
  };
}

function mapStoreSettings(row: typeof storeSettings.$inferSelect) {
  return {
    enabled: row.enabled,
    storeName: row.storeName,
    badgeLabel: row.badgeLabel,
    subtitle: row.subtitle,
    iconDataUrl: row.iconDataUrl,
    promoTitle: row.promoTitle,
    giftThreshold: row.giftThreshold,
    trc20Address: row.trc20Address,
    trc20QrDataUrl: row.trc20QrDataUrl,
    paymentProcedure: row.paymentProcedure,
  };
}

function mapTier(row: typeof vipTiers.$inferSelect) {
  return {
    id: row.id as VipTierId,
    name: row.name,
    subtitle: row.subtitle,
    rangeLabel: row.rangeLabel,
    minBalance: row.minBalance,
    ratePercent: row.ratePercent,
    maxOrders: row.maxOrders,
    enabled: row.enabled,
    accentBg: row.accentBg,
    accentText: row.accentText,
    iconDataUrl: row.iconDataUrl,
    code: row.code,
    sampleTasks: row.sampleTasks ?? [],
  };
}

function mapVipProduct(row: typeof vipProducts.$inferSelect) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    description: row.description,
    basePrice: roundMoney(row.basePrice),
    commissionRate: row.commissionRate ?? null,
    expectedReturn: row.expectedReturn ?? null,
    defaultQty: row.defaultQty,
    image: row.image,
  };
}

function groupVipProducts(rows: Array<typeof vipProducts.$inferSelect>) {
  const grouped: Record<VipTierId, ReturnType<typeof mapVipProduct>[]> = {
    'VIP 1': [],
    'VIP 2': [],
    'VIP 3': [],
  };
  for (const row of rows) {
    const key = row.tierId as VipTierId;
    if (key in grouped) {
      grouped[key].push(mapVipProduct(row));
    }
  }
  return grouped;
}

function mapStoreProduct(row: typeof storeProducts.$inferSelect) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category as StoreCategory,
    price: roundMoney(row.price),
    commissionRate: row.commissionRate ?? null,
    expectedReturn: row.expectedReturn ?? null,
    image: row.image,
    description: row.description,
  };
}

async function queryStoreProducts(params: {
  search: string;
  category: string;
  page: number;
  pageSize: number;
}) {
  const search = params.search.trim();
  const category = params.category.trim();
  const pageSize = Math.min(100, Math.max(1, Math.floor(params.pageSize || 12)));
  const page = Math.max(1, Math.floor(params.page || 1));

  const conditions = [];
  if (category && category !== 'All') {
    conditions.push(eq(storeProducts.category, category));
  }
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(
      or(
        ilike(storeProducts.name, pattern),
        ilike(storeProducts.sku, pattern),
        ilike(storeProducts.category, pattern),
        ilike(storeProducts.description, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ value: totalRaw }] = await db
    .select({ value: count() })
    .from(storeProducts)
    .where(whereClause);
  const total = Number(totalRaw);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const rows = await db
    .select()
    .from(storeProducts)
    .where(whereClause)
    .orderBy(asc(storeProducts.sortOrder), desc(storeProducts.createdAt))
    .limit(pageSize)
    .offset((safePage - 1) * pageSize);

  const categoryRows = await db
    .select({ category: storeProducts.category, value: count() })
    .from(storeProducts)
    .groupBy(storeProducts.category);

  const counts: Record<string, number> = {
    All: 0,
    'Tech & Audio': 0,
    Workspace: 0,
    'Home Needs': 0,
    Lighting: 0,
    Kitchen: 0,
    'Digital Utilities': 0,
  };
  let grandTotal = 0;
  for (const row of categoryRows) {
    const c = Number(row.value);
    grandTotal += c;
    counts[row.category] = c;
  }
  counts['All'] = grandTotal;

  return {
    items: rows.map(mapStoreProduct),
    total,
    grandTotal,
    page: safePage,
    pageSize,
    totalPages,
    categoryCounts: counts,
  };
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

interface AuthedRequest extends Request {
  member?: typeof users.$inferSelect;
}

async function requireMember(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    await ensureSeeded();
    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const payload = verifyToken(token);
    if (!payload || payload.role !== 'member') {
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
      return;
    }
    const [member] = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
    if (!member) {
      res.status(401).json({ error: 'Account not found. Please sign in again.' });
      return;
    }
    if (member.banned) {
      res.status(403).json({ error: 'This account has been paused by an administrator.' });
      return;
    }
    req.member = member;
    next();
  } catch (err) {
    console.error('requireMember error:', err);
    res.status(500).json({ error: 'Server authentication error.' });
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    await ensureSeeded();
    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Admin authorization required.' });
      return;
    }
    const payload = verifyToken(token);
    if (!payload || payload.role !== 'admin') {
      res.status(403).json({ error: 'Admin session expired. Please unlock Admin again.' });
      return;
    }
    next();
  } catch (err) {
    console.error('requireAdmin error:', err);
    res.status(500).json({ error: 'Server authorization error.' });
  }
}

async function logActivity(action: string, actor: string, detail: string) {
  await db.insert(activityEvents).values({
    id: makeId('act'),
    action: action.slice(0, 120),
    actor: actor.slice(0, 120),
    detail: detail.slice(0, 500),
  });
}

async function getAdminAuthStatus(): Promise<{
  configured: boolean;
  source: 'env' | 'db' | 'unclaimed';
  dbHash: string | null;
}> {
  const envPass = process.env['ADMIN_PASSCODE'];
  if (envPass && envPass.trim().length > 0) {
    return { configured: true, source: 'env', dbHash: null };
  }
  const [row] = await db
    .select()
    .from(adminAuth)
    .where(eq(adminAuth.id, 'primary'))
    .limit(1);
  if (row?.passcodeHash) {
    return { configured: true, source: 'db', dbHash: row.passcodeHash };
  }
  return { configured: false, source: 'unclaimed', dbHash: null };
}

async function fetchBootstrapPayload() {
  const [siteRow] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 'primary'))
    .limit(1);
  const [storeRow] = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.id, 'primary'))
    .limit(1);
  const tierRows = await db.select().from(vipTiers).orderBy(asc(vipTiers.sortOrder));
  const vipProdRows = await db
    .select()
    .from(vipProducts)
    .orderBy(desc(vipProducts.createdAt));
  const annRows = await db
    .select()
    .from(announcements)
    .orderBy(desc(announcements.createdAt));
  const [{ value: storeCountRaw }] = await db
    .select({ value: count() })
    .from(storeProducts);

  return {
    settings: siteRow ? mapSiteSettings(siteRow) : SEED_SITE_SETTINGS,
    basicStoreSettings: storeRow ? mapStoreSettings(storeRow) : SEED_STORE_SETTINGS,
    basicStoreCount: Number(storeCountRaw),
    tiers: tierRows.map(mapTier),
    catalogProducts: groupVipProducts(vipProdRows),
    announcements: annRows.map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      author: a.author,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

async function fetchMemberWorkspace(member: typeof users.$inferSelect) {
  const [freshUser] = await db.select().from(users).where(eq(users.id, member.id)).limit(1);
  const userRow = freshUser ?? member;

  const myTxRows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, userRow.id))
    .orderBy(desc(transactions.createdAt));

  const myOrderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userRow.id))
    .orderBy(desc(orders.createdAt));

  const approvedWdRows = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.kind, 'withdraw'), eq(transactions.status, 'approved')))
    .orderBy(desc(transactions.reviewedAt), desc(transactions.createdAt))
    .limit(20);

  const noticeRows = await db
    .select()
    .from(personalNotices)
    .where(or(eq(personalNotices.targetEmail, 'all'), eq(personalNotices.targetEmail, userRow.email)))
    .orderBy(desc(personalNotices.createdAt));

  const recentActRows = await db
    .select()
    .from(activityEvents)
    .where(
      or(
        eq(activityEvents.actor, userRow.username),
        eq(activityEvents.actor, userRow.email),
        eq(activityEvents.actor, 'Admin')
      )
    )
    .orderBy(desc(activityEvents.timestamp))
    .limit(20);

  // Scoped 3-level referral network (only usernames, invite codes, tier, timestamps — no private balances)
  const level1Rows = await db
    .select()
    .from(users)
    .where(eq(users.inviteCodeUsed, userRow.ownInviteCode));
  const l1Codes = level1Rows.map((r) => r.ownInviteCode).filter(Boolean);
  const level2Rows =
    l1Codes.length > 0
      ? await db.select().from(users).where(inArray(users.inviteCodeUsed, l1Codes))
      : [];
  const l2Codes = level2Rows.map((r) => r.ownInviteCode).filter(Boolean);
  const level3Rows =
    l2Codes.length > 0
      ? await db.select().from(users).where(inArray(users.inviteCodeUsed, l2Codes))
      : [];

  const bootstrap = await fetchBootstrapPayload();

  return {
    ...bootstrap,
    user: sanitizeUser(userRow),
    transactions: myTxRows.map(mapTransaction),
    orders: myOrderRows.map(mapOrder),
    approvedWithdrawals: approvedWdRows.map((row) => ({
      ...mapTransaction(row),
      targetAddress: undefined,
      referenceId: 'Approved',
    })),
    notices: noticeRows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      targetEmail: n.targetEmail,
      createdAt: n.createdAt.toISOString(),
      read: Array.isArray(n.readByEmails) && n.readByEmails.includes(userRow.email),
    })),
    activities: recentActRows.map((a) => ({
      id: a.id,
      action: a.action,
      actor: a.actor,
      detail: a.detail,
      timestamp: a.timestamp.toISOString(),
    })),
    teamUsers: [
      ...level1Rows.map(sanitizeTeamPeer),
      ...level2Rows.map(sanitizeTeamPeer),
      ...level3Rows.map(sanitizeTeamPeer),
    ],
  };
}

async function fetchAdminOverview() {
  const [
    userRows,
    txRows,
    inviteRows,
    actRows,
    annRows,
    logRows,
    tierRows,
    vipProdRows,
    siteRowArr,
    storeRowArr,
    storeCountArr,
  ] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(transactions).orderBy(desc(transactions.createdAt)),
    db.select().from(inviteCodes).orderBy(desc(inviteCodes.createdAt)),
    db.select().from(activityEvents).orderBy(desc(activityEvents.timestamp)).limit(200),
    db.select().from(announcements).orderBy(desc(announcements.createdAt)),
    db.select().from(userActivityLogs).orderBy(desc(userActivityLogs.timestamp)).limit(200),
    db.select().from(vipTiers).orderBy(asc(vipTiers.sortOrder)),
    db.select().from(vipProducts).orderBy(desc(vipProducts.createdAt)),
    db.select().from(siteSettings).where(eq(siteSettings.id, 'primary')).limit(1),
    db.select().from(storeSettings).where(eq(storeSettings.id, 'primary')).limit(1),
    db.select({ value: count() }).from(storeProducts),
  ]);

  return {
    users: userRows.map(sanitizeUser),
    transactions: txRows.map(mapTransaction),
    invites: inviteRows.map((i) => ({
      code: i.code,
      createdAt: i.createdAt.toISOString(),
      createdBy: i.createdBy,
      maxUses: i.maxUses,
      uses: i.uses,
      active: i.active,
      usedBy: i.usedBy ?? undefined,
      usedAt: i.usedAt ? i.usedAt.toISOString() : undefined,
    })),
    activities: actRows.map((a) => ({
      id: a.id,
      action: a.action,
      actor: a.actor,
      detail: a.detail,
      timestamp: a.timestamp.toISOString(),
    })),
    announcements: annRows.map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      author: a.author,
      createdAt: a.createdAt.toISOString(),
    })),
    userActivityLogs: logRows.map((l) => ({
      id: l.id,
      eventType: l.eventType as 'signup' | 'login' | 'logout',
      username: l.username,
      email: l.email,
      inviteCode: l.inviteCode,
      sessionLabel: l.sessionLabel,
      timestamp: l.timestamp.toISOString(),
    })),
    tiers: tierRows.map(mapTier),
    catalogProducts: groupVipProducts(vipProdRows),
    settings: siteRowArr[0] ? mapSiteSettings(siteRowArr[0]) : SEED_SITE_SETTINGS,
    basicStoreSettings: storeRowArr[0] ? mapStoreSettings(storeRowArr[0]) : SEED_STORE_SETTINGS,
    basicStoreCount: Number(storeCountArr[0]?.value ?? 0),
  };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0] ?? ''
    : String(forwarded ?? '').split(',')[0] ?? '';
  const candidate =
    raw.trim() ||
    String(req.headers['x-real-ip'] ?? '').trim() ||
    req.socket?.remoteAddress ||
    req.ip ||
    'unknown';
  const cleaned = candidate
    .replace(/^::ffff:/i, '')
    .replace(/[^0-9a-fA-F.:]/g, '')
    .toLowerCase()
    .slice(0, 45);
  return cleaned || 'unknown';
}

function getDeviceHint(req: Request): string {
  const ua = String(req.headers['user-agent'] ?? '').trim();
  if (!ua) return 'Unknown device';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'iOS'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS X/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Other OS';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Safari\//i.test(ua)
          ? 'Safari'
          : 'Browser';
  return `${browser} · ${os}`;
}

function getDeviceModel(req: Request): string {
  const headerModel = String(req.headers['x-device-model'] ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 120);
  if (headerModel) return headerModel;

  const chModel = String(req.headers['sec-ch-ua-model'] ?? '')
    .replace(/^"|"$/g, '')
    .trim()
    .slice(0, 80);
  if (chModel) {
    const chPlatform = String(req.headers['sec-ch-ua-platform'] ?? '')
      .replace(/^"|"$/g, '')
      .trim()
      .slice(0, 32);
    return chPlatform ? `${chModel} (${chPlatform})` : chModel;
  }

  const ua = String(req.headers['user-agent'] ?? '');
  const androidMatch = /Android\s+([\d.]+)?(?:;\s*([^;)]+?))?\s*(?:Build\/|\))/i.exec(ua);
  if (androidMatch) {
    const ver = androidMatch[1] ? `Android ${androidMatch[1]}` : 'Android';
    const raw = (androidMatch[2] ?? '').replace(/;\s*wv$/i, '').trim();
    if (raw && raw.toUpperCase() !== 'K' && raw.toLowerCase() !== 'linux') {
      return `${raw.slice(0, 60)} (${ver})`;
    }
    return ver;
  }
  const iosMatch = /(iPhone|iPad|iPod)(?:.*?OS\s+([\d_]+))?/i.exec(ua);
  if (iosMatch) {
    return `${iosMatch[1]}${iosMatch[2] ? ` (iOS ${iosMatch[2].replaceAll('_', '.')})` : ''}`;
  }
  return getDeviceHint(req);
}

function getDeviceTimezone(req: Request): string | null {
  const tz = String(req.headers['x-device-timezone'] ?? '')
    .replace(/[^A-Za-z0-9_/+:-]/g, '')
    .trim()
    .slice(0, 64);
  return tz || null;
}

function getLocationLink(req: Request): string | null {
  const raw = String(req.headers['x-user-location'] ?? '').trim();
  if (!raw) return null;
  const parts = raw.split(',');
  if (parts.length < 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const acc = parts[2] !== undefined ? Number(parts[2]) : NaN;
  const accSuffix =
    Number.isFinite(acc) && acc >= 0 && acc < 1_000_000 ? ` (±${Math.round(acc)}m)` : '';
  return `https://maps.google.com/?q=${latStr},${lngStr}${accSuffix}`;
}

function getRequestContextFields(req: Request): Array<[string, string | null]> {
  const tz = getDeviceTimezone(req);
  const location = getLocationLink(req);
  return [
    ['IP Address', getClientIp(req)],
    ['Device Model', getDeviceModel(req)],
    ['Browser / OS', getDeviceHint(req)],
    ['Timezone', tz],
    ['Live Location', location],
  ];
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

// Security headers + Client Hints opt-in for accurate device model reporting
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Accept-CH', 'Sec-CH-UA-Model, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version');
  next();
});

/* -------------------------------------------------------------------------- */
/* PUBLIC ENDPOINTS                                                           */
/* -------------------------------------------------------------------------- */
app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const payload = await fetchBootstrapPayload();
    res.json(payload);
  } catch (err) {
    console.error('GET /api/bootstrap error:', err);
    res.status(500).json({ error: 'Unable to load workspace configuration.' });
  }
});

app.get('/api/store/products', async (req, res) => {
  try {
    await ensureSeeded();
    const result = await queryStoreProducts({
      search: String(req.query['search'] ?? ''),
      category: String(req.query['category'] ?? 'All'),
      page: Number(req.query['page'] ?? 1),
      pageSize: Number(req.query['pageSize'] ?? 12),
    });
    res.json(result);
  } catch (err) {
    console.error('GET /api/store/products error:', err);
    res.status(500).json({ error: 'Unable to load store products.' });
  }
});

/* -------------------------------------------------------------------------- */
/* MEMBER AUTHENTICATION                                                      */
/* -------------------------------------------------------------------------- */
app.post('/api/auth/register', async (req, res) => {
  try {
    await ensureSeeded();
    const username = String(req.body?.username ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const inviteInput = String(req.body?.inviteCode ?? '').trim().toUpperCase();

    if (username.length < 3 || username.length > 32 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
      res.status(400).json({ error: 'Username must be 3–32 chars (letters, numbers, . _ -).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (!inviteInput) {
      res.status(400).json({ error: 'An invitation code is required to register.' });
      return;
    }

    const passwordHash = hashSecret(password);

    const createdUser = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(or(eq(users.email, email), ilike(users.username, username)))
        .limit(1);
      if (existing.length > 0) {
        throw new Error('DUPLICATE_USER');
      }

      const [adminInvite] = await tx
        .select()
        .from(inviteCodes)
        .where(eq(inviteCodes.code, inviteInput))
        .limit(1);

      let resolvedInvite = '';
      if (adminInvite && adminInvite.active && adminInvite.uses < adminInvite.maxUses) {
        resolvedInvite = adminInvite.code;
        await tx
          .update(inviteCodes)
          .set({
            uses: sql`${inviteCodes.uses} + 1`,
            usedBy: username,
            usedAt: new Date(),
          })
          .where(eq(inviteCodes.code, adminInvite.code));
      } else {
        const [referrer] = await tx
          .select()
          .from(users)
          .where(and(eq(users.ownInviteCode, inviteInput), eq(users.banned, false)))
          .limit(1);
        if (!referrer) {
          throw new Error('INVALID_INVITE');
        }
        resolvedInvite = referrer.ownInviteCode;
      }

      let ownCode = makeOwnReferralCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const dup = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.ownInviteCode, ownCode))
          .limit(1);
        if (dup.length === 0) break;
        ownCode = makeOwnReferralCode();
      }

      const newUserId = makeId('user');
      const [inserted] = await tx
        .insert(users)
        .values({
          id: newUserId,
          username,
          email,
          passwordHash,
          role: 'user',
          inviteCodeUsed: resolvedInvite,
          ownInviteCode: ownCode,
          balance: 0,
          lockedOrderBalance: 0,
          pendingBalance: 0,
          totalDeposits: 0,
          totalWithdrawals: 0,
          totalCommission: 0,
          vipTier: 'Unranked',
          banned: false,
        })
        .returning();

      await tx.insert(userActivityLogs).values({
        id: makeId('ual'),
        eventType: 'signup',
        username,
        email,
        inviteCode: resolvedInvite,
        sessionLabel: 'Authenticated session',
      });

      await tx.insert(activityEvents).values({
        id: makeId('act'),
        action: 'Registration',
        actor: email,
        detail: `Registered with invite code ${resolvedInvite}`,
      });

      return inserted!;
    });

    notifyTelegram('auth', 'New Member Sign Up', [
      ['Username', createdUser.username],
      ['Email', createdUser.email],
      ['User ID', createdUser.id],
      ['Invite Code Used', createdUser.inviteCodeUsed],
      ['Own Referral Code', createdUser.ownInviteCode],
      ...getRequestContextFields(req),
    ]);

    const token = signToken({
      role: 'member',
      userId: createdUser.id,
      exp: Date.now() + MEMBER_TOKEN_TTL_MS,
    });
    const workspace = await fetchMemberWorkspace(createdUser);
    res.status(201).json({ token, workspace });
  } catch (err) {
    if (err instanceof Error && err.message === 'DUPLICATE_USER') {
      res.status(409).json({ error: 'An account with that email or username already exists.' });
      return;
    }
    if (err instanceof Error && err.message === 'INVALID_INVITE') {
      res.status(400).json({ error: 'Invalid or exhausted invite code.' });
      return;
    }
    console.error('POST /api/auth/register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    await ensureSeeded();
    const identifier = String(req.body?.email ?? req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!identifier || !password) {
      res.status(400).json({ error: 'Please enter your email and password.' });
      return;
    }

    const [found] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, identifier), ilike(users.username, identifier)))
      .limit(1);

    if (!found || !verifySecretHash(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (found.banned) {
      notifyTelegram('auth', 'Blocked Login Attempt (Paused Account)', [
        ['Username', found.username],
        ['Email', found.email],
        ...getRequestContextFields(req),
      ]);
      res.status(403).json({ error: 'This account has been paused by an administrator.' });
      return;
    }

    await db.insert(userActivityLogs).values({
      id: makeId('ual'),
      eventType: 'login',
      username: found.username,
      email: found.email,
      inviteCode: found.inviteCodeUsed,
      sessionLabel: 'Authenticated session',
    });
    await logActivity('Login', found.email, 'Signed into workspace');
    notifyTelegram('auth', 'Member Login', [
      ['Username', found.username],
      ['Email', found.email],
      ['VIP Tier', found.vipTier],
      ['Main Balance', `${roundMoney(found.balance).toFixed(2)} USDT`],
      ['Invite Code', found.inviteCodeUsed],
      ...getRequestContextFields(req),
    ]);

    const token = signToken({
      role: 'member',
      userId: found.id,
      exp: Date.now() + MEMBER_TOKEN_TTL_MS,
    });
    const workspace = await fetchMemberWorkspace(found);
    res.json({ token, workspace });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
});

app.post('/api/auth/logout', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    await db.insert(userActivityLogs).values({
      id: makeId('ual'),
      eventType: 'logout',
      username: member.username,
      email: member.email,
      inviteCode: member.inviteCodeUsed,
      sessionLabel: 'Authenticated session',
    });
    await logActivity('Logout', member.email, 'Signed out of workspace');
    notifyTelegram('auth', 'Member Logout', [
      ['Username', member.username],
      ['Email', member.email],
      ...getRequestContextFields(req),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/auth/logout error:', err);
    res.status(500).json({ error: 'Logout failed.' });
  }
});

/* -------------------------------------------------------------------------- */
/* AUTHENTICATED MEMBER WORKSPACE ROUTES                                      */
/* -------------------------------------------------------------------------- */
app.get('/api/me/workspace', requireMember, async (req: AuthedRequest, res) => {
  try {
    const workspace = await fetchMemberWorkspace(req.member!);
    res.json(workspace);
  } catch (err) {
    console.error('GET /api/me/workspace error:', err);
    res.status(500).json({ error: 'Unable to load workspace.' });
  }
});

app.patch('/api/me/profile', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const username = String(req.body?.username ?? '').trim();
    if (username.length < 3 || username.length > 32 || !/^[a-zA-Z0-9._ -]+$/.test(username)) {
      res.status(400).json({ error: 'Display name must be 3–32 safe characters.' });
      return;
    }
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(ilike(users.username, username))
      .limit(1);
    if (existing.length > 0 && existing[0]!.id !== member.id) {
      res.status(409).json({ error: 'That display name is already in use.' });
      return;
    }
    await db.update(users).set({ username }).where(eq(users.id, member.id));
    await db.update(transactions).set({ username }).where(eq(transactions.userId, member.id));
    notifyTelegram('account', 'Profile Name Updated', [
      ['Previous Name', member.username],
      ['New Name', username],
      ['Email', member.email],
      ...getRequestContextFields(req),
    ]);
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('PATCH /api/me/profile error:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

app.patch('/api/me/avatar', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const rawUrl = req.body?.dataUrl ? String(req.body.dataUrl) : null;
    if (rawUrl && !isSafeImageUrl(rawUrl)) {
      res.status(400).json({ error: 'Unsupported or oversized image file.' });
      return;
    }
    await db.update(users).set({ avatarDataUrl: rawUrl }).where(eq(users.id, member.id));
    notifyTelegram('account', rawUrl ? 'Profile Avatar Updated' : 'Profile Avatar Removed', [
      ['Username', member.username],
      ['Email', member.email],
    ]);
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('PATCH /api/me/avatar error:', err);
    res.status(500).json({ error: 'Unable to update avatar.' });
  }
});

app.post('/api/me/withdrawal-password', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const currentPin = String(req.body?.currentPin ?? '').trim();
    const newPin = String(req.body?.newPin ?? '').trim();
    if (newPin.length < 4 || newPin.length > 32) {
      res.status(400).json({ error: 'Withdrawal password must be 4–32 characters.' });
      return;
    }
    if (member.withdrawalPasswordSet && member.withdrawalPasswordHash) {
      if (!currentPin || !verifySecretHash(currentPin, member.withdrawalPasswordHash)) {
        res.status(400).json({ error: 'Current withdrawal password is incorrect.' });
        return;
      }
    }
    const nextHash = hashSecret(newPin);
    await db
      .update(users)
      .set({ withdrawalPasswordSet: true, withdrawalPasswordHash: nextHash })
      .where(eq(users.id, member.id));
    await logActivity('Withdrawal Password Updated', member.username, 'Updated withdrawal PIN hash');
    notifyTelegram('account', 'Withdrawal Password Updated', [
      ['Username', member.username],
      ['Email', member.email],
      ['Status', member.withdrawalPasswordSet ? 'Changed' : 'First-time setup completed'],
      ...getRequestContextFields(req),
    ]);
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('POST /api/me/withdrawal-password error:', err);
    res.status(500).json({ error: 'Unable to save withdrawal password.' });
  }
});

app.post('/api/me/wallet', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    if (member.withdrawalWallet?.locked) {
      res.status(403).json({ error: 'Wallet is locked. Request an unlock from support first.' });
      return;
    }
    const network = req.body?.network === 'BEP-20' ? 'BEP-20' : 'TRC-20';
    const address = String(req.body?.address ?? '').trim();
    const trc20Address = req.body?.trc20Address ? String(req.body.trc20Address).trim() : undefined;
    const bep20Address = req.body?.bep20Address ? String(req.body.bep20Address).trim() : undefined;
    const qrDataUrl = req.body?.qrDataUrl ? String(req.body.qrDataUrl) : undefined;
    if (!address && !trc20Address && !bep20Address) {
      res.status(400).json({ error: 'Please enter a wallet address.' });
      return;
    }
    if (qrDataUrl && !isSafeImageUrl(qrDataUrl)) {
      res.status(400).json({ error: 'Invalid QR image format.' });
      return;
    }
    await db
      .update(users)
      .set({
        withdrawalWallet: {
          network,
          address: address || trc20Address || bep20Address || '',
          trc20Address,
          bep20Address,
          qrDataUrl,
          locked: true,
          changeRequested: false,
        },
      })
      .where(eq(users.id, member.id));
    await logActivity('Withdrawal Wallet Saved', member.username, `${network} credentials saved and locked`);
    notifyTelegram('account', 'Withdrawal Wallet Saved & Locked', [
      ['Username', member.username],
      ['Email', member.email],
      ['Network', network],
      ['Primary Address', address || trc20Address || bep20Address || 'N/A'],
      ['TRC-20', trc20Address || '—'],
      ['BEP-20', bep20Address || '—'],
      ['QR Uploaded', qrDataUrl ? 'Yes' : 'No'],
      ...getRequestContextFields(req),
    ]);
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('POST /api/me/wallet error:', err);
    res.status(500).json({ error: 'Unable to save wallet.' });
  }
});

app.post('/api/me/wallet/request-change', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    if (!member.withdrawalWallet) {
      res.status(400).json({ error: 'No saved wallet found.' });
      return;
    }
    await db
      .update(users)
      .set({
        withdrawalWallet: {
          ...member.withdrawalWallet,
          changeRequested: true,
        },
      })
      .where(eq(users.id, member.id));
    await logActivity(
      'Wallet Change Requested',
      member.username,
      'Requested admin unlock to update withdrawal addresses'
    );
    notifyTelegram('account', 'Wallet Unlock Request', [
      ['Username', member.username],
      ['Email', member.email],
      ['Saved Network', member.withdrawalWallet.network],
      ['Saved Address', member.withdrawalWallet.address],
      ...getRequestContextFields(req),
    ]);
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('POST /api/me/wallet/request-change error:', err);
    res.status(500).json({ error: 'Unable to send wallet change request.' });
  }
});

app.post('/api/me/deposits', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const amount = roundMoney(Number(req.body?.amount));
    const protocol = req.body?.protocol === 'BEP-20' ? 'BEP-20' : 'TRC-20';
    const referenceId = String(req.body?.referenceId ?? '').trim().slice(0, 120) || 'Not submitted';

    if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
      res.status(400).json({ error: 'Enter a valid deposit amount between 1 and 1,000,000 USDT.' });
      return;
    }

    const depositTxId = makeId('tx');
    await db.insert(transactions).values({
      id: depositTxId,
      userId: member.id,
      username: member.username,
      kind: 'deposit',
      amount,
      protocol,
      referenceId,
      status: 'pending',
      balanceDeducted: false,
      balanceBefore: member.balance,
      balanceAfter: member.balance,
    });
    await logActivity(
      'Deposit Submitted',
      member.username,
      `${amount.toFixed(2)} USDT (${protocol}) pending review`
    );
    notifyTelegram(
      'finance',
      'New Deposit Request',
      [
        ['Username', member.username],
        ['Email', member.email],
        ['Amount', `${amount.toFixed(2)} USDT`],
        ['Network', protocol],
        ['Reference / TxHash', referenceId],
        ['Current Balance', `${roundMoney(member.balance).toFixed(2)} USDT`],
        ...getRequestContextFields(req),
        ['Status', 'Pending Admin Review'],
      ],
      [
        [
          { text: '✅ Approve Deposit', callback_data: `txr:a:${depositTxId}` },
          { text: '❌ Reject Deposit', callback_data: `txr:r:${depositTxId}` },
        ],
      ]
    );
    const workspace = await fetchMemberWorkspace(member);
    res.status(201).json({ workspace });
  } catch (err) {
    console.error('POST /api/me/deposits error:', err);
    res.status(500).json({ error: 'Unable to submit deposit request.' });
  }
});

app.post('/api/me/withdrawals', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const amount = roundMoney(Number(req.body?.amount));
    const protocol = req.body?.protocol === 'BEP-20' ? 'BEP-20' : 'TRC-20';
    const targetAddress = String(req.body?.targetAddress ?? '').trim().slice(0, 160);
    const pin = String(req.body?.pin ?? '').trim();

    if (!Number.isFinite(amount) || amount < 1) {
      res.status(400).json({ error: 'Enter a valid withdrawal amount.' });
      return;
    }
    if (!targetAddress) {
      res.status(400).json({ error: 'A withdrawal address is required.' });
      return;
    }
    if (!member.withdrawalPasswordSet || !member.withdrawalPasswordHash) {
      res.status(400).json({ error: 'Please set a withdrawal password before submitting a withdrawal.' });
      return;
    }
    if (!pin || !verifySecretHash(pin, member.withdrawalPasswordHash)) {
      res.status(400).json({ error: 'Incorrect withdrawal password.' });
      return;
    }

    const wdResult = await db.transaction(async (tx) => {
      const [fresh] = await tx.select().from(users).where(eq(users.id, member.id)).limit(1);
      if (!fresh || fresh.balance < amount) {
        throw new Error('INSUFFICIENT_FUNDS');
      }
      const tierRows = await tx.select().from(vipTiers);
      const balBefore = roundMoney(fresh.balance);
      const balAfter = Math.max(0, roundMoney(fresh.balance - amount));
      const newTier = computeTierFromRows(balAfter + fresh.lockedOrderBalance, tierRows);
      const refId = `WD-${Date.now().toString().slice(-6)}`;

      await tx
        .update(users)
        .set({ balance: balAfter, vipTier: newTier })
        .where(eq(users.id, member.id));

      const withdrawTxId = makeId('tx');

      await tx.insert(transactions).values({
        id: withdrawTxId,
        userId: member.id,
        username: fresh.username,
        kind: 'withdraw',
        amount,
        protocol,
        referenceId: refId,
        targetAddress,
        status: 'pending',
        balanceDeducted: true,
        balanceBefore: balBefore,
        balanceAfter: balAfter,
        note: 'Held from main balance pending review',
      });

      await tx.insert(activityEvents).values({
        id: makeId('act'),
        action: 'Withdrawal Submitted',
        actor: fresh.username,
        detail: `${amount.toFixed(2)} USDT (${protocol}) deducted & pending review`,
      });
      return {
        txId: withdrawTxId,
        username: fresh.username,
        email: fresh.email,
        balBefore,
        balAfter,
        refId,
        newTier,
      };
    });

    notifyTelegram(
      'finance',
      'New Withdrawal Request',
      [
        ['Username', wdResult.username],
        ['Email', wdResult.email],
        ['Amount', `${amount.toFixed(2)} USDT`],
        ['Network', protocol],
        ['Target Address', targetAddress],
        ['Reference ID', wdResult.refId],
        ['Balance', `${wdResult.balBefore.toFixed(2)} → ${wdResult.balAfter.toFixed(2)} USDT`],
        ...getRequestContextFields(req),
        ['Status', 'Pending Admin Review'],
      ],
      [
        [
          { text: '✅ Approve Withdrawal', callback_data: `txr:a:${wdResult.txId}` },
          { text: '❌ Reject & Refund', callback_data: `txr:r:${wdResult.txId}` },
        ],
      ]
    );

    const workspace = await fetchMemberWorkspace(member);
    res.status(201).json({ workspace });
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_FUNDS') {
      res.status(400).json({ error: 'Insufficient main balance for this withdrawal.' });
      return;
    }
    console.error('POST /api/me/withdrawals error:', err);
    res.status(500).json({ error: 'Unable to submit withdrawal.' });
  }
});

app.post('/api/me/tasks', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const tierId = String(req.body?.tier ?? '') as VipTierId;
    if (!TIER_IDS.includes(tierId)) {
      res.status(400).json({ error: 'Invalid workspace tier.' });
      return;
    }
    const catalogName = String(req.body?.catalogName ?? '').trim().slice(0, 120) || tierId;
    const title = String(req.body?.title ?? '').trim().slice(0, 200) || 'Catalog Order';
    const orderValue = roundMoney(Number(req.body?.orderValue));
    if (!Number.isFinite(orderValue) || orderValue <= 0 || orderValue > 1_000_000) {
      res.status(400).json({ error: 'Invalid order value.' });
      return;
    }

    const taskResult = await db.transaction(async (tx) => {
      const [fresh] = await tx.select().from(users).where(eq(users.id, member.id)).limit(1);
      if (!fresh || fresh.balance < orderValue) {
        throw new Error('INSUFFICIENT_FUNDS');
      }
      const tierRows = await tx.select().from(vipTiers);
      const tierRow = tierRows.find((t) => t.id === tierId);
      if (!tierRow || !tierRow.enabled) {
        throw new Error('TIER_DISABLED');
      }
      // Server-authoritative commission rate & expected return from product or tier DB config
      const rawProductId = String(req.body?.productId ?? '').trim();
      let matchedProd: typeof vipProducts.$inferSelect | undefined;
      if (rawProductId) {
        const [byId] = await tx
          .select()
          .from(vipProducts)
          .where(and(eq(vipProducts.id, rawProductId), eq(vipProducts.tierId, tierId)))
          .limit(1);
        matchedProd = byId;
      }
      if (!matchedProd && title) {
        const [byName] = await tx
          .select()
          .from(vipProducts)
          .where(and(eq(vipProducts.tierId, tierId), eq(vipProducts.name, title)))
          .limit(1);
        matchedProd = byName;
      }

      const ratePercent =
        matchedProd?.commissionRate !== null &&
        matchedProd?.commissionRate !== undefined &&
        Number.isFinite(matchedProd.commissionRate)
          ? matchedProd.commissionRate
          : tierRow.ratePercent;

      const commission =
        matchedProd?.expectedReturn !== null &&
        matchedProd?.expectedReturn !== undefined &&
        Number.isFinite(matchedProd.expectedReturn) &&
        matchedProd.expectedReturn > orderValue
          ? roundMoney(matchedProd.expectedReturn - orderValue)
          : roundMoney((orderValue * ratePercent) / 100);

      const newBal = Math.max(0, roundMoney(fresh.balance - orderValue));
      const newLocked = roundMoney(fresh.lockedOrderBalance + orderValue);
      const newPending = roundMoney(fresh.pendingBalance + commission);
      const newTier = computeTierFromRows(newBal + newLocked, tierRows);

      await tx.insert(orders).values({
        id: makeId('ord'),
        userId: member.id,
        tier: tierId,
        catalogName,
        title,
        orderValue,
        commissionRate: ratePercent,
        commissionAmount: commission,
        status: 'pending',
      });

      await tx
        .update(users)
        .set({
          balance: newBal,
          lockedOrderBalance: newLocked,
          pendingBalance: newPending,
          vipTier: newTier,
        })
        .where(eq(users.id, member.id));

      await tx.insert(activityEvents).values({
        id: makeId('act'),
        action: 'Order Completed',
        actor: fresh.username,
        detail: `${title} (-${orderValue.toFixed(2)} USDT held, +${commission.toFixed(2)} USDT pending)`,
      });

      return {
        username: fresh.username,
        email: fresh.email,
        ratePercent,
        commission,
        newBal,
        newLocked,
        newPending,
      };
    });

    notifyTelegram('tasks', 'Task / Order Completed', [
      ['Username', taskResult.username],
      ['Email', taskResult.email],
      ['Tier', `${tierId} (${catalogName})`],
      ['Product', title],
      ['Order Value', `${orderValue.toFixed(2)} USDT`],
      ['Expected Return', `${roundMoney(orderValue + taskResult.commission).toFixed(2)} USDT`],
      ['Commission', `+${taskResult.commission.toFixed(2)} USDT (${taskResult.ratePercent}%)`],
      ['Remaining Balance', `${taskResult.newBal.toFixed(2)} USDT`],
      ['Locked Principal', `${taskResult.newLocked.toFixed(2)} USDT`],
      ['Pending Commission', `${taskResult.newPending.toFixed(2)} USDT`],
      ...getRequestContextFields(req),
    ]);

    const workspace = await fetchMemberWorkspace(member);
    res.status(201).json({ workspace });
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_FUNDS') {
      res.status(400).json({ error: 'Insufficient main balance to submit this order.' });
      return;
    }
    if (err instanceof Error && err.message === 'TIER_DISABLED') {
      res.status(400).json({ error: 'Selected tier is currently unavailable.' });
      return;
    }
    console.error('POST /api/me/tasks error:', err);
    res.status(500).json({ error: 'Unable to submit order.' });
  }
});

app.post('/api/me/payment-approval', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const payReqResult = await db.transaction(async (tx) => {
      const [fresh] = await tx.select().from(users).where(eq(users.id, member.id)).limit(1);
      if (!fresh) throw new Error('NO_USER');
      const principalAmt = roundMoney(fresh.lockedOrderBalance);
      const commissionAmt = roundMoney(fresh.pendingBalance);
      const totalReturn = roundMoney(principalAmt + commissionAmt);
      if (totalReturn <= 0) throw new Error('NOTHING_PENDING');

      const pendingExisting = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, member.id),
            eq(transactions.kind, 'reward'),
            eq(transactions.status, 'pending')
          )
        )
        .limit(1);
      if (pendingExisting.length > 0) throw new Error('ALREADY_PENDING');

      const refId = `PAYREQ-${Date.now().toString().slice(-6)}`;

      const payTxId = makeId('tx-rw');

      await tx.insert(transactions).values({
        id: payTxId,
        userId: member.id,
        username: fresh.username,
        kind: 'reward',
        amount: totalReturn,
        principalAmount: principalAmt,
        commissionAmount: commissionAmt,
        protocol: 'TRC-20',
        referenceId: refId,
        note: `Order return: ${principalAmt.toFixed(2)} principal + ${commissionAmt.toFixed(2)} commission`,
        status: 'pending',
        balanceDeducted: false,
      });

      await tx
        .update(orders)
        .set({ status: 'requested' })
        .where(and(eq(orders.userId, member.id), eq(orders.status, 'pending')));

      await tx.insert(activityEvents).values({
        id: makeId('act'),
        action: 'Payment Approval Requested',
        actor: fresh.username,
        detail: `${totalReturn.toFixed(2)} USDT (${principalAmt.toFixed(2)} principal + ${commissionAmt.toFixed(2)} commission)`,
      });

      return {
        txId: payTxId,
        username: fresh.username,
        email: fresh.email,
        principalAmt,
        commissionAmt,
        totalReturn,
        refId,
      };
    });

    notifyTelegram(
      'finance',
      'Payment Approval Requested',
      [
        ['Username', payReqResult.username],
        ['Email', payReqResult.email],
        ['Reference ID', payReqResult.refId],
        ['Principal Return', `${payReqResult.principalAmt.toFixed(2)} USDT`],
        ['Commission', `${payReqResult.commissionAmt.toFixed(2)} USDT`],
        ['Total Release', `${payReqResult.totalReturn.toFixed(2)} USDT`],
        ...getRequestContextFields(req),
        ['Status', 'Pending Admin Approval'],
      ],
      [
        [
          { text: '✅ Approve Payout', callback_data: `txr:a:${payReqResult.txId}` },
          { text: '❌ Reject Payout', callback_data: `txr:r:${payReqResult.txId}` },
        ],
      ]
    );

    const workspace = await fetchMemberWorkspace(member);
    res.status(201).json({ workspace });
  } catch (err) {
    if (err instanceof Error && err.message === 'ALREADY_PENDING') {
      res.status(409).json({ error: 'A payment approval request is already pending review.' });
      return;
    }
    if (err instanceof Error && err.message === 'NOTHING_PENDING') {
      res.status(400).json({ error: 'No pending order returns available.' });
      return;
    }
    console.error('POST /api/me/payment-approval error:', err);
    res.status(500).json({ error: 'Unable to submit payment approval request.' });
  }
});

app.post('/api/me/store-orders', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }
    const items = rawItems
      .map((entry: unknown) => {
        const obj = entry as { id?: unknown; qty?: unknown };
        return {
          id: String(obj.id ?? '').trim(),
          qty: Math.min(99, Math.max(0, Math.floor(Number(obj.qty ?? 0)))),
        };
      })
      .filter((i: { id: string; qty: number }) => i.id && i.qty > 0);
    if (items.length === 0) {
      res.status(400).json({ error: 'No valid cart items provided.' });
      return;
    }

    const ship = req.body?.shipping ?? {};
    const shippingDetails = {
      fullName: String(ship.fullName ?? '').trim().slice(0, 120),
      phone: String(ship.phone ?? '').trim().slice(0, 40),
      country: String(ship.country ?? '').trim().slice(0, 80),
      city: String(ship.city ?? '').trim().slice(0, 80),
      postalCode: String(ship.postalCode ?? '').trim().slice(0, 30),
      streetAddress: String(ship.streetAddress ?? '').trim().slice(0, 240),
      note: String(ship.note ?? '').trim().slice(0, 240),
      referenceId: String(req.body?.referenceId ?? '').trim().slice(0, 120) || `ORD-TX-${Date.now().toString().slice(-5)}`,
    };
    if (
      !shippingDetails.fullName ||
      !shippingDetails.phone ||
      !shippingDetails.country ||
      !shippingDetails.city ||
      !shippingDetails.postalCode ||
      !shippingDetails.streetAddress
    ) {
      res.status(400).json({ error: 'Please complete all required delivery fields.' });
      return;
    }

    const ids = items.map((i: { id: string }) => i.id);
    const dbProducts = await db
      .select()
      .from(storeProducts)
      .where(inArray(storeProducts.id, ids));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let totalQty = 0;
    let totalValue = 0;
    const names: string[] = [];
    for (const item of items) {
      const prod = productMap.get(item.id);
      if (!prod) continue;
      totalQty += item.qty;
      totalValue += prod.price * item.qty;
      names.push(prod.name);
    }
    if (totalQty === 0) {
      res.status(400).json({ error: 'Selected products were not found.' });
      return;
    }

    totalValue = roundMoney(totalValue);
    const [st] = await db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.id, 'primary'))
      .limit(1);
    const threshold = Math.max(1, st?.giftThreshold ?? 3);
    const giftUnlocked = totalQty >= threshold;
    const baseTitle =
      names.length === 1 && totalQty === 1
        ? names[0]!
        : `${st?.storeName ?? 'Essentials Store'} Bundle (${totalQty} items)`;
    const orderId = makeId('bsc');

    await db.insert(orders).values({
      id: orderId,
      userId: member.id,
      tier: 'VIP 1',
      catalogName: `${st?.badgeLabel ?? 'BASIC'} — ${st?.storeName ?? 'Essentials Store'}`,
      title: giftUnlocked ? `${baseTitle} + 1 Free Gift` : baseTitle,
      orderValue: totalValue,
      commissionRate: 0,
      commissionAmount: 0,
      status: 'pending',
      shippingDetails: { ...shippingDetails, giftUnlocked },
    });

    await logActivity(
      'Essentials Store Order',
      member.username,
      `${totalQty} item(s), ${totalValue.toFixed(2)} USDT · Ref ${shippingDetails.referenceId}${
        giftUnlocked ? ' (Free Gift unlocked)' : ''
      }`
    );
    notifyTelegram('tasks', 'New Essentials Store Order', [
      ['Username', member.username],
      ['Email', member.email],
      ['Order No', orderId.toUpperCase()],
      ['Items', `${totalQty} item(s) — ${names.slice(0, 4).join(', ')}`],
      ['Total', `${totalValue.toFixed(2)} USDT`],
      ['Free Gift', giftUnlocked ? 'Unlocked' : 'No'],
      ['Reference ID', shippingDetails.referenceId],
      ['Recipient', `${shippingDetails.fullName} (${shippingDetails.phone})`],
      ['Delivery', `${shippingDetails.streetAddress}, ${shippingDetails.city}, ${shippingDetails.country} ${shippingDetails.postalCode}`],
      ...getRequestContextFields(req),
    ]);

    const workspace = await fetchMemberWorkspace(member);
    res.status(201).json({
      orderNo: orderId.toUpperCase(),
      total: totalValue,
      items: totalQty,
      giftUnlocked,
      workspace,
    });
  } catch (err) {
    console.error('POST /api/me/store-orders error:', err);
    res.status(500).json({ error: 'Unable to record store order.' });
  }
});

app.post('/api/me/notices/read', requireMember, async (req: AuthedRequest, res) => {
  try {
    const member = req.member!;
    const matching = await db
      .select()
      .from(personalNotices)
      .where(or(eq(personalNotices.targetEmail, 'all'), eq(personalNotices.targetEmail, member.email)));

    for (const notice of matching) {
      const existing = Array.isArray(notice.readByEmails) ? notice.readByEmails : [];
      if (!existing.includes(member.email)) {
        await db
          .update(personalNotices)
          .set({ readByEmails: [...existing, member.email] })
          .where(eq(personalNotices.id, notice.id));
      }
    }
    const workspace = await fetchMemberWorkspace(member);
    res.json({ workspace });
  } catch (err) {
    console.error('POST /api/me/notices/read error:', err);
    res.status(500).json({ error: 'Unable to update notice status.' });
  }
});

/* -------------------------------------------------------------------------- */
/* ADMIN PASSCODE GATE                                                        */
/* -------------------------------------------------------------------------- */
app.get('/api/admin/status', async (req, res) => {
  try {
    await ensureSeeded();
    const status = await getAdminAuthStatus();
    const ipState = await getAdminIpBlockState(getClientIp(req));
    res.json({
      configured: status.configured,
      source: status.source,
      ...ipState,
    });
  } catch (err) {
    console.error('GET /api/admin/status error:', err);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

app.post('/api/admin/setup', async (req, res) => {
  try {
    await ensureSeeded();
    const clientIp = getClientIp(req);
    const ipState = await getAdminIpBlockState(clientIp);
    if (ipState.blocked) {
      res.status(403).json({
        error: 'This IP address has been blocked after 5 failed admin login attempts.',
        ...ipState,
      });
      return;
    }
    const passcode = String(req.body?.passcode ?? '').trim();
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
      return;
    }

    const status = await getAdminAuthStatus();
    if (status.configured) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }

    const passcodeHash = hashSecret(passcode);
    await db
      .insert(adminAuth)
      .values({ id: 'primary', passcodeHash, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: adminAuth.id,
        set: { passcodeHash, updatedAt: new Date() },
      });

    await resetAdminIpAttempts(clientIp);
    await logActivity('Admin Setup', 'Admin', 'Configured hashed admin passcode');
    notifyTelegram('admin', 'Admin Passcode Configured', [
      ['Action', 'Initial admin setup completed'],
      ...getRequestContextFields(req),
    ]);
    const token = signToken({ role: 'admin', exp: Date.now() + ADMIN_TOKEN_TTL_MS });
    res.status(201).json({ token });
  } catch (err) {
    console.error('POST /api/admin/setup error:', err);
    res.status(500).json({ error: 'Unable to configure admin passcode.' });
  }
});

app.post('/api/admin/unlock', async (req, res) => {
  try {
    await ensureSeeded();
    const clientIp = getClientIp(req);
    const currentIpState = await getAdminIpBlockState(clientIp);
    if (currentIpState.blocked) {
      res.status(403).json({
        error: 'This IP address has been blocked after 5 failed admin login attempts.',
        ...currentIpState,
      });
      return;
    }

    const passcode = String(req.body?.passcode ?? '');
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the admin passcode.', ...currentIpState });
      return;
    }
    const status = await getAdminAuthStatus();
    if (!status.configured) {
      res.status(409).json({ error: 'Admin passcode is not configured yet.' });
      return;
    }

    let ok = false;
    if (status.source === 'env') {
      ok = verifyPlaintextConstantTime(passcode, process.env['ADMIN_PASSCODE']!.trim());
    } else {
      ok = verifySecretHash(passcode, status.dbHash);
    }

    if (!ok) {
      const nextState = await recordAdminFailedAttempt(req);
      if (nextState.blocked) {
        await logActivity(
          'Admin IP Blocked',
          'Security',
          `Blocked IP ${clientIp} after ${nextState.failedAttempts}/${nextState.maxAttempts} failed admin passcode attempts`
        );
        const inlineKeyboard = isValidIpString(clientIp)
          ? [[{ text: '🔓 Unblock This IP', callback_data: `unip:${clientIp}` }]]
          : undefined;
        notifyTelegram(
          'admin',
          'ADMIN IP BLOCKED (5/5 Failed Attempts)',
          [
            ['Status', 'IP permanently blocked until unblocked by Admin'],
            ['Attempts', `${nextState.failedAttempts} / ${nextState.maxAttempts}`],
            ...getRequestContextFields(req),
          ],
          inlineKeyboard
        );
        res.status(403).json({
          error: 'IP address blocked after 5 incorrect admin login attempts.',
          ...nextState,
        });
        return;
      }

      notifyTelegram('admin', 'Failed Admin Unlock Attempt', [
        ['Attempt', `${nextState.failedAttempts} / ${nextState.maxAttempts}`],
        ['Remaining Attempts', String(nextState.remainingAttempts)],
        ['Status', 'Incorrect passcode entered'],
        ...getRequestContextFields(req),
      ]);
      res.status(401).json({
        error: `Incorrect admin passcode. ${nextState.remainingAttempts} ${
          nextState.remainingAttempts === 1 ? 'attempt' : 'attempts'
        } remaining before your IP is blocked.`,
        ...nextState,
      });
      return;
    }

    await resetAdminIpAttempts(clientIp);
    notifyTelegram('admin', 'Admin Panel Unlocked', [
      ...getRequestContextFields(req),
    ]);
    const token = signToken({ role: 'admin', exp: Date.now() + ADMIN_TOKEN_TTL_MS });
    res.json({ token });
  } catch (err) {
    console.error('POST /api/admin/unlock error:', err);
    res.status(500).json({ error: 'Unable to verify admin passcode.' });
  }
});

/* -------------------------------------------------------------------------- */
/* PROTECTED ADMIN ROUTES                                                     */
/* -------------------------------------------------------------------------- */
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const overview = await fetchAdminOverview();
    res.json(overview);
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

async function executeTransactionReview(
  txId: string,
  decision: 'approved' | 'rejected',
  actorLabel: string
) {
  const reviewInfo = await db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(transactions)
      .where(eq(transactions.id, txId))
      .limit(1);
    if (!target || target.status !== 'pending') {
      throw new Error('NOT_PENDING');
    }
    const [targetUser] = await tx
      .select()
      .from(users)
      .where(eq(users.id, target.userId))
      .limit(1);
    const tierRows = await tx.select().from(vipTiers);

    const balBefore = roundMoney(targetUser?.balance ?? 0);
    let balAfter = balBefore;

    if (targetUser) {
      if (target.kind === 'reward') {
        const principal = roundMoney(target.principalAmount ?? 0);
        const commission = roundMoney(
          target.commissionAmount ?? Math.max(0, target.amount - principal)
        );
        const totalRelease = roundMoney(principal + commission);
        const remainingLocked = Math.max(0, roundMoney(targetUser.lockedOrderBalance - principal));
        const remainingPending = Math.max(0, roundMoney(targetUser.pendingBalance - commission));

        if (decision === 'approved') {
          balAfter = roundMoney(balBefore + totalRelease);
          await tx
            .update(users)
            .set({
              balance: balAfter,
              lockedOrderBalance: remainingLocked,
              pendingBalance: remainingPending,
              totalCommission: roundMoney(targetUser.totalCommission + commission),
              vipTier: computeTierFromRows(balAfter + remainingLocked, tierRows),
            })
            .where(eq(users.id, targetUser.id));
          await tx
            .update(orders)
            .set({ status: 'approved' })
            .where(
              and(
                eq(orders.userId, targetUser.id),
                or(eq(orders.status, 'requested'), eq(orders.status, 'pending'))
              )
            );
          await tx.insert(personalNotices).values({
            id: makeId('notice'),
            title: 'Payment Approved',
            message:
              principal > 0
                ? `Success! ${principal.toFixed(2)} USDT principal + ${commission.toFixed(2)} USDT commission (${totalRelease.toFixed(2)} USDT total) returned to your main balance.`
                : `Success! ${commission.toFixed(2)} USDT has moved from Pending to your main balance.`,
            targetEmail: targetUser.email,
            readByEmails: [],
          });
        } else {
          balAfter = roundMoney(balBefore + principal);
          await tx
            .update(users)
            .set({
              balance: balAfter,
              lockedOrderBalance: remainingLocked,
              pendingBalance: remainingPending,
              vipTier: computeTierFromRows(balAfter + remainingLocked, tierRows),
            })
            .where(eq(users.id, targetUser.id));
          await tx
            .update(orders)
            .set({ status: 'rejected' })
            .where(
              and(
                eq(orders.userId, targetUser.id),
                or(eq(orders.status, 'requested'), eq(orders.status, 'pending'))
              )
            );
          await tx.insert(personalNotices).values({
            id: makeId('notice'),
            title: 'Payment Request Rejected',
            message:
              'Something went wrong,Admin Rejected Your Payment Request,Kindly Contact Support Inbox',
            targetEmail: targetUser.email,
            readByEmails: [],
          });
        }
      } else {
        if (decision === 'approved') {
          if (target.kind === 'deposit') {
            balAfter = roundMoney(balBefore + target.amount);
            await tx
              .update(users)
              .set({
                balance: balAfter,
                totalDeposits: roundMoney(targetUser.totalDeposits + target.amount),
                vipTier: computeTierFromRows(balAfter + targetUser.lockedOrderBalance, tierRows),
              })
              .where(eq(users.id, targetUser.id));
          } else {
            balAfter = target.balanceDeducted
              ? balBefore
              : Math.max(0, roundMoney(balBefore - target.amount));
            await tx
              .update(users)
              .set({
                balance: balAfter,
                totalWithdrawals: roundMoney(targetUser.totalWithdrawals + target.amount),
                vipTier: computeTierFromRows(balAfter + targetUser.lockedOrderBalance, tierRows),
              })
              .where(eq(users.id, targetUser.id));
          }
        } else if (target.kind === 'withdraw' && target.balanceDeducted) {
          balAfter = roundMoney(balBefore + target.amount);
          await tx
            .update(users)
            .set({
              balance: balAfter,
              vipTier: computeTierFromRows(balAfter + targetUser.lockedOrderBalance, tierRows),
            })
            .where(eq(users.id, targetUser.id));
        }

        await tx.insert(personalNotices).values({
          id: makeId('notice'),
          title:
            decision === 'approved'
              ? `${target.kind === 'deposit' ? 'Deposit' : 'Withdrawal'} Approved`
              : 'Payment Request Rejected',
          message:
            decision === 'approved'
              ? `Success! Your ${target.kind} of ${target.amount.toFixed(2)} USDT has been approved.`
              : target.kind === 'withdraw' && target.balanceDeducted
                ? `Something went wrong,Admin Rejected Your Payment Request,Kindly Contact Support Inbox (${target.amount.toFixed(2)} USDT refunded to main balance.)`
                : 'Something went wrong,Admin Rejected Your Payment Request,Kindly Contact Support Inbox',
          targetEmail: targetUser.email,
          readByEmails: [],
        });
      }
    }

    await tx
      .update(transactions)
      .set({
        status: decision,
        reviewedAt: new Date(),
        balanceBefore: balBefore,
        balanceAfter: balAfter,
      })
      .where(eq(transactions.id, txId));

    await tx.insert(activityEvents).values({
      id: makeId('act'),
      action: `${target.kind} ${decision}`,
      actor: actorLabel,
      detail: `${target.amount.toFixed(2)} USDT for ${target.username}`,
    });

    return {
      username: target.username,
      email: targetUser?.email ?? '',
      kind: target.kind,
      amount: target.amount,
      protocol: target.protocol,
      referenceId: target.referenceId,
      balBefore,
      balAfter,
    };
  });

  notifyTelegram(
    'finance',
    `${actorLabel} ${decision === 'approved' ? 'Approved' : 'Rejected'} ${reviewInfo.kind.toUpperCase()}`,
    [
      ['Member', reviewInfo.username],
      ['Email', reviewInfo.email],
      ['Amount', `${reviewInfo.amount.toFixed(2)} USDT`],
      ['Network', reviewInfo.protocol],
      ['Reference', reviewInfo.referenceId],
      ['Balance', `${reviewInfo.balBefore.toFixed(2)} → ${reviewInfo.balAfter.toFixed(2)} USDT`],
      ['Decision', decision.toUpperCase()],
      ['By', actorLabel],
    ]
  );

  return reviewInfo;
}

app.post('/api/admin/transactions/:id/review', requireAdmin, async (req, res) => {
  try {
    const txId = req.params['id']!;
    const decision =
      req.body?.decision === 'approved'
        ? 'approved'
        : req.body?.decision === 'rejected'
          ? 'rejected'
          : null;
    if (!decision) {
      res.status(400).json({ error: 'Invalid decision.' });
      return;
    }

    await executeTransactionReview(txId, decision, 'Admin');
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_PENDING') {
      res.status(409).json({ error: 'Transaction is no longer pending.' });
      return;
    }
    console.error('POST /api/admin/transactions/:id/review error:', err);
    res.status(500).json({ error: 'Unable to review transaction.' });
  }
});

app.post('/api/admin/invites', requireAdmin, async (req, res) => {
  try {
    const maxUses = Math.min(10000, Math.max(1, Math.floor(Number(req.body?.maxUses ?? 1))));
    const code = makeInviteCode();
    await db.insert(inviteCodes).values({
      code,
      createdBy: 'Admin',
      maxUses,
      uses: 0,
      active: true,
    });
    await logActivity('Invite Generated', 'Admin', `${code} (max ${maxUses})`);
    notifyTelegram('admin', 'Invite Code Generated', [
      ['Code', code],
      ['Max Uses', maxUses],
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ code, overview });
  } catch (err) {
    console.error('POST /api/admin/invites error:', err);
    res.status(500).json({ error: 'Unable to generate invite code.' });
  }
});

app.patch('/api/admin/invites/:code', requireAdmin, async (req, res) => {
  try {
    const code = req.params['code']!;
    const [existing] = await db
      .select()
      .from(inviteCodes)
      .where(eq(inviteCodes.code, code))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Invite code not found.' });
      return;
    }
    await db
      .update(inviteCodes)
      .set({ active: !existing.active })
      .where(eq(inviteCodes.code, code));
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/invites/:code error:', err);
    res.status(500).json({ error: 'Unable to update invite code.' });
  }
});

app.delete('/api/admin/invites/:code', requireAdmin, async (req, res) => {
  try {
    await db.delete(inviteCodes).where(eq(inviteCodes.code, req.params['code']!));
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('DELETE /api/admin/invites/:code error:', err);
    res.status(500).json({ error: 'Unable to delete invite code.' });
  }
});

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const username = String(req.body?.username ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const inviteCode = String(req.body?.inviteCode ?? 'DEMO-2026').trim().toUpperCase();
    const rawPassword = String(req.body?.password ?? '').trim();
    if (username.length < 3 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Provide a valid username (3+ chars) and email.' });
      return;
    }
    // Never hardcode a reusable default password — generate a random token if Admin omitted one
    const passwordToHash = rawPassword.length >= 6 ? rawPassword : crypto.randomBytes(18).toString('base64url');
    const [inserted] = await db
      .insert(users)
      .values({
        id: makeId('user'),
        username,
        email,
        passwordHash: hashSecret(passwordToHash),
        role: 'user',
        inviteCodeUsed: inviteCode,
        ownInviteCode: makeOwnReferralCode(),
        balance: 0,
        lockedOrderBalance: 0,
        pendingBalance: 0,
        totalDeposits: 0,
        totalWithdrawals: 0,
        totalCommission: 0,
        vipTier: 'Unranked',
        banned: false,
      })
      .returning();
    await logActivity('User Created', 'Admin', inserted!.email);
    notifyTelegram('admin', 'User Account Created by Admin', [
      ['Username', inserted!.username],
      ['Email', inserted!.email],
      ['Invite Code', inserted!.inviteCodeUsed],
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ overview, temporaryPasswordGenerated: rawPassword.length < 6 });
  } catch (err) {
    console.error('POST /api/admin/users error:', err);
    res.status(409).json({ error: 'Username or email already exists.' });
  }
});

app.patch('/api/admin/users/:id/ban', requireAdmin, async (req, res) => {
  try {
    const userId = req.params['id']!;
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await db.update(users).set({ banned: !existing.banned }).where(eq(users.id, userId));
    notifyTelegram('admin', !existing.banned ? 'Member Paused / Banned' : 'Member Restored', [
      ['Username', existing.username],
      ['Email', existing.email],
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/users/:id/ban error:', err);
    res.status(500).json({ error: 'Unable to update user status.' });
  }
});

app.post('/api/admin/users/:id/unlock-wallet', requireAdmin, async (req, res) => {
  try {
    const userId = req.params['id']!;
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (existing.withdrawalWallet) {
      await db
        .update(users)
        .set({
          withdrawalWallet: {
            ...existing.withdrawalWallet,
            locked: false,
            changeRequested: false,
          },
        })
        .where(eq(users.id, userId));
    }
    await db.insert(personalNotices).values({
      id: makeId('notice'),
      title: 'Withdrawal Wallet Unlocked',
      message:
        'Support has unlocked your withdrawal wallet settings. You may now update and re-save your TRC-20 or BEP-20 address.',
      targetEmail: existing.email,
      readByEmails: [],
    });
    await logActivity('Wallet Unlocked', 'Admin', `Unlocked withdrawal credentials for ${existing.username}`);
    notifyTelegram('admin', 'Withdrawal Wallet Unlocked', [
      ['Username', existing.username],
      ['Email', existing.email],
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('POST /api/admin/users/:id/unlock-wallet error:', err);
    res.status(500).json({ error: 'Unable to unlock user wallet.' });
  }
});

app.post('/api/admin/users/:id/adjust-balance', requireAdmin, async (req, res) => {
  try {
    const userId = req.params['id']!;
    const delta = roundMoney(Number(req.body?.delta));
    if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 1_000_000) {
      res.status(400).json({ error: 'Enter a non-zero adjustment within ±1,000,000 USDT.' });
      return;
    }
    const adjInfo = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!existing) throw new Error('NOT_FOUND');
      const tierRows = await tx.select().from(vipTiers);
      const nextBal = Math.max(0, roundMoney(existing.balance + delta));
      await tx
        .update(users)
        .set({
          balance: nextBal,
          vipTier: computeTierFromRows(nextBal + existing.lockedOrderBalance, tierRows),
        })
        .where(eq(users.id, userId));
      await tx.insert(activityEvents).values({
        id: makeId('act'),
        action: 'Balance Adjusted',
        actor: 'Admin',
        detail: `${delta > 0 ? '+' : ''}${delta.toFixed(2)} USDT adjustment for ${existing.username}`,
      });
      return { username: existing.username, email: existing.email, prevBal: existing.balance, nextBal };
    });
    notifyTelegram('finance', 'Admin Balance Adjustment', [
      ['Member', adjInfo.username],
      ['Email', adjInfo.email],
      ['Adjustment', `${delta > 0 ? '+' : ''}${delta.toFixed(2)} USDT`],
      ['Balance', `${adjInfo.prevBal.toFixed(2)} → ${adjInfo.nextBal.toFixed(2)} USDT`],
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    console.error('POST /api/admin/users/:id/adjust-balance error:', err);
    res.status(500).json({ error: 'Unable to adjust balance.' });
  }
});

app.patch('/api/admin/tiers/:id', requireAdmin, async (req, res) => {
  try {
    const tierId = req.params['id']! as VipTierId;
    if (!TIER_IDS.includes(tierId)) {
      res.status(400).json({ error: 'Invalid tier ID.' });
      return;
    }
    const patch = req.body ?? {};
    const update: Partial<typeof vipTiers.$inferInsert> = {};
    if (typeof patch.name === 'string') update.name = patch.name.trim().slice(0, 80);
    if (typeof patch.subtitle === 'string') update.subtitle = patch.subtitle.trim().slice(0, 120);
    if (typeof patch.rangeLabel === 'string') update.rangeLabel = patch.rangeLabel.trim().slice(0, 60);
    if (patch.minBalance !== undefined && Number.isFinite(Number(patch.minBalance))) {
      update.minBalance = Math.max(0, roundMoney(Number(patch.minBalance)));
    }
    if (patch.ratePercent !== undefined && Number.isFinite(Number(patch.ratePercent))) {
      update.ratePercent = Math.min(100, Math.max(0, roundMoney(Number(patch.ratePercent))));
    }
    if (patch.maxOrders !== undefined && Number.isFinite(Number(patch.maxOrders))) {
      update.maxOrders = Math.min(500, Math.max(1, Math.floor(Number(patch.maxOrders))));
    }
    if (typeof patch.enabled === 'boolean') update.enabled = patch.enabled;
    if (patch.iconDataUrl !== undefined) {
      const icon = patch.iconDataUrl ? String(patch.iconDataUrl) : null;
      if (icon && !isSafeImageUrl(icon)) {
        res.status(400).json({ error: 'Invalid tier icon image.' });
        return;
      }
      update.iconDataUrl = icon;
    }
    await db.update(vipTiers).set(update).where(eq(vipTiers.id, tierId));

    // Recompute user tiers dynamically
    const [allTiers, allUsers] = await Promise.all([
      db.select().from(vipTiers),
      db.select().from(users),
    ]);
    for (const u of allUsers) {
      const nextTier = computeTierFromRows(u.balance + u.lockedOrderBalance, allTiers);
      if (nextTier !== u.vipTier) {
        await db.update(users).set({ vipTier: nextTier }).where(eq(users.id, u.id));
      }
    }
    await logActivity('VIP Level Updated', 'Admin', `Updated ${tierId} settings`);
    const updatedTier = allTiers.find((t) => t.id === tierId);
    notifyTelegram('admin', `VIP Level Updated (${tierId})`, [
      ['Name', updatedTier?.name ?? tierId],
      ['Min Balance', updatedTier ? `${updatedTier.minBalance.toFixed(2)} USDT` : '—'],
      ['Default Return %', updatedTier ? `${updatedTier.ratePercent}%` : '—'],
      ['Max Orders', updatedTier?.maxOrders ?? '—'],
      ['Enabled', updatedTier?.enabled !== false ? 'Yes' : 'No'],
      ['Updated Fields', Object.keys(update).join(', ')],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/tiers/:id error:', err);
    res.status(500).json({ error: 'Unable to update VIP tier.' });
  }
});

app.post('/api/admin/vip-products', requireAdmin, async (req, res) => {
  try {
    const tierId = String(req.body?.tierId ?? '') as VipTierId;
    if (!TIER_IDS.includes(tierId)) {
      res.status(400).json({ error: 'Invalid tier ID.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim().slice(0, 120);
    const sku = String(req.body?.sku ?? `SKU-${Date.now().toString().slice(-4)}`).trim().slice(0, 40);
    const category = String(req.body?.category ?? 'General').trim().slice(0, 40);
    const description = String(req.body?.description ?? '').trim().slice(0, 400);
    const basePrice = roundMoney(Number(req.body?.basePrice));
    const defaultQty = Math.min(99, Math.max(1, Math.floor(Number(req.body?.defaultQty ?? 1))));
    const image = String(req.body?.image ?? '/src/assets/images/prod_desk_lamp_1798122712845.jpg');
    const rawRate = req.body?.commissionRate;
    const rawExpected = req.body?.expectedReturn;
    let commissionRate: number | null = null;
    let expectedReturn: number | null = null;

    if (!name || !Number.isFinite(basePrice) || basePrice <= 0 || basePrice > 1_000_000) {
      res.status(400).json({ error: 'Provide a valid product name and price.' });
      return;
    }
    if (!isSafeImageUrl(image)) {
      res.status(400).json({ error: 'Invalid product image.' });
      return;
    }
    if (rawRate !== undefined && rawRate !== null && rawRate !== '') {
      const parsed = Number(rawRate);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 500) {
        commissionRate = roundMoney(parsed);
      }
    }
    if (rawExpected !== undefined && rawExpected !== null && rawExpected !== '') {
      const parsed = Number(rawExpected);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5_000_000) {
        expectedReturn = roundMoney(parsed);
      }
    }
    if (expectedReturn === null && commissionRate !== null) {
      expectedReturn = roundMoney(basePrice + (basePrice * commissionRate) / 100);
    }
    if (commissionRate === null && expectedReturn !== null && basePrice > 0) {
      commissionRate = roundMoney(Math.max(0, ((expectedReturn - basePrice) / basePrice) * 100));
    }

    const newId = makeId('p');
    await db.insert(vipProducts).values({
      id: newId,
      tierId,
      sku,
      name,
      category,
      description,
      basePrice,
      commissionRate,
      expectedReturn,
      defaultQty,
      image,
    });
    await logActivity('Product Added', 'Admin', `Added ${name} to ${tierId}`);
    notifyTelegram('admin', `VIP Product Added (${tierId})`, [
      ['Product', name],
      ['SKU', sku],
      ['Category', category],
      ['Price', `${basePrice.toFixed(2)} USDT`],
      ['Return %', commissionRate !== null ? `${commissionRate}%` : 'Tier Default'],
      ['Expected Return', expectedReturn !== null ? `${expectedReturn.toFixed(2)} USDT` : 'Tier Default'],
      ['Qty', defaultQty],
      ['Description', description || '—'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ overview });
  } catch (err) {
    console.error('POST /api/admin/vip-products error:', err);
    res.status(500).json({ error: 'Unable to add product.' });
  }
});

app.patch('/api/admin/vip-products/:id', requireAdmin, async (req, res) => {
  try {
    const productId = req.params['id']!;
    const [existing] = await db
      .select()
      .from(vipProducts)
      .where(eq(vipProducts.id, productId))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const patch = req.body ?? {};
    const update: Partial<typeof vipProducts.$inferInsert> = {};
    if (typeof patch.name === 'string') update.name = patch.name.trim().slice(0, 120);
    if (typeof patch.sku === 'string') update.sku = patch.sku.trim().slice(0, 40);
    if (typeof patch.category === 'string') update.category = patch.category.trim().slice(0, 40);
    if (typeof patch.description === 'string') update.description = patch.description.trim().slice(0, 400);
    if (patch.basePrice !== undefined && Number.isFinite(Number(patch.basePrice))) {
      update.basePrice = Math.min(1_000_000, Math.max(0.01, roundMoney(Number(patch.basePrice))));
    }
    if (patch.defaultQty !== undefined && Number.isFinite(Number(patch.defaultQty))) {
      update.defaultQty = Math.min(99, Math.max(1, Math.floor(Number(patch.defaultQty))));
    }
    if (patch.commissionRate !== undefined) {
      if (patch.commissionRate === null || patch.commissionRate === '') {
        update.commissionRate = null;
      } else {
        const parsed = Number(patch.commissionRate);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 500) {
          update.commissionRate = roundMoney(parsed);
        }
      }
    }
    if (patch.expectedReturn !== undefined) {
      if (patch.expectedReturn === null || patch.expectedReturn === '') {
        update.expectedReturn = null;
      } else {
        const parsed = Number(patch.expectedReturn);
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5_000_000) {
          update.expectedReturn = roundMoney(parsed);
        }
      }
    }
    if (typeof patch.image === 'string') {
      if (!isSafeImageUrl(patch.image)) {
        res.status(400).json({ error: 'Invalid product image.' });
        return;
      }
      update.image = patch.image;
    }

    const [updated] = await db
      .update(vipProducts)
      .set(update)
      .where(eq(vipProducts.id, productId))
      .returning();

    const row = updated ?? existing;
    await logActivity('VIP Product Updated', 'Admin', `Updated ${row.name} (${row.tierId})`);
    notifyTelegram('admin', `VIP Product Edited (${row.tierId})`, [
      ['Product', row.name],
      ['SKU', row.sku],
      ['Category', row.category],
      ['Price', `${row.basePrice.toFixed(2)} USDT`],
      ['Return %', row.commissionRate !== null ? `${row.commissionRate}%` : 'Tier Default'],
      ['Expected Return', row.expectedReturn !== null ? `${row.expectedReturn.toFixed(2)} USDT` : 'Tier Default'],
      ['Qty', row.defaultQty],
      ['Updated Fields', Object.keys(update).join(', ')],
      ['Photo Changed', update.image ? 'Yes' : 'No'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/vip-products/:id error:', err);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

app.delete('/api/admin/vip-products/:id', requireAdmin, async (req, res) => {
  try {
    const productId = req.params['id']!;
    const [existing] = await db
      .select()
      .from(vipProducts)
      .where(eq(vipProducts.id, productId))
      .limit(1);
    await db.delete(vipProducts).where(eq(vipProducts.id, productId));
    await logActivity(
      'Product Removed',
      'Admin',
      existing ? `Removed ${existing.name} from ${existing.tierId}` : 'Removed VIP catalog product'
    );
    notifyTelegram('admin', `VIP Product Removed${existing ? ` (${existing.tierId})` : ''}`, [
      ['Product', existing?.name ?? productId],
      ['SKU', existing?.sku ?? '—'],
      ['Price', existing ? `${existing.basePrice.toFixed(2)} USDT` : '—'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('DELETE /api/admin/vip-products/:id error:', err);
    res.status(500).json({ error: 'Unable to delete product.' });
  }
});

app.patch('/api/admin/store-settings', requireAdmin, async (req, res) => {
  try {
    const patch = req.body ?? {};
    const update: Partial<typeof storeSettings.$inferInsert> = { updatedAt: new Date() };
    if (typeof patch.enabled === 'boolean') update.enabled = patch.enabled;
    if (typeof patch.storeName === 'string') update.storeName = patch.storeName.trim().slice(0, 80);
    if (typeof patch.badgeLabel === 'string') update.badgeLabel = patch.badgeLabel.trim().slice(0, 24);
    if (typeof patch.subtitle === 'string') update.subtitle = patch.subtitle.trim().slice(0, 160);
    if (typeof patch.promoTitle === 'string') update.promoTitle = patch.promoTitle.trim().slice(0, 160);
    if (patch.giftThreshold !== undefined && Number.isFinite(Number(patch.giftThreshold))) {
      update.giftThreshold = Math.min(50, Math.max(1, Math.floor(Number(patch.giftThreshold))));
    }
    if (typeof patch.trc20Address === 'string') update.trc20Address = patch.trc20Address.trim().slice(0, 128);
    if (typeof patch.paymentProcedure === 'string') update.paymentProcedure = patch.paymentProcedure.slice(0, 2000);
    if (patch.iconDataUrl !== undefined) {
      const icon = patch.iconDataUrl ? String(patch.iconDataUrl) : null;
      if (icon && !isSafeImageUrl(icon)) {
        res.status(400).json({ error: 'Invalid store icon image.' });
        return;
      }
      update.iconDataUrl = icon;
    }
    if (patch.trc20QrDataUrl !== undefined) {
      const qr = patch.trc20QrDataUrl ? String(patch.trc20QrDataUrl) : null;
      if (qr && !isSafeImageUrl(qr)) {
        res.status(400).json({ error: 'Invalid store QR image.' });
        return;
      }
      update.trc20QrDataUrl = qr;
    }
    await db.update(storeSettings).set(update).where(eq(storeSettings.id, 'primary'));
    await logActivity('Essentials Store Updated', 'Admin', 'Updated Essentials Store configuration');
    notifyTelegram('admin', 'Essentials Store Settings Updated', [
      ['Updated Fields', Object.keys(update).filter((k) => k !== 'updatedAt').join(', ')],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/store-settings error:', err);
    res.status(500).json({ error: 'Unable to update store settings.' });
  }
});

app.get('/api/admin/store-products', requireAdmin, async (req, res) => {
  try {
    const result = await queryStoreProducts({
      search: String(req.query['search'] ?? ''),
      category: String(req.query['category'] ?? 'All'),
      page: Number(req.query['page'] ?? 1),
      pageSize: Number(req.query['pageSize'] ?? 12),
    });
    res.json(result);
  } catch (err) {
    console.error('GET /api/admin/store-products error:', err);
    res.status(500).json({ error: 'Unable to load store catalog.' });
  }
});

app.post('/api/admin/store-products', requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim().slice(0, 140);
    const sku = String(req.body?.sku ?? `ES-${Date.now().toString().slice(-4)}`).trim().slice(0, 40);
    const categoryRaw = String(req.body?.category ?? 'Home Needs');
    const category = (ADMIN_ALLOWED_CATEGORIES as readonly string[]).includes(categoryRaw)
      ? categoryRaw
      : 'Home Needs';
    const price = roundMoney(Number(req.body?.price));
    const description = String(req.body?.description ?? '').trim().slice(0, 500);
    const image = String(req.body?.image ?? '/src/assets/images/prod_desk_lamp_1798122712845.jpg');
    const rawRate = req.body?.commissionRate;
    const rawExpected = req.body?.expectedReturn;
    let commissionRate: number | null = null;
    let expectedReturn: number | null = null;

    if (!name || !Number.isFinite(price) || price <= 0 || price > 1_000_000) {
      res.status(400).json({ error: 'Provide a valid store product name and price.' });
      return;
    }
    if (!isSafeImageUrl(image)) {
      res.status(400).json({ error: 'Invalid product image.' });
      return;
    }
    if (rawRate !== undefined && rawRate !== null && rawRate !== '') {
      const parsed = Number(rawRate);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 500) {
        commissionRate = roundMoney(parsed);
      }
    }
    if (rawExpected !== undefined && rawExpected !== null && rawExpected !== '') {
      const parsed = Number(rawExpected);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5_000_000) {
        expectedReturn = roundMoney(parsed);
      }
    }
    if (expectedReturn === null && commissionRate !== null) {
      expectedReturn = roundMoney(price + (price * commissionRate) / 100);
    }
    if (commissionRate === null && expectedReturn !== null && price > 0) {
      commissionRate = roundMoney(Math.max(0, ((expectedReturn - price) / price) * 100));
    }

    await db.insert(storeProducts).values({
      id: makeId('bs'),
      sku,
      name,
      category,
      price,
      commissionRate,
      expectedReturn,
      image,
      description,
      sortOrder: 0, // place newly added items at the top of the catalog
    });
    await logActivity('Store Product Added', 'Admin', `Added ${name} to Essentials Store`);
    notifyTelegram('admin', 'Essentials Store Product Added', [
      ['Product', name],
      ['SKU', sku],
      ['Category', category],
      ['Price', `${price.toFixed(2)} USDT`],
      ['Return %', commissionRate !== null ? `${commissionRate}%` : '—'],
      ['Expected Return', expectedReturn !== null ? `${expectedReturn.toFixed(2)} USDT` : '—'],
      ['Description', description || '—'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ overview });
  } catch (err) {
    console.error('POST /api/admin/store-products error:', err);
    res.status(500).json({ error: 'Unable to add store product.' });
  }
});

app.patch('/api/admin/store-products/:id', requireAdmin, async (req, res) => {
  try {
    const productId = req.params['id']!;
    const [existing] = await db
      .select()
      .from(storeProducts)
      .where(eq(storeProducts.id, productId))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Store product not found.' });
      return;
    }

    const patch = req.body ?? {};
    const update: Partial<typeof storeProducts.$inferInsert> = {};
    if (typeof patch.name === 'string') update.name = patch.name.trim().slice(0, 140);
    if (typeof patch.sku === 'string') update.sku = patch.sku.trim().slice(0, 40);
    if (typeof patch.category === 'string' && (ADMIN_ALLOWED_CATEGORIES as readonly string[]).includes(patch.category)) {
      update.category = patch.category;
    }
    if (typeof patch.description === 'string') update.description = patch.description.trim().slice(0, 500);
    if (patch.price !== undefined && Number.isFinite(Number(patch.price))) {
      update.price = Math.min(1_000_000, Math.max(0.01, roundMoney(Number(patch.price))));
    }
    if (patch.commissionRate !== undefined) {
      if (patch.commissionRate === null || patch.commissionRate === '') {
        update.commissionRate = null;
      } else {
        const parsed = Number(patch.commissionRate);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 500) {
          update.commissionRate = roundMoney(parsed);
        }
      }
    }
    if (patch.expectedReturn !== undefined) {
      if (patch.expectedReturn === null || patch.expectedReturn === '') {
        update.expectedReturn = null;
      } else {
        const parsed = Number(patch.expectedReturn);
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5_000_000) {
          update.expectedReturn = roundMoney(parsed);
        }
      }
    }
    if (typeof patch.image === 'string') {
      if (!isSafeImageUrl(patch.image)) {
        res.status(400).json({ error: 'Invalid product image.' });
        return;
      }
      update.image = patch.image;
    }

    const [updated] = await db
      .update(storeProducts)
      .set(update)
      .where(eq(storeProducts.id, productId))
      .returning();

    const row = updated ?? existing;
    await logActivity('Store Product Updated', 'Admin', `Updated ${row.name} in Essentials Store`);
    notifyTelegram('admin', 'Essentials Store Product Edited', [
      ['Product', row.name],
      ['SKU', row.sku],
      ['Category', row.category],
      ['Price', `${row.price.toFixed(2)} USDT`],
      ['Return %', row.commissionRate !== null ? `${row.commissionRate}%` : '—'],
      ['Expected Return', row.expectedReturn !== null ? `${row.expectedReturn.toFixed(2)} USDT` : '—'],
      ['Updated Fields', Object.keys(update).join(', ')],
      ['Photo Changed', update.image ? 'Yes' : 'No'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/store-products/:id error:', err);
    res.status(500).json({ error: 'Unable to update store product.' });
  }
});

app.delete('/api/admin/store-products/:id', requireAdmin, async (req, res) => {
  try {
    const productId = req.params['id']!;
    const [existing] = await db
      .select()
      .from(storeProducts)
      .where(eq(storeProducts.id, productId))
      .limit(1);
    await db.delete(storeProducts).where(eq(storeProducts.id, productId));
    await logActivity(
      'Store Product Removed',
      'Admin',
      existing ? `Removed ${existing.name} from Essentials Store` : 'Removed item from Essentials Store'
    );
    notifyTelegram('admin', 'Essentials Store Product Removed', [
      ['Product', existing?.name ?? productId],
      ['SKU', existing?.sku ?? '—'],
      ['Price', existing ? `${existing.price.toFixed(2)} USDT` : '—'],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('DELETE /api/admin/store-products/:id error:', err);
    res.status(500).json({ error: 'Unable to remove store product.' });
  }
});

app.post('/api/admin/store-products/reset', requireAdmin, async (req, res) => {
  try {
    await db.delete(storeProducts);
    const allProducts = buildSeedStoreProducts();
    const chunkSize = 100;
    for (let i = 0; i < allProducts.length; i += chunkSize) {
      await db.insert(storeProducts).values(allProducts.slice(i, i + chunkSize));
    }
    await logActivity(
      'Store Catalog Reset',
      'Admin',
      `Restored default ${allProducts.length} Essentials Store products`
    );
    notifyTelegram('admin', 'Essentials Store Catalog Reset', [
      ['Restored Products', allProducts.length],
      ...getRequestContextFields(req),
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview, restoredCount: allProducts.length });
  } catch (err) {
    console.error('POST /api/admin/store-products/reset error:', err);
    res.status(500).json({ error: 'Unable to reset store catalog.' });
  }
});

app.patch('/api/admin/site-settings', requireAdmin, async (req, res) => {
  try {
    const patch = req.body ?? {};
    const update: Partial<typeof siteSettings.$inferInsert> = { updatedAt: new Date() };
    if (typeof patch.brandName === 'string') update.brandName = patch.brandName.trim().slice(0, 80);
    if (typeof patch.announcement === 'string') update.announcement = patch.announcement.trim().slice(0, 500);
    if (typeof patch.trc20Address === 'string') update.trc20Address = patch.trc20Address.trim().slice(0, 128);
    if (typeof patch.bep20Address === 'string') update.bep20Address = patch.bep20Address.trim().slice(0, 128);
    if (typeof patch.supportLabel === 'string') update.supportLabel = patch.supportLabel.trim().slice(0, 80);
    if (typeof patch.supportEmail === 'string') update.supportEmail = patch.supportEmail.trim().slice(0, 120);
    if (typeof patch.serviceHours === 'string') update.serviceHours = patch.serviceHours.trim().slice(0, 60);
    if (typeof patch.paymentInstructions === 'string') update.paymentInstructions = patch.paymentInstructions.slice(0, 1500);
    if (typeof patch.referralNote === 'string') update.referralNote = patch.referralNote.slice(0, 500);
    if (typeof patch.supportUrl === 'string') {
      if (!isSafeSupportUrl(patch.supportUrl)) {
        res.status(400).json({ error: 'Support URL must use https://, http://, or mailto:.' });
        return;
      }
      update.supportUrl = patch.supportUrl.trim();
    }
    for (const imgField of ['logoDataUrl', 'trc20QrDataUrl', 'bep20QrDataUrl'] as const) {
      if (patch[imgField] !== undefined) {
        const val = patch[imgField] ? String(patch[imgField]) : null;
        if (val && !isSafeImageUrl(val)) {
          res.status(400).json({ error: `Invalid image supplied for ${imgField}.` });
          return;
        }
        update[imgField] = val;
      }
    }
    await db.update(siteSettings).set(update).where(eq(siteSettings.id, 'primary'));
    await logActivity('Site Content Updated', 'Admin', 'Updated site settings & deposit configuration');
    notifyTelegram('admin', 'Site & Deposit Settings Updated', [
      ['Updated Fields', Object.keys(update).filter((k) => k !== 'updatedAt').join(', ')],
    ]);
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('PATCH /api/admin/site-settings error:', err);
    res.status(500).json({ error: 'Unable to update site settings.' });
  }
});

app.post('/api/admin/announcements', requireAdmin, async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const message = String(req.body?.message ?? '').trim().slice(0, 1500);
    if (!title || !message) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    await db.insert(announcements).values({
      id: makeId('ann'),
      title,
      message,
      author: 'Admin',
    });
    await db
      .update(siteSettings)
      .set({ announcement: message, updatedAt: new Date() })
      .where(eq(siteSettings.id, 'primary'));
    await logActivity('Announcement Published', 'Admin', title);
    notifyTelegram('admin', 'Announcement Published', [
      ['Title', title],
      ['Message', message],
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ overview });
  } catch (err) {
    console.error('POST /api/admin/announcements error:', err);
    res.status(500).json({ error: 'Unable to publish announcement.' });
  }
});

app.delete('/api/admin/announcements/:id', requireAdmin, async (req, res) => {
  try {
    await db.delete(announcements).where(eq(announcements.id, req.params['id']!));
    const latest = await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.createdAt))
      .limit(1);
    await db
      .update(siteSettings)
      .set({ announcement: latest[0]?.message ?? 'Welcome to DropifyCommerce', updatedAt: new Date() })
      .where(eq(siteSettings.id, 'primary'));
    const overview = await fetchAdminOverview();
    res.json({ overview });
  } catch (err) {
    console.error('DELETE /api/admin/announcements/:id error:', err);
    res.status(500).json({ error: 'Unable to remove announcement.' });
  }
});

app.post('/api/admin/notices', requireAdmin, async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const message = String(req.body?.message ?? '').trim().slice(0, 1500);
    const targetEmails = Array.isArray(req.body?.targetEmails)
      ? req.body.targetEmails.map((e: unknown) => String(e ?? '').trim()).filter(Boolean)
      : [];
    if (!title || !message || targetEmails.length === 0) {
      res.status(400).json({ error: 'Title, message, and at least one recipient are required.' });
      return;
    }
    for (const targetEmail of targetEmails.slice(0, 200)) {
      await db.insert(personalNotices).values({
        id: makeId('notice'),
        title,
        message,
        targetEmail,
        readByEmails: [],
      });
    }
    await logActivity('Personal Notice Sent', 'Admin', `To ${targetEmails.length} user(s): ${title}`);
    notifyTelegram('admin', 'Personal Notice Sent', [
      ['Title', title],
      ['Recipients', targetEmails.length],
    ]);
    const overview = await fetchAdminOverview();
    res.status(201).json({ overview });
  } catch (err) {
    console.error('POST /api/admin/notices error:', err);
    res.status(500).json({ error: 'Unable to send personal notice.' });
  }
});

/* -------------------------------------------------------------------------- */
/* ADMIN TELEGRAM ALERTS CONFIGURATION (NO SECRETS IN DB OR UI)               */
/* -------------------------------------------------------------------------- */
app.get('/api/admin/telegram', requireAdmin, async (_req, res) => {
  try {
    const status = await getTelegramStatusSnapshot();
    res.json(status);
  } catch (err) {
    console.error('GET /api/admin/telegram error:', err);
    res.status(500).json({ error: 'Unable to load Telegram alert settings.' });
  }
});

app.patch('/api/admin/telegram', requireAdmin, async (req, res) => {
  try {
    const patch = req.body ?? {};
    const update: Partial<typeof telegramSettings.$inferInsert> = { updatedAt: new Date() };
    if (typeof patch.enabled === 'boolean') update.enabled = patch.enabled;
    if (typeof patch.notifyAuth === 'boolean') update.notifyAuth = patch.notifyAuth;
    if (typeof patch.notifyFinance === 'boolean') update.notifyFinance = patch.notifyFinance;
    if (typeof patch.notifyTasks === 'boolean') update.notifyTasks = patch.notifyTasks;
    if (typeof patch.notifyAccount === 'boolean') update.notifyAccount = patch.notifyAccount;
    if (typeof patch.notifyAdmin === 'boolean') update.notifyAdmin = patch.notifyAdmin;

    const existing = await db
      .select({ id: telegramSettings.id })
      .from(telegramSettings)
      .where(eq(telegramSettings.id, 'primary'))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(telegramSettings).values({
        id: 'primary',
        enabled: update.enabled ?? true,
        notifyAuth: update.notifyAuth ?? true,
        notifyFinance: update.notifyFinance ?? true,
        notifyTasks: update.notifyTasks ?? true,
        notifyAccount: update.notifyAccount ?? true,
        notifyAdmin: update.notifyAdmin ?? true,
        updatedAt: new Date(),
      });
    } else {
      await db.update(telegramSettings).set(update).where(eq(telegramSettings.id, 'primary'));
    }

    const status = await getTelegramStatusSnapshot();
    res.json(status);
  } catch (err) {
    console.error('PATCH /api/admin/telegram error:', err);
    res.status(500).json({ error: 'Unable to update Telegram alert preferences.' });
  }
});

app.post('/api/admin/telegram/test', requireAdmin, async (_req, res) => {
  try {
    const result = await sendTelegramTestAlert();
    const status = await getTelegramStatusSnapshot();
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Failed to send test alert.', status });
      return;
    }
    res.json({ ok: true, status });
  } catch (err) {
    console.error('POST /api/admin/telegram/test error:', err);
    res.status(500).json({ error: 'Unable to send Telegram test alert.' });
  }
});

/* -------------------------------------------------------------------------- */
/* ADMIN IP BLOCK MANAGEMENT                                                  */
/* -------------------------------------------------------------------------- */
app.get('/api/admin/blocked-ips', requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(adminIpBlocks)
      .orderBy(desc(adminIpBlocks.blocked), desc(adminIpBlocks.lastAttemptAt));
    res.json({
      maxAttempts: ADMIN_MAX_FAILED_ATTEMPTS,
      items: rows.map((row) => ({
        ip: row.ip,
        failedAttempts: row.failedAttempts,
        blocked: row.blocked || row.failedAttempts >= ADMIN_MAX_FAILED_ATTEMPTS,
        blockedAt: row.blockedAt ? row.blockedAt.toISOString() : null,
        lastAttemptAt: row.lastAttemptAt.toISOString(),
        deviceModel: row.deviceModel ?? null,
        browserOs: row.browserOs ?? null,
      })),
    });
  } catch (err) {
    console.error('GET /api/admin/blocked-ips error:', err);
    res.status(500).json({ error: 'Unable to load blocked IP records.' });
  }
});

app.post('/api/admin/blocked-ips/unblock', requireAdmin, async (req, res) => {
  try {
    const ip = String(req.body?.ip ?? '').trim().toLowerCase();
    if (!ip || (ip !== 'unknown' && !isValidIpString(ip))) {
      res.status(400).json({ error: 'Invalid IP address.' });
      return;
    }
    await resetAdminIpAttempts(ip);
    await logActivity('Admin IP Unblocked', 'Admin', `Unblocked IP ${ip} and reset failed attempts`);
    notifyTelegram('admin', 'Admin IP Unblocked', [
      ['Unblocked IP', ip],
      ['Actor', 'Admin Panel'],
      ...getRequestContextFields(req),
    ]);
    res.json({ ok: true, ip });
  } catch (err) {
    console.error('POST /api/admin/blocked-ips/unblock error:', err);
    res.status(500).json({ error: 'Unable to unblock IP address.' });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

/* -------------------------------------------------------------------------- */
/* STATIC / VITE MIDDLEWARE MOUNT                                             */
/* -------------------------------------------------------------------------- */
async function startServer() {
  const port = Number(process.env['PORT'] ?? 3000);
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`DropifyCommerce server listening on http://0.0.0.0:${port}`);
    startTelegramCallbackPoller(
      async (txId, decision, actorLabel) => {
        try {
          const info = await executeTransactionReview(txId, decision, actorLabel);
          const verb = decision === 'approved' ? '✅ APPROVED' : '❌ REJECTED';
          return {
            ok: true,
            alertText: `${verb}: ${info.kind.toUpperCase()} ${info.amount.toFixed(2)} USDT for ${info.username}`,
            summaryText: `${verb} by ${actorLabel} · Balance ${info.balBefore.toFixed(2)} → ${info.balAfter.toFixed(2)} USDT`,
          };
        } catch (err) {
          if (err instanceof Error && err.message === 'NOT_PENDING') {
            return {
              ok: false,
              alreadyProcessed: true,
              alertText: 'This request was already reviewed.',
              summaryText: 'ℹ️ Already reviewed earlier (no changes made).',
            };
          }
          console.error('[Telegram Review Error]:', err);
          return {
            ok: false,
            alertText: 'Failed to process review. Check Admin Panel.',
            summaryText: '⚠️ Review failed — please check Admin Panel.',
          };
        }
      },
      async (ip, actorLabel) => {
        try {
          await resetAdminIpAttempts(ip);
          await logActivity('Admin IP Unblocked', actorLabel, `Unblocked IP ${ip} via Telegram`);
          return {
            ok: true,
            alertText: `Unblocked IP ${ip}`,
            summaryText: `🔓 IP ${ip} unblocked by ${actorLabel}`,
          };
        } catch (err) {
          console.error('[Telegram Unblock IP Error]:', err);
          return {
            ok: false,
            alertText: 'Failed to unblock IP.',
            summaryText: '⚠️ Unable to unblock IP — check Admin Panel.',
          };
        }
      }
    );
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
