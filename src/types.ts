export type AppTab =
  | 'home'
  | 'service'
  | 'menu'
  | 'record'
  | 'account'
  | 'deposit'
  | 'withdraw'
  | 'how_it_works'
  | 'basic_store';

export type ProtocolType = 'TRC-20' | 'BEP-20';

export type TransactionStatus = 'pending' | 'approved' | 'rejected';

export type TransactionKind = 'deposit' | 'withdraw' | 'reward';

export type TierLevel = 'All' | 'VIP 1' | 'VIP 2' | 'VIP 3';

export type AdminTab =
  | 'activity'
  | 'approvals'
  | 'reports'
  | 'graph'
  | 'user_activities'
  | 'invites'
  | 'users'
  | 'vips'
  | 'products'
  | 'basic_store'
  | 'notices'
  | 'content'
  | 'telegram'
  | 'security';

export type LanguageCode =
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'hi'
  | 'bn'
  | 'ur'
  | 'tr'
  | 'vi'
  | 'th'
  | 'id'
  | 'ms'
  | 'pl'
  | 'nl'
  | 'sv'
  | 'el'
  | 'uk'
  | 'tl';

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin_preview';
  inviteCodeUsed: string;
  ownInviteCode: string;
  balance: number;
  lockedOrderBalance?: number;
  pendingBalance?: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommission: number;
  vipTier: string;
  banned: boolean;
  createdAt: string;
  avatarDataUrl?: string;
  withdrawalPasswordSet?: boolean;
  withdrawalPasswordHash?: string;
  withdrawalWallet?: {
    network: ProtocolType;
    address: string;
    trc20Address?: string;
    bep20Address?: string;
    qrDataUrl?: string;
    locked?: boolean;
    changeRequested?: boolean;
  };
}

export interface Transaction {
  id: string;
  userId: string;
  username: string;
  kind: TransactionKind;
  amount: number;
  protocol: ProtocolType;
  referenceId: string;
  targetAddress?: string;
  status: TransactionStatus;
  createdAt: string;
  reviewedAt?: string;
  note?: string;
  principalAmount?: number;
  commissionAmount?: number;
  balanceDeducted?: boolean;
  balanceBefore?: number;
  balanceAfter?: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  tier: 'VIP 1' | 'VIP 2' | 'VIP 3';
  catalogName: string;
  title: string;
  orderValue: number;
  commissionRate: number;
  commissionAmount: number;
  status: 'pending' | 'requested' | 'approved' | 'rejected' | 'completed' | 'incomplete';
  createdAt: string;
}

export type DemoUser = User;
export type DemoTransaction = Transaction;
export type DemoOrderRecord = OrderRecord;

export interface InviteCodeEntry {
  code: string;
  createdAt: string;
  createdBy: string;
  maxUses: number;
  uses: number;
  active: boolean;
  usedBy?: string;
  usedAt?: string;
}

export interface PersonalNotice {
  id: string;
  title: string;
  message: string;
  targetEmail: string; // 'all' or specific email
  createdAt: string;
  read: boolean;
}

export interface ActivityEvent {
  id: string;
  action: string;
  actor: string;
  detail: string;
  timestamp: string;
}

export interface AnnouncementEntry {
  id: string;
  title: string;
  message: string;
  author: string;
  createdAt: string;
}

export interface UserActivityLog {
  id: string;
  eventType: 'signup' | 'login' | 'logout';
  username: string;
  email: string;
  inviteCode: string;
  sessionLabel: string;
  timestamp: string;
}

export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  description?: string;
  basePrice: number;
  commissionRate?: number | null;
  expectedReturn?: number | null;
  defaultQty?: number;
  image: string;
}

export interface SiteSettings {
  brandName: string;
  announcement: string;
  logoDataUrl: string | null;
  trc20Address: string;
  bep20Address: string;
  trc20QrDataUrl?: string | null;
  bep20QrDataUrl?: string | null;
  supportLabel: string;
  supportUrl?: string;
  supportEmail?: string;
  serviceHours?: string;
  paymentInstructions?: string;
  referralNote?: string;
}

export interface TierSpec {
  id: 'VIP 1' | 'VIP 2' | 'VIP 3';
  name: string;
  subtitle: string;
  rangeLabel: string;
  minBalance: number;
  ratePercent: number;
  maxOrders?: number;
  enabled?: boolean;
  accentBg: string;
  accentText: string;
  iconDataUrl?: string | null;
  code: string;
  sampleTasks: Array<{
    id: string;
    title: string;
    sku: string;
    value: number;
  }>;
}

export type BasicStoreCategory =
  | 'All'
  | 'Home Needs'
  | 'Kitchen'
  | 'Tech & Audio'
  | 'Lighting'
  | 'Workspace'
  | 'Digital Utilities';

export interface BasicStoreProduct {
  id: string;
  sku: string;
  name: string;
  category: Exclude<BasicStoreCategory, 'All'>;
  price: number;
  commissionRate?: number | null;
  expectedReturn?: number | null;
  image: string;
  description: string;
}

export interface BasicStoreSettings {
  enabled: boolean;
  storeName: string;
  badgeLabel: string;
  subtitle: string;
  iconDataUrl?: string | null;
  promoTitle: string;
  giftThreshold: number;
  trc20Address: string;
  trc20QrDataUrl?: string | null;
  paymentProcedure: string;
}
