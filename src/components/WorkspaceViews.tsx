import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Gift,
  Handshake,
  Headphones,
  Landmark,
  Layers,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Moon,
  Plus,
  QrCode,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Sun,
  Upload,
  User as UserIcon,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import {
  AnnouncementEntry,
  AppTab,
  BasicStoreSettings,
  DemoOrderRecord,
  DemoTransaction,
  DemoUser,
  LanguageCode,
  PersonalNotice,
  ProtocolType,
  SiteSettings,
  TierLevel,
  TierSpec,
} from '../types';
import { getActiveTierId, TIER_SPECS } from '../data/seed';
import { TranslationStrings } from '../data/translations';
import { DemoQrPlaceholder } from './IconsAndVisuals';
import { UserQrCode } from './UserQrCode';

function formatAmount(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function StatusLabel({
  status,
  t,
}: {
  status: DemoTransaction['status'];
  t: TranslationStrings;
}) {
  if (status === 'approved') {
    return <span className="text-sm font-semibold text-[#047857]">{t.approved}</span>;
  }
  if (status === 'rejected') {
    return <span className="text-sm font-semibold text-[#be123c]">{t.rejected}</span>;
  }
  return <span className="text-sm font-semibold text-[#b45309]">{t.pending}</span>;
}

function InsufficientFundsModal({
  tier,
  currentBalance,
  onClose,
  onGoDeposit,
}: {
  tier: TierSpec;
  currentBalance: number;
  onClose: () => void;
  onGoDeposit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#b45309]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-extrabold text-[#08333a]">
            Insufficient Wallet Balance
          </h3>
          <p className="text-sm font-medium text-[#4e6f74] leading-relaxed">
            You don&apos;t have sufficient funds to start this task.This task requires minimum{' '}
            {tier.minBalance} USDT ({tier.name} — {tier.id}) Kindly Deposit and Start Your Earning
            Here !
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-3.5 text-left">
          <div>
            <p className="text-[10px] text-[#6c8a8f]">Required ({tier.id})</p>
            <p className="text-xs sm:text-sm font-extrabold font-mono text-[#08333a] mt-0.5 tabular-nums">
              {formatAmount(tier.minBalance)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[#6c8a8f]">Your balance</p>
            <p className="text-xs sm:text-sm font-extrabold font-mono text-[#b45309] mt-0.5 tabular-nums">
              {formatAmount(currentBalance)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[#6c8a8f]">Needed</p>
            <p className="text-xs sm:text-sm font-extrabold font-mono text-[#be123c] mt-0.5 tabular-nums">
              +{formatAmount(Math.max(0, tier.minBalance - currentBalance))}
            </p>
          </div>
        </div>
        <p className="text-xs font-semibold text-[#92400e] bg-[#fff9eb] border border-[#f5dfa6] rounded-xl px-3 py-2">
          {tier.name} ({tier.id}) remains locked until your account balance reaches{' '}
          {formatAmount(tier.minBalance)} USDT. Please deposit to unlock.
        </p>
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer hover:bg-[#f4f9f9]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoDeposit();
            }}
            className="h-11 rounded-xl btn-teal-primary text-sm font-semibold text-white cursor-pointer"
          >
            Deposit Now
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* HOME VIEW                                                                  */
/* -------------------------------------------------------------------------- */
const EXAMPLE_ACTIVITY_ITEMS: Array<{ handle: string; amount: number }> = [
  { handle: 'Ad****GT', amount: 231.32 },
  { handle: 'TR******YT', amount: 345.67 },
  { handle: 'K********9', amount: 112.0 },
  { handle: 'Na*****38', amount: 89.45 },
  { handle: 'Mo******21', amount: 276.18 },
  { handle: 'Ra*****04', amount: 164.8 },
  { handle: 'El****KP', amount: 428.5 },
  { handle: 'Sa******17', amount: 195.25 },
  { handle: 'Li****WN', amount: 318.9 },
  { handle: 'Jo*****63', amount: 142.6 },
  { handle: 'Da****RM', amount: 264.15 },
  { handle: 'Ch*****52', amount: 389.4 },
];

function maskUsername(name: string): string {
  const clean = name.trim();
  if (clean.length <= 2) return `${clean[0] ?? 'u'}***`;
  return `${clean.slice(0, 2)}****${clean.slice(-2)}`;
}

export function HomeView({
  user,
  t,
  tiers,
  settings,
  basicStoreSettings,
  basicStoreCount,
  announcements,
  personalNotices,
  approvedWithdrawals,
  unreadCount,
  hasPendingRewardRequest,
  onOpenNotices,
  onOpenAnnouncements,
  onNavigate,
  onOpenAccountDrawer,
  onSelectTierForMenu,
  onRequestPaymentApproval,
}: {
  user: DemoUser;
  t: TranslationStrings;
  tiers: TierSpec[];
  settings: SiteSettings;
  basicStoreSettings: BasicStoreSettings;
  basicStoreCount: number;
  announcements: AnnouncementEntry[];
  personalNotices: PersonalNotice[];
  approvedWithdrawals: DemoTransaction[];
  unreadCount: number;
  hasPendingRewardRequest: boolean;
  onOpenNotices: () => void;
  onOpenAnnouncements: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenAccountDrawer: (drawer: 'teams' | 'invite') => void;
  onSelectTierForMenu: (tier: TierLevel) => void;
  onRequestPaymentApproval: () => void;
}) {
  const [tickerIdx, setTickerIdx] = useState(0);
  const [exampleIdx, setExampleIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setExampleIdx((prev) => (prev + 1) % EXAMPLE_ACTIVITY_ITEMS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (approvedWithdrawals.length <= 1) {
      setTickerIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % approvedWithdrawals.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [approvedWithdrawals.length]);

  const currentExample = EXAMPLE_ACTIVITY_ITEMS[exampleIdx % EXAMPLE_ACTIVITY_ITEMS.length];
  const currentApprovedWd =
    approvedWithdrawals.length > 0
      ? approvedWithdrawals[tickerIdx % approvedWithdrawals.length]
      : null;
  const lockedBalance = user.lockedOrderBalance ?? 0;
  const pendingBalance = user.pendingBalance ?? 0;
  const pendingTotalReturn = Number((lockedBalance + pendingBalance).toFixed(2));
  const accountEquity = Number((user.balance + lockedBalance).toFixed(2));
  const unreadPersonal = personalNotices.filter((n) => !n.read).length;
  const [tierFilter, setTierFilter] = useState<TierLevel>('All');
  const [blockedTier, setBlockedTier] = useState<TierSpec | null>(null);
  const [redirectTier, setRedirectTier] = useState<TierSpec | null>(null);
  const [activeGuide, setActiveGuide] = useState<
    null | 'profile' | 'rules' | 'cooperation' | 'instructions'
  >(null);

  const enabledTiers = tiers.filter((item) => item.enabled !== false);
  const eligibleTierId = getActiveTierId(accountEquity, enabledTiers);
  const eligibleTierSpec = eligibleTierId
    ? enabledTiers.find((item) => item.id === eligibleTierId) ?? null
    : null;

  const visibleTiers =
    tierFilter === 'All' ? enabledTiers : enabledTiers.filter((item) => item.id === tierFilter);

  const introCards = [
    {
      id: 'profile' as const,
      title: 'Platform Profile',
      excerpt: 'Overview of the DropifyCommerce digital order matching workspace.',
      icon: <Building2 className="h-5 w-5" />,
      body: 'DropifyCommerce is structured as a streamlined digital commerce workspace connecting catalog task previews, tier overviews, and local record tracking in one clean interface.',
    },
    {
      id: 'rules' as const,
      title: 'Platform Rules',
      excerpt: 'Deposit, review, and withdrawal workflow guidelines.',
      icon: <FileText className="h-5 w-5" />,
      body: 'New orders start as Pending Task Rewards until reviewed via Request Payment Approval. Deposit and withdrawal entries remain visible in Record with Pending, Approved, or Rejected states.',
    },
    {
      id: 'cooperation' as const,
      title: 'Win-Win Cooperation',
      excerpt: 'How partner tiers and catalog workflows are organized.',
      icon: <Handshake className="h-5 w-5" />,
      body: 'Three workspace tiers organize fulfillment tasks across Starter Market, Wholesale Hub, and Global Exchange catalogs with clear commission rate indicators.',
    },
    {
      id: 'instructions' as const,
      title: 'Instructions For Use',
      excerpt: 'Quick guide to navigation, records, and wallet setup.',
      icon: <BookOpen className="h-5 w-5" />,
      body: 'Use Menu to complete orders, Home to submit Payment Approval requests, Deposit and Withdraw for TRC-20/BEP-20 transactions, and Account to manage your wallet, password, and invite code.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#5c7c81] uppercase">
            {t.yourOverview}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#08333a] mt-1 truncate">
            {t.goodMorning}, {user.username}
          </h1>
          <p className="text-sm sm:text-base text-[#5c7c81] mt-1.5">{t.workspaceGlance}</p>
        </div>
        <button
          type="button"
          onClick={onOpenNotices}
          aria-label="Open notifications"
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#dbe8e8] bg-white text-[#08333a] card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d97706] px-1 text-[10px] font-bold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Announcement Banner (click to open full Announcements tab) */}
      <button
        type="button"
        onClick={onOpenAnnouncements}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#cde7e3] bg-[#edf8f6] px-4 py-3 text-left text-sm font-medium text-[#0b5e63] hover:border-[#0f766e] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="flex h-2 w-2 rounded-full bg-[#0d9488] shrink-0" aria-hidden="true" />
          <span className="truncate">{announcements[0]?.message || settings.announcement}</span>
        </span>
        <span className="text-[11px] font-bold text-[#0f766e] shrink-0">View all</span>
      </button>

      {/* Dominant Teal Gradient Balance Card */}
      <section className="relative overflow-hidden rounded-3xl hero-teal-card p-6 sm:p-8 text-white card-shadow">
        {/* Subtle translucent wallet watermark matching screenshot */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 180"
          className="pointer-events-none absolute -right-4 -bottom-5 h-44 w-auto opacity-15"
        >
          <g transform="rotate(-14 110 90)" fill="none" stroke="white" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <rect x="28" y="34" width="154" height="110" rx="22" />
            <path d="M126 70h56v38h-56a19 19 0 0 1 0-38Z" />
            <circle cx="144" cy="89" r="5" fill="white" stroke="none" />
          </g>
        </svg>

        <div className="relative z-10 flex flex-col gap-5">
          <div>
            <p className="text-sm font-medium text-white/85">{t.availableBalance}</p>
            <div className="flex items-baseline gap-2.5 mt-2">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
                {formatAmount(user.balance)}
              </span>
              <span className="text-base sm:text-lg font-bold tracking-wide text-white/90">
                USDT
              </span>
            </div>
            {lockedBalance > 0 && (
              <p className="text-xs sm:text-sm text-white/75 mt-2 tabular-nums">
                {formatAmount(lockedBalance)} USDT held in active orders
              </p>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <span>My Account</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Example Activity — Illustrative updates banner directly beneath balance card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#dbe8e8] bg-white px-4 sm:px-5 py-3.5 card-shadow overflow-hidden">
        <div className="flex items-center gap-3 shrink-0">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf8f6]"
            aria-hidden="true"
          >
            <span className="h-3 w-3 rounded-full bg-[#0d9488] animate-pulse" />
          </span>
          <div className="leading-tight">
            <p className="text-xs sm:text-sm font-extrabold text-[#0b7a6f]">
              Example activity
            </p>
            <p className="text-[11px] font-medium text-[#6c8a8f]">
              Illustrative updates
            </p>
          </div>
        </div>

        <div
          key={exampleIdx}
          className="activity-pop flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 text-xs sm:text-sm min-w-0"
        >
          <span className="font-mono font-bold text-[#0b5159] truncate">
            {currentExample.handle}
          </span>
          <span className="text-[#6c8a8f] whitespace-nowrap">Just withdrew</span>
          <span className="font-extrabold text-[#08333a] tabular-nums whitespace-nowrap">
            {formatAmount(currentExample.amount)} USDT
          </span>
        </div>
      </div>

      {/* Pending Task Balance & Request Payment Approval */}
      {pendingTotalReturn > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#f5dfa6] bg-[#fff9eb] px-5 py-4 card-shadow">
          <div>
            <p className="text-xs font-semibold text-[#92400e]">Pending Order Returns</p>
            <p className="text-lg font-extrabold text-[#08333a] tabular-nums mt-0.5">
              {formatAmount(pendingTotalReturn)}{' '}
              <span className="text-xs font-semibold text-[#5c7c81]">USDT</span>
            </p>
            <p className="text-[11px] text-[#92400e]/90 mt-0.5 tabular-nums">
              {formatAmount(lockedBalance)} USDT held principal + {formatAmount(pendingBalance)} USDT
              commission
            </p>
          </div>
          <button
            type="button"
            disabled={hasPendingRewardRequest}
            onClick={onRequestPaymentApproval}
            className={`h-10 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              hasPendingRewardRequest
                ? 'bg-[#fef3c7] text-[#92400e] cursor-not-allowed'
                : 'btn-teal-primary text-white cursor-pointer'
            }`}
          >
            {hasPendingRewardRequest ? 'Awaiting Admin Review' : 'Request Payment Approval'}
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 rounded-2xl border border-[#dbe8e8] bg-white p-4 sm:p-5 card-shadow">
        <div>
          <p className="text-xs text-[#6c8a8f]">{t.deposits}</p>
          <p className="text-sm sm:text-base font-bold text-[#08333a] mt-1 tabular-nums">
            {formatAmount(user.totalDeposits)} <span className="text-xs font-medium text-[#5c7c81]">USDT</span>
          </p>
        </div>
        <div className="border-x border-[#ebf2f2] px-3 sm:px-5">
          <p className="text-xs text-[#6c8a8f]">{t.orderCommission}</p>
          <p className="text-sm sm:text-base font-bold text-[#0b7a6f] mt-1 tabular-nums">
            +{formatAmount(user.totalCommission)} <span className="text-xs font-medium text-[#5c7c81]">USDT</span>
          </p>
        </div>
        <div className="pl-1 sm:pl-3">
          <p className="text-xs text-[#6c8a8f]">{t.withdrawals}</p>
          <p className="text-sm sm:text-base font-bold text-[#08333a] mt-1 tabular-nums">
            -{formatAmount(user.totalWithdrawals)} <span className="text-xs font-medium text-[#5c7c81]">USDT</span>
          </p>
        </div>
      </div>

      {/* GET STARTED — 2x2 Quick actions Grid */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#0b7a6f] uppercase">
            Get Started
          </p>
          <h2 className="text-xl font-extrabold text-[#08333a] mt-0.5">Quick actions</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('deposit')}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[#e3eeee] bg-white px-4 py-3.5 card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7f8f1] text-[#0b7a6f]">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-[#08333a] truncate">{t.deposit}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#8fa8ac] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('withdraw')}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[#e3eeee] bg-white px-4 py-3.5 card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3e6] text-[#c26d1f]">
                <ArrowUpRight className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-[#08333a] truncate">{t.withdraw}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#8fa8ac] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onOpenAccountDrawer('teams')}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[#e3eeee] bg-white px-4 py-3.5 card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef0ff] text-[#4f46e5]">
                <Users className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-[#08333a] truncate">{t.teams}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#8fa8ac] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onOpenAccountDrawer('invite')}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[#e3eeee] bg-white px-4 py-3.5 card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f6eaf9] text-[#a21caf]">
                <UserPlus className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-[#08333a] truncate">Invitation</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#8fa8ac] shrink-0" />
          </button>
        </div>
      </section>

      {/* Real Approved Withdrawals Activity Card (from recorded app state only) */}
      <div className="rounded-2xl border border-[#dbe8e8] bg-white px-4 py-3.5 card-shadow flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#edf8f6] text-[#0b5159]">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c8a8f]">
              Recent Approved Withdrawals
            </p>
            {currentApprovedWd ? (
              <p className="text-xs sm:text-sm font-bold text-[#08333a] truncate mt-0.5">
                {maskUsername(currentApprovedWd.username)}{' '}
                <span className="font-medium text-[#0b7a6f]">approved</span>
              </p>
            ) : (
              <p className="text-xs text-[#6c8a8f] truncate mt-0.5">
                No approved withdrawals recorded yet.
              </p>
            )}
          </div>
        </div>
        {currentApprovedWd && (
          <div className="text-right shrink-0">
            <p className="text-sm font-extrabold text-[#0b5159] tabular-nums">
              {formatAmount(currentApprovedWd.amount)} USDT
            </p>
            <p className="text-[10px] font-mono text-[#6c8a8f]">
              {new Date(currentApprovedWd.reviewedAt ?? currentApprovedWd.createdAt).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>

      {/* Tier Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', 'VIP 1', 'VIP 2', 'VIP 3'] as TierLevel[]).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setTierFilter(tier)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tierFilter === tier
                ? 'bg-[#0b5159] text-white shadow-sm'
                : 'bg-white border border-[#dbe8e8] text-[#4e6f74] hover:border-[#0f766e] hover:text-[#08333a]'
            }`}
          >
            {tier === 'All' ? t.all : tier}
          </button>
        ))}
      </div>

      {/* Tier Cards (Generic Commerce Workspace Partners) */}
      <div className="space-y-3">
        {visibleTiers.map((tier) => {
          const isActiveTier = tier.id === eligibleTierId;
          const isBelowActive = Boolean(
            eligibleTierId && !isActiveTier && accountEquity >= tier.minBalance
          );
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => {
                if (!isActiveTier) {
                  if (accountEquity < tier.minBalance) {
                    setBlockedTier(tier);
                  } else {
                    setRedirectTier(tier);
                  }
                  return;
                }
                onSelectTierForMenu(tier.id);
              }}
              className={`w-full flex items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 text-left card-shadow transition-colors cursor-pointer ${
                isActiveTier
                  ? 'border-[#0f766e]/60 bg-white hover:border-[#0f766e]'
                  : 'border-[#dbe8e8] bg-[#f8fbfb] opacity-90 hover:border-[#0f766e]'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl overflow-hidden font-bold text-sm ${tier.accentBg} ${tier.accentText}`}
                >
                  {tier.iconDataUrl ? (
                    <img
                      src={tier.iconDataUrl}
                      alt={tier.name}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : tier.id === 'VIP 1' ? (
                    <ShoppingCart className="h-5 w-5" />
                  ) : tier.id === 'VIP 2' ? (
                    <Store className="h-5 w-5" />
                  ) : (
                    <Landmark className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[#08333a] truncate">{tier.name}</span>
                    <span className="text-xs text-[#6c8a8f]">· {tier.id}</span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        isActiveTier
                          ? 'bg-[#d1fae5] text-[#065f46]'
                          : isBelowActive
                            ? 'bg-[#e0f2fe] text-[#075985]'
                            : 'bg-[#eef2f6] text-[#64748b]'
                      }`}
                    >
                      {isActiveTier ? 'ACTIVE' : isBelowActive ? 'HIGHER TIER' : 'LOCKED'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#6c8a8f] mt-0.5 tabular-nums">
                    {t.sampleRange}: {tier.rangeLabel}
                  </p>
                  <p className="text-xs font-semibold text-[#0b5159] mt-1">
                    {t.simulatedRate}: {tier.ratePercent}%
                  </p>
                </div>
              </div>
              {isActiveTier ? (
                <ChevronRight className="h-5 w-5 text-[#0f766e] shrink-0" />
              ) : (
                <Lock className="h-4.5 w-4.5 text-[#8fa8ac] shrink-0" />
              )}
            </button>
          );
        })}

        {/* BASIC — Open-Access Essentials Store (0 USDT Required) */}
        {basicStoreSettings.enabled !== false && (
          <button
            type="button"
            onClick={() => onNavigate('basic_store')}
            className="w-full flex items-center justify-between gap-4 rounded-2xl border border-[#0f766e]/40 bg-[#f2fbf9] p-4 sm:p-5 text-left card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-[#e7f8f1] text-[#0b7a6f]">
                {basicStoreSettings.iconDataUrl ? (
                  <img
                    src={basicStoreSettings.iconDataUrl}
                    alt={basicStoreSettings.storeName}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Gift className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-[#08333a] truncate">
                    {basicStoreSettings.storeName}
                  </span>
                  <span className="text-xs text-[#6c8a8f]">
                    · {basicStoreSettings.badgeLabel || 'BASIC'}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#d1fae5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#065f46]">
                    OPEN TO ALL
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#6c8a8f] mt-0.5">
                  {basicStoreSettings.subtitle} · {basicStoreCount} products
                </p>
                <p className="text-xs font-semibold text-[#0b5159] mt-1">
                  Order {Math.max(1, basicStoreSettings.giftThreshold)}+ items at once for 1 Free Bonus Gift
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#0f766e] shrink-0" />
          </button>
        )}
      </div>

      {/* How Earning Works On DropifyCommerce Banner */}
      <button
        type="button"
        onClick={() => onNavigate('how_it_works')}
        className="w-full relative overflow-hidden rounded-3xl hero-teal-card p-6 text-left text-white card-shadow hover:opacity-95 transition-opacity cursor-pointer"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 180"
          className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-15"
        >
          <circle cx="290" cy="30" r="90" fill="none" stroke="white" strokeWidth="20" />
          <circle cx="310" cy="150" r="110" fill="none" stroke="#5de6d3" strokeWidth="16" />
        </svg>
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-2 max-w-lg">
            <span className="inline-flex items-center rounded-full bg-white/15 border border-white/25 px-3 py-0.5 text-[11px] font-bold text-white">
              How It Works
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
              How Earning Works On DropifyCommerce
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Understand order cycles, displayed commission, account eligibility and responsible
              platform use.
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 border border-white/25">
            <ChevronRight className="h-5 w-5 text-white" />
          </span>
        </div>
      </button>

      {/* Platform Introduction 2x2 Grid */}
      <section className="space-y-3 pt-2">
        <h2 className="text-lg font-extrabold text-[#08333a]">Platform Introduction</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {introCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveGuide(card.id)}
              className="rounded-2xl border border-[#dbe8e8] bg-white p-5 text-left card-shadow hover:border-[#0f766e] transition-colors cursor-pointer space-y-2.5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf8f6] text-[#0b5159]">
                {card.icon}
              </div>
              <h3 className="text-sm font-bold text-[#08333a]">{card.title}</h3>
              <p className="text-xs text-[#6c8a8f] leading-relaxed">{card.excerpt}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Announcements & Personal Notices Section */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#08333a] flex items-center gap-2">
            <Megaphone className="h-4.5 w-4.5 text-[#0f766e]" />
            <span>Announcements</span>
            {unreadPersonal > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d97706] px-1.5 text-[10px] font-bold text-white tabular-nums animate-pulse">
                {unreadPersonal}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onOpenAnnouncements}
            className="text-xs font-bold text-[#0b5159] hover:underline cursor-pointer"
          >
            Open Message Center
          </button>
        </div>

        {/* Highlighted Personal Notices targeting this user */}
        {personalNotices.slice(0, 2).map((notice) => (
          <div
            key={notice.id}
            className={`rounded-2xl border p-4 card-shadow space-y-1.5 ${
              notice.read
                ? 'border-[#cde7e3] bg-[#f4fbfa]'
                : 'border-[#0f766e] bg-[#e6f6f4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center rounded-full bg-[#0b5159] px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                  Personal Notice
                </span>
                <p className="text-sm font-bold text-[#08333a] truncate">{notice.title}</p>
              </div>
              {!notice.read && (
                <span className="h-2.5 w-2.5 rounded-full bg-[#d97706] shrink-0" aria-label="Unread" />
              )}
            </div>
            <p className="text-xs text-[#315459] leading-relaxed">{notice.message}</p>
            <p className="text-[10px] font-mono text-[#6c8a8f]">
              {new Date(notice.createdAt).toLocaleString()}
            </p>
          </div>
        ))}

        {announcements.length === 0 && personalNotices.length === 0 ? (
          <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 text-center text-xs text-[#6c8a8f]">
            No announcements published yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {announcements.slice(0, 3).map((ann) => (
              <div
                key={ann.id}
                className="rounded-2xl border border-[#dbe8e8] bg-white p-4 card-shadow space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#08333a]">{ann.title}</p>
                  <span className="text-[10px] font-mono text-[#6c8a8f] shrink-0">
                    {new Date(ann.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[#4e6f74] leading-relaxed">{ann.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {blockedTier && (
        <InsufficientFundsModal
          tier={blockedTier}
          currentBalance={accountEquity}
          onClose={() => setBlockedTier(null)}
          onGoDeposit={() => onNavigate('deposit')}
        />
      )}

      {redirectTier && eligibleTierSpec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e0f2fe] text-[#075985]">
              <Layers className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-[#08333a]">Active Tier Matched</h3>
              <p className="text-sm font-medium text-[#4e6f74] leading-relaxed">
                Your current balance of{' '}
                <span className="font-bold text-[#08333a] tabular-nums">
                  {formatAmount(user.balance)} USDT
                </span>{' '}
                qualifies exclusively for{' '}
                <span className="font-bold text-[#0b5159]">
                  {eligibleTierSpec.name} ({eligibleTierSpec.id})
                </span>
                . {redirectTier.name} ({redirectTier.id}) is locked while a higher tier is active.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRedirectTier(null)}
                className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer hover:bg-[#f4f9f9]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setRedirectTier(null);
                  onSelectTierForMenu(eligibleTierSpec.id);
                }}
                className="h-11 rounded-xl btn-teal-primary text-sm font-semibold text-white cursor-pointer"
              >
                Open {eligibleTierSpec.id}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeGuide && (() => {
        const current = introCards.find((c) => c.id === activeGuide);
        if (!current) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/40 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#08333a]">{current.title}</h3>
                <button
                  type="button"
                  onClick={() => setActiveGuide(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-[#4e6f74] leading-relaxed">{current.body}</p>
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                className="w-full h-11 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* DEPOSIT VIEW                                                               */
/* -------------------------------------------------------------------------- */
export function DepositView({
  t,
  settings,
  onBack,
  onSubmitDeposit,
  onNotify,
}: {
  t: TranslationStrings;
  settings: SiteSettings;
  onBack: () => void;
  onSubmitDeposit: (payload: { amount: number; protocol: ProtocolType; referenceId: string }) => void;
  onNotify: (msg: string) => void;
}) {
  const [protocol, setProtocol] = useState<ProtocolType>('TRC-20');
  const [amountInput, setAmountInput] = useState('200');
  const [trxId, setTrxId] = useState('');
  const [copied, setCopied] = useState(false);

  const numericAmount = Math.max(0, Number(amountInput) || 0);
  const address = protocol === 'TRC-20' ? settings.trc20Address : settings.bep20Address;
  const customQr = protocol === 'TRC-20' ? settings.trc20QrDataUrl : settings.bep20QrDataUrl;

  const handleCopy = () => {
    navigator.clipboard?.writeText(address).catch(() => undefined);
    setCopied(true);
    onNotify(`${protocol} deposit address copied.`);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (numericAmount < 1) {
      onNotify('Enter a deposit amount of at least 1.00 USDT.');
      return;
    }
    onSubmitDeposit({
      amount: numericAmount,
      protocol,
      referenceId: trxId.trim() || 'Not submitted',
    });
    setTrxId('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#0f766e] cursor-pointer"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#08333a]">{t.depositPreviewTitle}</h1>
      </div>

      {/* Header Amount Banner */}
      <div className="hero-teal-card rounded-3xl p-6 text-white card-shadow flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 border border-white/25">
            <ArrowDownLeft className="h-5 w-5" />
          </div>
          <div>
            <div className="text-3xl font-extrabold tabular-nums">
              {formatAmount(numericAmount)}{' '}
              <span className="text-base font-bold text-white/85">USDT</span>
            </div>
            <p className="text-xs text-white/75 mt-0.5">
              {protocol} · {protocol === 'TRC-20' ? 'TRON Network' : 'BNB Smart Chain'}
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#fef3c7] text-[#92400e] whitespace-nowrap">
          {t.pending}
        </span>
      </div>

      {/* Amount Presets & Protocol Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-4">
            <p className="text-sm font-bold text-[#08333a]">{t.selectedNetwork}</p>
            <div className="grid grid-cols-2 gap-3">
              {(['TRC-20', 'BEP-20'] as ProtocolType[]).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setProtocol(net)}
                  className={`rounded-xl border px-3 py-3 text-left transition-colors cursor-pointer ${
                    protocol === net
                      ? 'border-[#0f766e] bg-[#edf8f6] text-[#08333a]'
                      : 'border-[#dbe8e8] bg-white text-[#5c7c81] hover:border-[#0f766e]'
                  }`}
                >
                  <div className="text-sm font-bold">{net}</div>
                  <div className="text-xs text-[#6c8a8f] mt-0.5">
                    {net === 'TRC-20' ? 'TRON Network' : 'BNB Smart Chain'}
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold text-[#5c7c81] mb-2">
                {t.demoAmount}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="1"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#dbe8e8] px-3.5 text-sm font-mono font-semibold text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
              <div className="flex flex-wrap gap-2 mt-3">
                {[50, 100, 200, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(String(preset))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                      Number(amountInput) === preset
                        ? 'bg-[#0b5159] text-white'
                        : 'bg-[#f1f7f7] text-[#4e6f74] hover:bg-[#e1efee]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-[#08333a]">{t.demoDepositAddress}</span>
              <QrCode className="h-4.5 w-4.5 text-[#0f766e]" />
            </div>

            {customQr ? (
              <div className="inline-flex flex-col items-center gap-2 rounded-2xl border border-[#dbe8e8] bg-white p-4 card-shadow">
                <img
                  src={customQr}
                  alt={`${protocol} deposit QR code`}
                  className="h-52 w-52 rounded-lg object-contain bg-white"
                />
                <span className="text-[11px] font-medium text-[#5c7c81]">
                  {protocol} Deposit QR Code
                </span>
              </div>
            ) : (
              <DemoQrPlaceholder label={protocol} />
            )}

            <div className="w-full mt-5 flex items-center gap-2 rounded-xl border border-[#dbe8e8] bg-[#f7fbfb] px-3 py-2.5">
              <span className="flex-1 break-all font-mono text-xs text-[#08333a]">{address}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6f6f4] text-[#0f766e] hover:bg-[#d3efeb] cursor-pointer"
                aria-label="Copy deposit address"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Submission & Instructions Column */}
        <div className="space-y-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#08333a]">{t.enterRefId}</span>
              <span className="text-xs text-[#6c8a8f]">{t.localReviewOnly}</span>
            </div>
            <input
              type="text"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder={t.refPlaceholder}
              className="w-full h-12 rounded-xl border border-[#dbe8e8] px-3.5 text-sm font-mono text-[#08333a] placeholder:font-sans placeholder:text-[#8fa8ac] focus:border-[#0f766e] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-xl btn-teal-primary text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{t.submitTransaction}</span>
            </button>
          </form>

          <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-2.5">
            <h3 className="text-sm font-bold text-[#08333a]">{t.previewInstructions}</h3>
            {settings.paymentInstructions && (
              <p className="text-xs text-[#4e6f74] bg-[#f4fbfa] border border-[#cde7e3] rounded-xl p-3 leading-relaxed">
                {settings.paymentInstructions}
              </p>
            )}
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#5c7c81] list-decimal list-inside leading-relaxed">
              <li>Select your preferred network ({protocol}).</li>
              <li>Enter the USDT amount you want to deposit.</li>
              <li>Send USDT to the {protocol} address or scan the QR code above.</li>
              <li>Paste your transaction reference ID and submit for Admin review.</li>
              <li>Approved deposits are credited to your account balance automatically.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* WITHDRAW VIEW                                                              */
/* -------------------------------------------------------------------------- */
export function WithdrawView({
  t,
  user,
  onBack,
  onSaveWallet,
  onRequestWalletChange,
  onUpdateWithdrawalPassword,
  onSubmitWithdraw,
  onNotify,
}: {
  t: TranslationStrings;
  user: DemoUser;
  onBack: () => void;
  onSaveWallet: (wallet: {
    network: ProtocolType;
    address: string;
    trc20Address?: string;
    bep20Address?: string;
    qrDataUrl?: string;
    locked?: boolean;
  }) => void;
  onRequestWalletChange: () => void;
  onUpdateWithdrawalPassword: (payload: {
    currentPin: string;
    newPin: string;
  }) => Promise<string | null>;
  onSubmitWithdraw: (payload: {
    amount: number;
    protocol: ProtocolType;
    targetAddress: string;
    pin: string;
  }) => Promise<boolean>;
  onNotify: (msg: string) => void;
}) {
  const isLocked = Boolean(user.withdrawalWallet?.locked);
  const [network, setNetwork] = useState<ProtocolType>(user.withdrawalWallet?.network ?? 'TRC-20');
  const [amountInput, setAmountInput] = useState('');
  const [trcWallet, setTrcWallet] = useState(
    user.withdrawalWallet?.trc20Address ??
      (user.withdrawalWallet?.network === 'TRC-20' ? user.withdrawalWallet?.address ?? '' : '')
  );
  const [bepWallet, setBepWallet] = useState(
    user.withdrawalWallet?.bep20Address ??
      (user.withdrawalWallet?.network === 'BEP-20' ? user.withdrawalWallet?.address ?? '' : '')
  );
  const [walletQr, setWalletQr] = useState<string | undefined>(user.withdrawalWallet?.qrDataUrl);
  const [pin, setPin] = useState('');
  const [newPinDraft, setNewPinDraft] = useState('');
  const [confirmPinDraft, setConfirmPinDraft] = useState('');
  const [pinSetupError, setPinSetupError] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);
  const [showWalletEditor, setShowWalletEditor] = useState(!user.withdrawalWallet?.address);

  const activeSavedAddress =
    network === 'TRC-20'
      ? trcWallet.trim() || user.withdrawalWallet?.address || ''
      : bepWallet.trim() || user.withdrawalWallet?.address || '';

  const handleQrUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (isLocked) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWalletQr(reader.result);
        onNotify('Wallet QR image attached.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveWalletClick = () => {
    if (isLocked) {
      onNotify('Withdrawal credentials are locked. Request a support change to update.');
      return;
    }
    const primaryAddr = network === 'TRC-20' ? trcWallet.trim() : bepWallet.trim();
    if (!primaryAddr && !trcWallet.trim() && !bepWallet.trim()) {
      onNotify('Enter at least one TRC-20 or BEP-20 withdrawal wallet address.');
      return;
    }
    onSaveWallet({
      network,
      address: primaryAddr || trcWallet.trim() || bepWallet.trim(),
      trc20Address: trcWallet.trim() || undefined,
      bep20Address: bepWallet.trim() || undefined,
      qrDataUrl: walletQr,
      locked: true,
    });
    setShowWalletEditor(false);
    onNotify('Withdrawal wallet saved and locked.');
  };

  const handleCreateWithdrawalPassword = async () => {
    setPinSetupError(null);
    const trimmed = newPinDraft.trim();
    if (trimmed.length < 4 || trimmed.length > 32) {
      setPinSetupError('Withdrawal password must be 4–32 characters.');
      return;
    }
    if (trimmed !== confirmPinDraft.trim()) {
      setPinSetupError('Passwords do not match.');
      return;
    }
    setSavingPin(true);
    try {
      const errMsg = await onUpdateWithdrawalPassword({ currentPin: '', newPin: trimmed });
      if (errMsg) {
        setPinSetupError(errMsg);
      } else {
        setNewPinDraft('');
        setConfirmPinDraft('');
      }
    } finally {
      setSavingPin(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSavedAddress) {
      setShowWalletEditor(true);
      onNotify(`Please set and save your ${network} withdrawal address first.`);
      return;
    }
    if (!user.withdrawalPasswordSet) {
      onNotify('You must set a withdrawal password before submitting a withdrawal.');
      return;
    }
    const numeric = Number(amountInput) || 0;
    if (numeric <= 0) {
      onNotify('Enter a withdrawal amount greater than 0.');
      return;
    }
    if (numeric > user.balance) {
      onNotify('Amount exceeds your available balance.');
      return;
    }
    if (!pin.trim()) {
      onNotify('Enter your withdrawal password to continue.');
      return;
    }
    const ok = await onSubmitWithdraw({
      amount: numeric,
      protocol: network,
      targetAddress: activeSavedAddress,
      pin: pin.trim(),
    });
    if (ok) {
      setAmountInput('');
      setPin('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#0f766e] cursor-pointer"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#08333a]">{t.withdrawalPreviewTitle}</h1>
      </div>

      <div className="mx-auto max-w-[680px] rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-7 card-shadow space-y-5">
        {/* Saved Wallet Row */}
        <button
          type="button"
          onClick={() => setShowWalletEditor((v) => !v)}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 text-left hover:border-[#0f766e] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e6f6f4] text-[#0f766e]">
              {isLocked ? <Lock className="h-4.5 w-4.5" /> : <Wallet className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs text-[#6c8a8f]">{t.demoWallet}</p>
                {isLocked && (
                  <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-bold text-[#92400e]">
                    Locked
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-[#08333a] truncate">
                {activeSavedAddress || t.configureWallet}
              </p>
            </div>
          </div>
          <CheckCircle2 className="h-5 w-5 text-[#10b981] shrink-0" />
        </button>

        {showWalletEditor && (
          <div className="rounded-2xl border border-[#dbe8e8] bg-[#f7fbfb] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0b4f56]">
                TRC-20 &amp; BEP-20 Withdrawal Wallet Setup
              </p>
              {isLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#92400e]">
                  <Lock className="h-3 w-3" /> Editing Locked
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#5c7c81] mb-1">
                  Your TRC-20 Withdrawal Address
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={trcWallet}
                  onChange={(e) => setTrcWallet(e.target.value)}
                  placeholder="Enter your TRC-20 wallet address"
                  className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-white px-3 text-xs font-mono text-[#08333a] disabled:opacity-65 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#5c7c81] mb-1">
                  Your BEP-20 Withdrawal Address
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={bepWallet}
                  onChange={(e) => setBepWallet(e.target.value)}
                  placeholder="Enter your BEP-20 wallet address"
                  className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-white px-3 text-xs font-mono text-[#08333a] disabled:opacity-65 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {!isLocked ? (
                <>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#dbe8e8] bg-white px-3 py-2 text-xs font-semibold text-[#0b5159] hover:border-[#0f766e] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{walletQr ? 'Replace QR' : 'Attach QR (optional)'}</span>
                    <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveWalletClick}
                    className="rounded-xl bg-[#0b5159] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] cursor-pointer"
                  >
                    Save &amp; Lock Wallet
                  </button>
                </>
              ) : (
                <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[#f5dfa6] bg-[#fff9eb] p-3">
                  <p className="text-[11px] text-[#92400e] leading-snug">
                    {user.withdrawalWallet?.changeRequested
                      ? 'Wallet change request sent to Admin Preview for review.'
                      : 'Saved credentials are locked. Changes require verified support approval.'}
                  </p>
                  <button
                    type="button"
                    disabled={user.withdrawalWallet?.changeRequested}
                    onClick={onRequestWalletChange}
                    className="shrink-0 rounded-lg bg-[#0b5159] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50 cursor-pointer"
                  >
                    {user.withdrawalWallet?.changeRequested ? 'Requested' : 'Request Change'}
                  </button>
                </div>
              )}
            </div>
            {walletQr && (
              <div className="pt-1 flex items-center gap-3">
                <img
                  src={walletQr}
                  alt="Wallet QR code"
                  className="h-14 w-14 rounded-lg border border-[#dbe8e8] object-cover bg-white"
                />
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => setWalletQr(undefined)}
                    className="text-xs font-medium text-[#be123c] hover:underline cursor-pointer"
                  >
                    Remove QR image
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Available balance + Amount input */}
          <div className="rounded-2xl border border-[#dbe8e8] p-4 space-y-3">
            <p className="text-xs font-medium text-[#6c8a8f]">{t.availableBalance}</p>
            <div className="text-3xl font-extrabold text-[#08333a] tabular-nums">
              ${formatAmount(user.balance)}{' '}
              <span className="text-sm font-semibold text-[#5c7c81]">USDT</span>
            </div>
            {(user.lockedOrderBalance ?? 0) > 0 && (
              <p className="text-xs font-medium text-[#92400e] tabular-nums">
                {formatAmount(user.lockedOrderBalance ?? 0)} USDT is currently held in pending
                orders and excluded from withdrawal until approved.
              </p>
            )}
            <div className="flex items-center gap-3 pt-2 border-t border-[#ebf2f2]">
              <span className="text-sm font-bold text-[#08333a]">USDT</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="ml-auto w-32 h-10 rounded-xl border border-[#dbe8e8] px-3 text-right text-sm font-mono font-semibold text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAmountInput(String(user.balance))}
                className="rounded-xl bg-[#edf8f6] px-3.5 py-2 text-xs font-bold text-[#0b5159] hover:bg-[#d7f0ec] cursor-pointer"
              >
                {t.max}
              </button>
            </div>
          </div>

          {/* Network Selector */}
          <div>
            <p className="text-sm font-bold text-[#08333a] mb-2.5">{t.selectNetwork}</p>
            <div className="grid grid-cols-2 gap-3">
              {(['TRC-20', 'BEP-20'] as ProtocolType[]).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setNetwork(net)}
                  className={`rounded-2xl border p-4 text-center transition-colors cursor-pointer ${
                    network === net
                      ? 'border-[#0f766e] bg-[#edf8f6] text-[#08333a]'
                      : 'border-[#dbe8e8] bg-white text-[#5c7c81] hover:border-[#0f766e]'
                  }`}
                >
                  <div className="text-sm font-bold">{net.replace('-', '')}</div>
                  <div className="text-xs text-[#6c8a8f] mt-0.5">
                    {net === 'TRC-20' ? 'Tron Network' : 'BNB Smart Chain'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Mandatory Withdrawal Password Setup or Verification */}
          {!user.withdrawalPasswordSet ? (
            <div className="rounded-2xl border border-[#f5dfa6] bg-[#fff9eb] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Lock className="h-4.5 w-4.5 text-[#b45309] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#92400e]">Set Withdrawal Password (Required)</p>
                  <p className="text-xs text-[#92400e]/90 mt-0.5">
                    You must create a withdrawal password before submitting any withdrawal request.
                  </p>
                </div>
              </div>
              {pinSetupError && (
                <p className="text-xs font-medium text-[#be123c] bg-[#fff1f2] border border-[#fecdd3] rounded-xl px-3 py-2">
                  {pinSetupError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="password"
                  value={newPinDraft}
                  onChange={(e) => setNewPinDraft(e.target.value)}
                  placeholder="Create password (4–32 chars)"
                  className="h-11 rounded-xl border border-[#e6d099] bg-white px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                />
                <input
                  type="password"
                  value={confirmPinDraft}
                  onChange={(e) => setConfirmPinDraft(e.target.value)}
                  placeholder="Confirm withdrawal password"
                  className="h-11 rounded-xl border border-[#e6d099] bg-white px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={savingPin}
                onClick={handleCreateWithdrawalPassword}
                className="w-full sm:w-auto rounded-xl bg-[#0b5159] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-60 cursor-pointer"
              >
                {savingPin ? 'Saving...' : 'Save Withdrawal Password'}
              </button>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-bold text-[#08333a] mb-2">
                Withdrawal Password
              </label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter your withdrawal password"
                className="w-full h-12 rounded-xl border border-[#dbe8e8] px-3.5 text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={!user.withdrawalPasswordSet}
            className="w-full h-12 rounded-xl btn-teal-primary text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
            <span>{t.confirmWithdrawal}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SERVICE VIEW                                                               */
/* -------------------------------------------------------------------------- */
export function ServiceView({ t, settings }: { t: TranslationStrings; settings: SiteSettings }) {
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [faqCategory, setFaqCategory] = useState<
    'All' | 'Account' | 'Deposit' | 'Withdrawal' | 'Tasks'
  >('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-acc-1');

  const supportEmail = settings.supportEmail?.trim() || 'shibaoffice788@gmail.com';
  const serviceHours = settings.serviceHours?.trim() || '24 Hours';
  const rawSupportUrl = settings.supportUrl?.trim() || '';
  const hasSafeSupportLink =
    rawSupportUrl.startsWith('https://') ||
    rawSupportUrl.startsWith('http://') ||
    rawSupportUrl.startsWith('mailto:');
  const isMailLink = rawSupportUrl.startsWith('mailto:');

  const faqs: Array<{
    id: string;
    category: 'Account' | 'Deposit' | 'Withdrawal' | 'Tasks';
    q: string;
    a: string;
  }> = [
    {
      id: 'faq-acc-1',
      category: 'Account',
      q: 'How do I create a new workspace account?',
      a: 'Registration requires a username, email address, password, rotating 6-digit captcha confirmation, and a single-use invitation code generated in the Admin dashboard.',
    },
    {
      id: 'faq-acc-2',
      category: 'Account',
      q: 'How do I change the language or update my profile name?',
      a: 'Use the centralized language selector in the top header to switch across all 25 supported languages. Profile display names and photos can be updated under Account → Profile.',
    },
    {
      id: 'faq-acc-3',
      category: 'Account',
      q: 'Where can I find my invitation code and team list?',
      a: 'Open Account → Invite Friends to copy your invitation code and placeholder invite QR. Open Account → Teams to browse Level 1–3 workspace member summaries.',
    },
    {
      id: 'faq-dep-1',
      category: 'Deposit',
      q: 'How does the deposit process work?',
      a: 'Go to Home → Deposit, choose TRC-20 or BEP-20, enter the amount, optionally add a reference TRX ID, and submit. The entry appears in Record → Deposit as Pending until reviewed and approved in the Admin dashboard.',
    },
    {
      id: 'faq-dep-2',
      category: 'Deposit',
      q: 'Why does my balance stay at 0.00 USDT after submitting a deposit?',
      a: 'Balances only reflect approved funds. Any submitted deposit stays Pending until reviewed under Admin → Payout approvals.',
    },
    {
      id: 'faq-dep-3',
      category: 'Deposit',
      q: 'Where can I check my past deposit records?',
      a: 'Navigate to Record → Deposit or Account → Deposit records to inspect the amount, network protocol, reference ID, and approval status.',
    },
    {
      id: 'faq-wd-1',
      category: 'Withdrawal',
      q: 'How do I set up my withdrawal wallet and optional QR code?',
      a: 'Open Withdraw (or Account → Wallet Management), select TRC-20 or BEP-20, enter your destination wallet address, optionally upload a QR image, and tap Save Wallet.',
    },
    {
      id: 'faq-wd-2',
      category: 'Withdrawal',
      q: 'What happens if a withdrawal or payment request is approved or rejected?',
      a: 'If approved, a confirmation notice appears in your Message Center and the workspace balance updates. If rejected, the Message Center displays: "Something went wrong,Admin Rejected Your Payment Request,Kindly Contact Support Inbox ".',
    },
    {
      id: 'faq-task-1',
      category: 'Tasks',
      q: 'What are the starting balance tiers for dropshipping tasks?',
      a: 'Tier 1 (Starter Market, 4% rate) starts at 20 USDT. Tier 2 (Wholesale Hub, 8% rate) starts at 499 USDT. Tier 3 (Global Exchange, 12% rate) starts at 999+ USDT. Clicking a tier below its required balance prompts you to deposit first.',
    },
    {
      id: 'faq-task-2',
      category: 'Tasks',
      q: 'How do dropshipping order tasks generate rewards?',
      a: 'In digital order matching, merchants list catalog SKUs across tiers. Logging a completed task calculates a commission estimate (order value × tier rate) and places it inside Pending Task Rewards until you press Request Payment Approval.',
    },
    {
      id: 'faq-task-3',
      category: 'Tasks',
      q: 'Why are task earnings initially marked Pending instead of available balance?',
      a: 'Separating pending task rewards from the main balance lets operators verify completed order logs before moving approved funds to your main wallet balance.',
    },
  ];

  const visibleFaqs =
    faqCategory === 'All' ? faqs : faqs.filter((item) => item.category === faqCategory);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-extrabold text-[#08333a]">{t.service}</h1>
      </div>

      <section className="relative overflow-hidden rounded-3xl hero-teal-card p-6 sm:p-8 text-white card-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-[#0b5159] shadow-sm">
            <Headphones className="h-7 w-7" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-white/75 uppercase">
              {t.customerService}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{t.hereToHelp}</h2>
            <p className="text-sm text-white/80 mt-2 max-w-lg leading-relaxed">
              {t.serviceDesc}
            </p>
          </div>
        </div>
      </section>

      {hasSafeSupportLink && !isMailLink ? (
        <a
          href={rawSupportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between gap-4 rounded-2xl border border-[#dbe8e8] bg-white p-5 text-left card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f6f4] text-[#0f766e]">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-[#08333a]">
                {settings.supportLabel?.trim() || t.chatSupport}
              </p>
              <p className="text-xs sm:text-sm text-[#6c8a8f]">
                {rawSupportUrl.includes('t.me/')
                  ? `Message @${rawSupportUrl.split('t.me/')[1]?.replace(/\/.*$/, '') || 'support'} on Telegram`
                  : rawSupportUrl || supportEmail}
              </p>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#0b5159] shrink-0">
            <ArrowUpRight className="h-4.5 w-4.5" />
          </div>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setSupportModalOpen(true)}
          className="w-full flex items-center justify-between gap-4 rounded-2xl border border-[#dbe8e8] bg-white p-5 text-left card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f6f4] text-[#0f766e]">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-[#08333a]">{t.chatSupport}</p>
              <p className="text-xs sm:text-sm text-[#6c8a8f]">{t.supportPreviewDesc}</p>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#0b5159] shrink-0">
            <ArrowUpRight className="h-4.5 w-4.5" />
          </div>
        </button>
      )}

      {/* Business & Contact Details Card */}
      <div className="rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-[#08333a]">{settings.brandName}</h3>
          <p className="text-xs text-[#6c8a8f] mt-1">Business &amp; Support Details</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="rounded-2xl bg-[#f8fbfb] border border-[#ebf2f2] p-4 flex items-start gap-3">
            <MapPin className="h-4.5 w-4.5 text-[#0f766e] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-[#6c8a8f]">Address</p>
              <p className="text-xs sm:text-sm font-bold text-[#08333a] mt-0.5">Beijing, China</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#f8fbfb] border border-[#ebf2f2] p-4 flex items-start gap-3">
            <Clock className="h-4.5 w-4.5 text-[#0f766e] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-[#6c8a8f]">Service Hours</p>
              <p className="text-xs sm:text-sm font-bold text-[#08333a] mt-0.5">{serviceHours}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#f8fbfb] border border-[#ebf2f2] p-4 flex items-start gap-3 min-w-0">
            <Mail className="h-4.5 w-4.5 text-[#0f766e] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#6c8a8f]">Support Email</p>
              <a
                href={`mailto:${supportEmail}`}
                className="block truncate text-xs sm:text-sm font-bold text-[#0b5159] hover:underline mt-0.5"
              >
                {supportEmail}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Need a quick answer? FAQ Section */}
      <section className="rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-6 card-shadow space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#08333a]">Need a quick answer?</h3>
            <p className="text-xs text-[#6c8a8f] mt-0.5">
              Browse account, deposit, withdrawal, and dropshipping task guidance.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-[#0b5159]">
            {visibleFaqs.length} topics
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', 'Account', 'Deposit', 'Withdrawal', 'Tasks'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFaqCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                faqCategory === cat
                  ? 'bg-[#0b5159] text-white'
                  : 'bg-[#f1f7f7] text-[#4e6f74] hover:bg-[#e3f2f0]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#ebf2f2] rounded-2xl border border-[#e6efef] bg-[#f8fbfb] overflow-hidden">
          {visibleFaqs.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#f0f7f7] cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#0f766e]">
                      {item.category}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#08333a] mt-0.5">{item.q}</p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#5c7c81] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-[#4e6f74] leading-relaxed border-t border-[#ebf2f2] bg-white pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {supportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#08333a]">Support Contact</h3>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#4e6f74] leading-relaxed">
              For inquiries, email{' '}
              <a
                href={`mailto:${supportEmail}`}
                className="font-semibold text-[#0b5159] underline"
              >
                {supportEmail}
              </a>
              . Service Hours: {serviceHours} · Beijing, China.
            </p>
            {hasSafeSupportLink && !isMailLink && (
              <a
                href={rawSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full h-11 rounded-xl border border-[#0f766e] text-[#0b5159] text-sm font-semibold hover:bg-[#edf8f6] transition-colors"
              >
                <Send className="h-4 w-4" />
                <span>Open Support Chat</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setSupportModalOpen(false)}
              className="w-full h-11 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer"
            >
              {t.gotIt}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MENU / DEMO TASKS VIEW                                                     */
/* -------------------------------------------------------------------------- */
export function MenuView({
  t,
  userBalance,
  initialTier,
  onNavigateDeposit,
  onLogDemoTask,
}: {
  t: TranslationStrings;
  userBalance: number;
  initialTier: TierLevel;
  onNavigateDeposit: () => void;
  onLogDemoTask: (payload: {
    tier: TierSpec['id'];
    catalogName: string;
    title: string;
    orderValue: number;
    ratePercent: number;
  }) => void;
}) {
  const [filter, setFilter] = useState<TierLevel>(initialTier);
  const [blockedTier, setBlockedTier] = useState<TierSpec | null>(null);
  const tiers = filter === 'All' ? TIER_SPECS : TIER_SPECS.filter((item) => item.id === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#08333a]">{t.catalogTitle}</h1>
        <p className="text-sm text-[#5c7c81] mt-1">{t.catalogSubtitle}</p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', 'VIP 1', 'VIP 2', 'VIP 3'] as TierLevel[]).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setFilter(tier)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tier
                ? 'bg-[#0b5159] text-white'
                : 'bg-white border border-[#dbe8e8] text-[#4e6f74] hover:border-[#0f766e]'
            }`}
          >
            {tier === 'All' ? t.all : tier}
          </button>
        ))}
      </div>

      <div className="space-y-5">
        {tiers.map((tier) => (
          <div key={tier.id} className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#08333a]">
                {tier.name} <span className="text-xs font-medium text-[#6c8a8f]">· {tier.id}</span>
              </h2>
              <span className="text-xs font-semibold text-[#0b5159]">
                {t.simulatedRate}: {tier.ratePercent}%
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tier.sampleTasks.map((task) => {
                const est = (task.value * tier.ratePercent) / 100;
                return (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-[#dbe8e8] bg-white p-4 card-shadow flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#6c8a8f]">
                        <span className="font-mono">{task.sku}</span>
                        <span>{tier.id}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#08333a] mt-1.5 leading-snug">
                        {task.title}
                      </h3>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-[#6c8a8f]">{t.sampleValue}</span>
                        <span className="font-mono font-semibold text-[#08333a]">
                          {formatAmount(task.value)} USDT
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="text-[#6c8a8f]">{t.demoEstimate}</span>
                        <span className="font-mono font-semibold text-[#0b7a6f]">
                          +{formatAmount(est)} USDT
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (userBalance < tier.minBalance) {
                          setBlockedTier(tier);
                          return;
                        }
                        onLogDemoTask({
                          tier: tier.id,
                          catalogName: tier.name,
                          title: task.title,
                          orderValue: task.value,
                          ratePercent: tier.ratePercent,
                        });
                      }}
                      className="w-full h-10 rounded-xl bg-[#edf8f6] text-[#0b5159] text-xs font-bold hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer"
                    >
                      {t.logDemoOrder}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {blockedTier && (
        <InsufficientFundsModal
          tier={blockedTier}
          currentBalance={userBalance}
          onClose={() => setBlockedTier(null)}
          onGoDeposit={onNavigateDeposit}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* RECORD VIEW                                                                */
/* -------------------------------------------------------------------------- */
export function RecordView({
  t,
  transactions,
  orders,
  initialSubTab = 'deposit',
  onBack,
}: {
  t: TranslationStrings;
  transactions: DemoTransaction[];
  orders: DemoOrderRecord[];
  initialSubTab?: 'deposit' | 'withdraw' | 'incomplete' | 'order';
  onBack: () => void;
}) {
  const PAGE_SIZE = 6;
  const [subTab, setSubTab] = useState<'deposit' | 'withdraw' | 'incomplete' | 'order'>(
    initialSubTab
  );
  const [page, setPage] = useState(1);

  const deposits = transactions.filter((tx) => tx.kind === 'deposit');
  const withdrawals = transactions.filter((tx) => tx.kind === 'withdraw');
  const incomplete = orders.filter((o) => o.status === 'incomplete' || o.status === 'rejected');
  const allOrders = orders.filter((o) => o.status !== 'incomplete');

  const activeListLen =
    subTab === 'deposit'
      ? deposits.length
      : subTab === 'withdraw'
        ? withdrawals.length
        : subTab === 'incomplete'
          ? incomplete.length
          : allOrders.length;
  const totalPages = Math.max(1, Math.ceil(activeListLen / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * PAGE_SIZE;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#0f766e] cursor-pointer"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <h1 className="text-xl font-extrabold text-[#08333a]">{t.record}</h1>
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ['deposit', t.deposit],
            ['withdraw', t.withdraw],
            ['incomplete', t.incomplete],
            ['order', t.order],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setSubTab(key);
              setPage(1);
            }}
            className={`h-11 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              subTab === key
                ? 'bg-[#0b5159] text-white shadow-sm'
                : 'bg-white border border-[#dbe8e8] text-[#4e6f74] hover:border-[#0f766e]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {subTab === 'deposit' &&
          (deposits.length === 0 ? (
            <EmptyRecord text={t.emptyDeposit} />
          ) : (
            deposits.slice(sliceStart, sliceStart + PAGE_SIZE).map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-2.5"
              >
                <div className="flex items-center justify-between text-sm font-bold text-[#0b5159]">
                  <span className="flex items-center gap-2">
                    <ArrowDownLeft className="h-4 w-4" />
                    <span>{t.deposit}</span>
                  </span>
                  <span className="text-[10px] font-mono font-normal text-[#6c8a8f]">
                    {new Date(tx.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6c8a8f]">{t.amount}</span>
                  <span className="font-bold font-mono text-[#08333a] tabular-nums">
                    {formatAmount(tx.amount)} USDT
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6c8a8f]">{t.protocol}</span>
                  <span className="text-[#08333a]">{tx.protocol}</span>
                </div>
                <div className="flex items-center justify-between text-sm gap-4">
                  <span className="text-[#6c8a8f] shrink-0">TRX ID</span>
                  <span className="text-[#08333a] font-mono text-xs truncate">{tx.referenceId}</span>
                </div>
                {tx.balanceBefore !== undefined && tx.balanceAfter !== undefined && (
                  <div className="flex items-center justify-between text-xs text-[#6c8a8f]">
                    <span>Balance Audit</span>
                    <span className="font-mono tabular-nums">
                      {formatAmount(tx.balanceBefore)} → {formatAmount(tx.balanceAfter)} USDT
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm pt-2 border-t border-[#eef4f4]">
                  <span className="text-[#6c8a8f]">{t.status}</span>
                  <StatusLabel status={tx.status} t={t} />
                </div>
              </div>
            ))
          ))}

        {subTab === 'withdraw' &&
          (withdrawals.length === 0 ? (
            <EmptyRecord text={t.emptyWithdraw} />
          ) : (
            withdrawals.slice(sliceStart, sliceStart + PAGE_SIZE).map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-2.5"
              >
                <div className="flex items-center justify-between text-sm font-bold text-[#0b5159]">
                  <span className="flex items-center gap-2">
                    <ArrowUpRight className="h-4 w-4" />
                    <span>{t.withdraw}</span>
                  </span>
                  <span className="text-[10px] font-mono font-normal text-[#6c8a8f]">
                    {new Date(tx.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6c8a8f]">{t.amount}</span>
                  <span className="font-bold font-mono text-[#08333a] tabular-nums">
                    {formatAmount(tx.amount)} USDT
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6c8a8f]">{t.protocol}</span>
                  <span className="text-[#08333a]">{tx.protocol}</span>
                </div>
                <div className="flex items-center justify-between text-sm gap-4">
                  <span className="text-[#6c8a8f] shrink-0">{t.destination}</span>
                  <span className="text-[#08333a] font-mono text-xs truncate">
                    {tx.targetAddress || t.demoWallet}
                  </span>
                </div>
                {tx.balanceBefore !== undefined && tx.balanceAfter !== undefined && (
                  <div className="flex items-center justify-between text-xs text-[#6c8a8f]">
                    <span>Balance Audit</span>
                    <span className="font-mono tabular-nums">
                      {formatAmount(tx.balanceBefore)} → {formatAmount(tx.balanceAfter)} USDT
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm pt-2 border-t border-[#eef4f4]">
                  <span className="text-[#6c8a8f]">{t.status}</span>
                  <StatusLabel status={tx.status} t={t} />
                </div>
              </div>
            ))
          ))}

        {subTab === 'incomplete' &&
          (incomplete.length === 0 ? (
            <EmptyRecord text={t.emptyIncomplete} />
          ) : (
            incomplete.slice(sliceStart, sliceStart + PAGE_SIZE).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))
          ))}

        {subTab === 'order' &&
          (allOrders.length === 0 ? (
            <EmptyRecord text={t.emptyOrders} />
          ) : (
            allOrders.slice(sliceStart, sliceStart + PAGE_SIZE).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))
          ))}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-[#dbe8e8] bg-white px-4 py-3 card-shadow text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-[#dbe8e8] px-3 py-1.5 font-semibold text-[#0b5159] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="font-mono font-semibold text-[#4e6f74]">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-[#dbe8e8] px-3 py-1.5 font-semibold text-[#0b5159] disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function EmptyRecord({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-[#dbe8e8] bg-white p-10 text-center text-sm text-[#6c8a8f] card-shadow">
      {text}
    </div>
  );
}

function OrderCard({ order }: { order: DemoOrderRecord }) {
  const statusColor =
    order.status === 'approved' || order.status === 'completed'
      ? 'text-[#047857]'
      : order.status === 'rejected'
        ? 'text-[#be123c]'
        : 'text-[#b45309]';
  const statusLabel =
    order.status === 'requested'
      ? 'Awaiting Approval'
      : order.status.charAt(0).toUpperCase() + order.status.slice(1);
  return (
    <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 card-shadow space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#08333a] truncate">{order.title}</span>
        <span className="text-xs font-semibold text-[#0b7a6f] shrink-0">{order.tier}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-[#6c8a8f]">
        <span>{order.catalogName}</span>
        <span className="font-mono">
          {formatAmount(order.orderValue)} USDT · +{formatAmount(order.commissionAmount)} USDT
        </span>
      </div>
      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#eef4f4]">
        <span className="text-[#6c8a8f]">Status</span>
        <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ACCOUNT VIEW                                                               */
/* -------------------------------------------------------------------------- */
export function AccountView({
  user,
  t,
  allUsers,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleTheme,
  showFloatingSupport,
  onToggleFloatingSupport,
  initialDrawer,
  onConsumeInitialDrawer,
  onNavigate,
  onOpenRecords,
  onUpdateProfile,
  onUpdateAvatar,
  onUpdateWithdrawalPassword,
  onLogout,
  onNotify,
}: {
  user: DemoUser;
  t: TranslationStrings;
  allUsers: DemoUser[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  showFloatingSupport: boolean;
  onToggleFloatingSupport: () => void;
  initialDrawer?: 'none' | 'teams' | 'invite' | 'profile' | 'settings';
  onConsumeInitialDrawer?: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenRecords: (subTab: 'deposit' | 'withdraw') => void;
  onUpdateProfile: (username: string) => void;
  onUpdateAvatar: (dataUrl: string) => void;
  onUpdateWithdrawalPassword: (payload: {
    currentPin: string;
    newPin: string;
  }) => Promise<string | null>;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}) {
  const [drawer, setDrawer] = useState<'none' | 'teams' | 'invite' | 'profile' | 'settings'>('none');
  const [teamFilter, setTeamFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [teamSearch, setTeamSearch] = useState('');
  const [editName, setEditName] = useState(user.username);
  const [prevPin, setPrevPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);

  useEffect(() => {
    if (initialDrawer && initialDrawer !== 'none') {
      setDrawer(initialDrawer);
      onConsumeInitialDrawer?.();
    }
  }, [initialDrawer, onConsumeInitialDrawer]);

  // Build strict multi-level referral tree strictly from inviteCodeUsed -> ownInviteCode
  const myCodeUpper = user.ownInviteCode.toUpperCase();
  const level1 = allUsers.filter(
    (m) => m.id !== user.id && (m.inviteCodeUsed || '').toUpperCase() === myCodeUpper
  );
  const level1Codes = new Set(level1.map((m) => m.ownInviteCode.toUpperCase()));
  const level2 = allUsers.filter(
    (m) => m.id !== user.id && level1Codes.has((m.inviteCodeUsed || '').toUpperCase())
  );
  const level2Codes = new Set(level2.map((m) => m.ownInviteCode.toUpperCase()));
  const level3 = allUsers.filter(
    (m) => m.id !== user.id && level2Codes.has((m.inviteCodeUsed || '').toUpperCase())
  );

  const levelDeposits = (list: DemoUser[]) =>
    list.reduce((acc, m) => acc + (m.totalDeposits ?? 0), 0);

  const allTeamWithLevel: Array<{ member: DemoUser; level: 1 | 2 | 3 }> = [
    ...level1.map((member) => ({ member, level: 1 as const })),
    ...level2.map((member) => ({ member, level: 2 as const })),
    ...level3.map((member) => ({ member, level: 3 as const })),
  ];

  const activeTeamRows =
    teamFilter === 'all'
      ? allTeamWithLevel
      : allTeamWithLevel.filter((row) => row.level === teamFilter);

  const filteredTeamRows = teamSearch.trim()
    ? activeTeamRows.filter(({ member }) => {
        const q = teamSearch.trim().toLowerCase();
        return (
          member.username.toLowerCase().includes(q) ||
          member.email.toLowerCase().includes(q) ||
          member.id.toLowerCase().includes(q) ||
          member.ownInviteCode.toLowerCase().includes(q)
        );
      })
    : activeTeamRows;

  const totalTeamMembers = allTeamWithLevel.length;
  const totalTeamDeposits = allTeamWithLevel.reduce(
    (acc, row) => acc + (row.member.totalDeposits ?? 0),
    0
  );
  const totalTeamWithdrawals = allTeamWithLevel.reduce(
    (acc, row) => acc + (row.member.totalWithdrawals ?? 0),
    0
  );

  const inviteUrl = `${window.location.origin}/?code=${user.ownInviteCode}`;

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(user.ownInviteCode).catch(() => undefined);
    onNotify(`Invite code ${user.ownInviteCode} copied.`);
  };

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(inviteUrl).catch(() => undefined);
    onNotify('Invitation link copied.');
  };

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateAvatar(reader.result);
        onNotify('Profile photo updated locally.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Dark Teal Profile Card */}
      <section className="hero-teal-card rounded-3xl p-6 sm:p-7 text-white card-shadow space-y-6">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 border border-white/25 overflow-hidden">
            {user.avatarDataUrl ? (
              <img
                src={user.avatarDataUrl}
                alt={user.username}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon className="h-6 w-6" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold truncate">{user.username}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f5b942] px-2.5 py-0.5 text-[11px] font-bold text-[#3f2600]">
                <Star className="h-3 w-3 fill-[#3f2600]" />
                {user.vipTier}
              </span>
            </div>
            <p className="text-xs text-white/75 mt-1 font-mono">
              Invitation code: {user.ownInviteCode}
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 pt-4 border-t border-white/15">
          <div>
            <p className="text-xs text-white/75">{t.availableBalance}</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold tabular-nums">
                {formatAmount(user.balance)}
              </span>
              <span className="text-xs font-bold text-[#3ed2be]">USDT</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('deposit')}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 border border-white/25 hover:bg-white/25 transition-colors">
                <Wallet className="h-4.5 w-4.5 text-[#5de6d3]" />
              </span>
              <span className="text-[11px] font-medium text-white/90">{t.deposit}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('withdraw')}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 border border-white/25 hover:bg-white/25 transition-colors">
                <Landmark className="h-4.5 w-4.5 text-[#f6c453]" />
              </span>
              <span className="text-[11px] font-medium text-white/90">{t.withdraw}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Account Menu Rows */}
      <div className="space-y-2.5">
        <AccountRow icon={<Users className="h-4.5 w-4.5" />} label={t.teams} onClick={() => { setTeamSearch(''); setDrawer('teams'); }} />
        <AccountRow icon={<Wallet className="h-4.5 w-4.5" />} label="Wallet Management" onClick={() => onNavigate('withdraw')} />
        <AccountRow icon={<Mail className="h-4.5 w-4.5" />} label={t.inviteFriends} onClick={() => setDrawer('invite')} />
        <AccountRow icon={<UserIcon className="h-4.5 w-4.5" />} label={t.profile} onClick={() => { setEditName(user.username); setDrawer('profile'); }} />
        <AccountRow icon={<FileText className="h-4.5 w-4.5" />} label={t.depositRecords} onClick={() => onOpenRecords('deposit')} />
        <AccountRow icon={<ArrowLeftRight className="h-4.5 w-4.5" />} label={t.withdrawalRecords} onClick={() => onOpenRecords('withdraw')} />
        <AccountRow
          icon={<Settings className="h-4.5 w-4.5" />}
          label="Setting"
          onClick={() => setDrawer('settings')}
        />
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3.5 rounded-2xl border border-[#dbe8e8] bg-white px-5 py-4 text-left text-sm font-semibold text-[#b91c1c] card-shadow hover:border-[#fecaca] cursor-pointer transition-colors"
        >
          <LogOut className="h-4.5 w-4.5" />
          <span>{t.logout}</span>
        </button>
      </div>

      {/* Sub-modal for Teams / Invite / Profile / Settings */}
      {drawer !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/45 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          {drawer === 'teams' ? (
            <div className="w-full max-w-md space-y-3 my-auto">
              {/* Teams Header Banner matching reference screenshot */}
              <div className="hero-teal-card rounded-3xl p-5 text-white card-shadow space-y-5">
                <div className="relative flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    aria-label="Close teams"
                    className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5 text-white" />
                  </button>
                  <h3 className="text-lg font-extrabold tracking-tight">{t.teams}</h3>
                </div>

                <div className="grid grid-cols-3 text-center divide-x divide-white/20">
                  <div className="px-2">
                    <p className="text-xl font-extrabold tabular-nums">
                      {formatAmount(totalTeamDeposits)}
                    </p>
                    <p className="text-[11px] text-white/80 mt-1 leading-tight">
                      Team amount
                      <br />
                      (Deposit)
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-xl font-extrabold tabular-nums">{totalTeamMembers}</p>
                    <p className="text-[11px] text-white/80 mt-1 leading-tight">Team number</p>
                  </div>
                  <div className="px-2">
                    <p className="text-xl font-extrabold tabular-nums">
                      {formatAmount(totalTeamWithdrawals)}
                    </p>
                    <p className="text-[11px] text-white/80 mt-1 leading-tight">Total withdraw</p>
                  </div>
                </div>
              </div>

              {/* Level 1 / 2 / 3 Summary Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    [1, level1],
                    [2, level2],
                    [3, level3],
                  ] as const
                ).map(([lvl, list]) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setTeamFilter(lvl)}
                    className={`rounded-2xl border bg-white p-3.5 text-center card-shadow transition-colors cursor-pointer ${
                      teamFilter === lvl
                        ? 'border-[#0f766e] ring-1 ring-[#0f766e]/25'
                        : 'border-[#e3eeee] hover:border-[#0f766e]/60'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#6c8a8f]">Level {lvl}</p>
                    <p className="text-2xl font-extrabold text-[#0b7a6f] tabular-nums mt-1">
                      {list.length}
                    </p>
                    <p className="text-[11px] font-medium text-[#5c7c81] tabular-nums mt-0.5">
                      {formatAmount(levelDeposits(list))} USDT
                    </p>
                  </button>
                ))}
              </div>

              {/* Search Bar Card + Copy Invite Code Button */}
              <div className="flex items-center gap-2 rounded-2xl border border-[#e3eeee] bg-white p-3 card-shadow">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#8fa8ac] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Search team members"
                    className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] pl-9 pr-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  title="Copy my invitation code"
                  aria-label="Copy my invitation code"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf8f6] text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer"
                >
                  <Copy className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Team Members List Card */}
              <div className="rounded-3xl border border-[#e3eeee] bg-white p-4 sm:p-5 card-shadow space-y-3.5">
                <h4 className="text-base font-extrabold text-[#08333a]">
                  Team members{' '}
                  <span className="text-sm font-semibold text-[#6c8a8f]">
                    ({totalTeamMembers})
                  </span>
                </h4>

                <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
                  <button
                    type="button"
                    onClick={() => setTeamFilter('all')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      teamFilter === 'all'
                        ? 'bg-[#0b5159] text-white'
                        : 'border border-[#dbe8e8] bg-white text-[#4e6f74] hover:border-[#0f766e]'
                    }`}
                  >
                    All ({totalTeamMembers})
                  </button>
                  {(
                    [
                      [1, level1.length],
                      [2, level2.length],
                      [3, level3.length],
                    ] as const
                  ).map(([lvl, count]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setTeamFilter(lvl)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        teamFilter === lvl
                          ? 'bg-[#0b5159] text-white'
                          : 'border border-[#dbe8e8] bg-white text-[#4e6f74] hover:border-[#0f766e]'
                      }`}
                    >
                      Level {lvl} ({count})
                    </button>
                  ))}
                </div>

                {filteredTeamRows.length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                    {filteredTeamRows.map(({ member, level }) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#08333a] truncate">
                              {member.username}
                            </p>
                            <span className="rounded-full bg-[#edf8f6] px-2 py-0.5 text-[10px] font-bold text-[#0b5159] shrink-0">
                              L{level}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6c8a8f] truncate">
                            {member.email} · {member.id.slice(-6)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-[#0b5159] tabular-nums">
                            +{formatAmount(member.totalDeposits ?? 0)}
                          </p>
                          <p className="text-[10px] text-[#6c8a8f] tabular-nums">
                            -{formatAmount(member.totalWithdrawals ?? 0)} WD
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#6c8a8f] text-center py-8">
                    {teamSearch.trim()
                      ? 'No matching team members found.'
                      : 'No team members yet.'}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4 my-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#08333a]">
                  {drawer === 'invite'
                    ? 'Invitation'
                    : drawer === 'settings'
                      ? 'Setting'
                      : t.profile}
                </h3>
                <button
                  type="button"
                  onClick={() => setDrawer('none')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {drawer === 'invite' && (
                <div className="space-y-4 flex flex-col items-center">
                  <div className="w-full rounded-2xl hero-teal-card p-4 text-center text-white space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      My Invitation Code
                    </p>
                    <p className="font-mono text-2xl font-extrabold tracking-widest">
                      {user.ownInviteCode}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition-colors cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Code</span>
                    </button>
                  </div>

                  {/* Unique per-user scannable QR code encoding user's personal referral URL */}
                  <UserQrCode value={inviteUrl} codeLabel={user.ownInviteCode} size={184} />

                  <div className="w-full space-y-1.5">
                    <p className="text-[11px] font-bold text-[#4e6f74]">My Invitation Link</p>
                    <div className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 py-2.5">
                      <span className="truncate font-mono text-[11px] text-[#08333a]">
                        {inviteUrl}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyInviteLink}
                        className="rounded-lg bg-[#0b5159] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
                      >
                        {t.copy}
                      </button>
                    </div>
                  </div>
                </div>
              )}

            {drawer === 'profile' && (
              <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-0.5">
                {/* Profile Photo */}
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#dbe8e8] bg-[#edf8f6] text-[#0b5159] overflow-hidden">
                    {user.avatarDataUrl ? (
                      <img
                        src={user.avatarDataUrl}
                        alt={user.username}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserIcon className="h-7 w-7" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-[#dbe8e8] bg-white px-3.5 py-2 text-xs font-bold text-[#0b5159] hover:border-[#0f766e] cursor-pointer">
                      <Camera className="h-4 w-4" />
                      <span>Change Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                    {user.avatarDataUrl && (
                      <button
                        type="button"
                        onClick={() => onUpdateAvatar('')}
                        className="rounded-xl border border-[#fecaca] bg-[#fff1f2] px-3 py-2 text-xs font-semibold text-[#be123c] hover:bg-[#ffe4e6] cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Username */}
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#5c7c81] mb-1.5">
                      {t.username}
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#dbe8e8] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (editName.trim().length < 3) {
                        onNotify('Username must be at least 3 characters.');
                        return;
                      }
                      onUpdateProfile(editName.trim());
                    }}
                    className="w-full h-10 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer"
                  >
                    {t.saveProfile}
                  </button>
                </div>

                {/* Withdrawal Password Setup / Change (requires previous password once set) */}
                <div className="space-y-3 pt-4 border-t border-[#e6efef]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#0b5159]" />
                      <h4 className="text-sm font-extrabold text-[#08333a]">
                        Withdrawal Password
                      </h4>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        user.withdrawalPasswordSet
                          ? 'bg-[#d1fae5] text-[#065f46]'
                          : 'bg-[#fef3c7] text-[#92400e]'
                      }`}
                    >
                      {user.withdrawalPasswordSet ? 'Configured' : 'Not set'}
                    </span>
                  </div>

                  {pinError && (
                    <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-xs font-medium text-[#be123c]">
                      {pinError}
                    </div>
                  )}

                  {user.withdrawalPasswordSet ? (
                    <div>
                      <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
                        Previous Withdrawal Password
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="current-password"
                        value={prevPin}
                        onChange={(e) => {
                          setPrevPin(e.target.value);
                          setPinError(null);
                        }}
                        placeholder="Enter current withdrawal password"
                        className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-[#6c8a8f]">
                      No withdrawal password is set yet. Create one below—future changes will
                      require entering your previous password first.
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
                      New Withdrawal Password
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      value={newPin}
                      onChange={(e) => {
                        setNewPin(e.target.value);
                        setPinError(null);
                      }}
                      placeholder="4 to 12 characters / digits"
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      value={confirmPin}
                      onChange={(e) => {
                        setConfirmPin(e.target.value);
                        setPinError(null);
                      }}
                      placeholder="Re-enter new withdrawal password"
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={pinSaving}
                    onClick={async () => {
                      setPinError(null);
                      const trimmedNew = newPin.trim();
                      const trimmedConfirm = confirmPin.trim();
                      if (user.withdrawalPasswordSet && !prevPin.trim()) {
                        setPinError('Enter your previous withdrawal password.');
                        return;
                      }
                      if (trimmedNew.length < 4 || trimmedNew.length > 12) {
                        setPinError('New withdrawal password must be 4–12 characters.');
                        return;
                      }
                      if (trimmedNew !== trimmedConfirm) {
                        setPinError('New withdrawal password and confirmation do not match.');
                        return;
                      }
                      setPinSaving(true);
                      try {
                        const errMsg = await onUpdateWithdrawalPassword({
                          currentPin: prevPin.trim(),
                          newPin: trimmedNew,
                        });
                        if (errMsg) {
                          setPinError(errMsg);
                          return;
                        }
                        setPrevPin('');
                        setNewPin('');
                        setConfirmPin('');
                        setPinError(null);
                      } finally {
                        setPinSaving(false);
                      }
                    }}
                    className="w-full h-10 rounded-xl border border-[#0b5159] bg-[#edf8f6] text-sm font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {user.withdrawalPasswordSet
                      ? 'Update Withdrawal Password'
                      : 'Set Withdrawal Password'}
                  </button>
                </div>
              </div>
            )}

            {drawer === 'settings' && (
              <div className="space-y-4">
                <p className="text-xs text-[#6c8a8f] rounded-xl bg-[#f4fbfa] border border-[#cde7e3] px-3.5 py-2.5">
                  Language is managed globally from the single selector in the top header.
                </p>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] px-4 py-3.5 text-left hover:border-[#0f766e] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 text-[#0b5159]">
                    {darkMode ? (
                      <Moon className="h-4.5 w-4.5" />
                    ) : (
                      <Sun className="h-4.5 w-4.5" />
                    )}
                    <span className="text-sm font-semibold text-[#08333a]">
                      Appearance mode
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      darkMode
                        ? 'bg-[#0b5159] text-[#5eead4]'
                        : 'bg-[#fef3c7] text-[#92400e]'
                    }`}
                  >
                    {darkMode ? 'Night' : 'Day'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] px-4 py-3.5 text-left hover:border-[#0f766e] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 text-[#0b5159]">
                    {soundEnabled ? (
                      <Volume2 className="h-4.5 w-4.5" />
                    ) : (
                      <VolumeX className="h-4.5 w-4.5 text-[#8fa8ac]" />
                    )}
                    <span className="text-sm font-semibold text-[#08333a]">
                      Click sound effects
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      soundEnabled
                        ? 'bg-[#d1fae5] text-[#065f46]'
                        : 'bg-[#f1f5f9] text-[#64748b]'
                    }`}
                  >
                    {soundEnabled ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFloatingSupport}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] px-4 py-3.5 text-left hover:border-[#0f766e] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 text-[#0b5159]">
                    <Headphones className="h-4.5 w-4.5" />
                    <span className="text-sm font-semibold text-[#08333a]">
                      Floating support icon
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      showFloatingSupport
                        ? 'bg-[#d1fae5] text-[#065f46]'
                        : 'bg-[#f1f5f9] text-[#64748b]'
                    }`}
                  >
                    {showFloatingSupport ? 'Shown' : 'Hidden'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawer('none');
                    onLogout();
                  }}
                  className="w-full h-11 rounded-xl border border-[#fecaca] bg-[#fff1f2] text-[#b91c1c] text-sm font-semibold cursor-pointer hover:bg-[#ffe4e6] transition-colors"
                >
                  {t.logout}
                </button>
              </div>
            )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AccountRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between rounded-2xl border border-[#dbe8e8] bg-white px-5 py-4 text-left card-shadow hover:border-[#0f766e] cursor-pointer transition-colors"
    >
      <div className="flex items-center gap-3.5 text-[#0b5159]">
        {icon}
        <span className="text-sm font-semibold text-[#08333a]">{label}</span>
      </div>
      <ChevronRight className="h-4.5 w-4.5 text-[#8fa8ac]" />
    </button>
  );
}
