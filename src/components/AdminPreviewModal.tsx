import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ActivityEvent,
  AdminTab,
  AnnouncementEntry,
  BasicStoreCategory,
  BasicStoreProduct,
  BasicStoreSettings,
  CatalogItem,
  DemoTransaction,
  DemoUser,
  InviteCodeEntry,
  SiteSettings,
  TierSpec,
  Transaction,
  User,
  UserActivityLog,
} from '../types';
import { apiFetch } from '../lib/api';
import { AdminTelegramPanel } from './AdminTelegramPanel';
import { StoreProductsEditor, VipProductsEditor } from './AdminProductEditors';
import { AdminBlockedIpsPanel } from './AdminBlockedIpsPanel';

interface AdminPreviewModalProps {
  currentUserEmail: string;
  users: User[];
  transactions: Transaction[];
  invites: InviteCodeEntry[];
  activities: ActivityEvent[];
  announcements: AnnouncementEntry[];
  userActivityLogs: UserActivityLog[];
  tiers: TierSpec[];
  catalogProducts: Record<TierSpec['id'], CatalogItem[]>;
  basicStoreSettings: BasicStoreSettings;
  basicStoreTotal: number;
  settings: SiteSettings;
  onClose: () => void;
  onLockAdmin: () => void;
  onReviewTransaction: (txId: string, decision: 'approved' | 'rejected') => void;
  onGenerateInvite: (maxUses: number) => void;
  onToggleInvite: (code: string) => void;
  onDeleteInvite: (code: string) => void;
  onToggleBanUser: (userId: string) => void;
  onUnlockUserWallet: (userId: string) => void;
  onAdjustBalance: (userId: string, delta: number) => void;
  onCreateDemoUser: (payload: { username: string; email: string; inviteCode: string }) => void;
  onUpdateTier: (tierId: TierSpec['id'], patch: Partial<TierSpec>) => void;
  onAddProduct: (tierId: TierSpec['id'], item: CatalogItem) => void;
  onUpdateProduct: (tierId: TierSpec['id'], itemId: string, patch: Partial<CatalogItem>) => void;
  onDeleteProduct: (tierId: TierSpec['id'], itemId: string) => void;
  onUpdateBasicStoreSettings: (patch: Partial<BasicStoreSettings>) => void;
  onAddBasicProduct: (item: BasicStoreProduct) => void;
  onUpdateBasicProduct: (itemId: string, patch: Partial<BasicStoreProduct>) => void;
  onDeleteBasicProduct: (itemId: string) => void;
  onResetBasicProducts: () => void;
  onUpdateSettings: (patch: Partial<SiteSettings>) => void;
  onPublishAnnouncement: (payload: { title: string; message: string }) => void;
  onDeleteAnnouncement: (id: string) => void;
  onSendNotice: (payload: { title: string; message: string; targetEmails: string[] }) => void;
  onNotify: (msg: string) => void;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'activity', label: 'Activity' },
  { id: 'approvals', label: 'Payout approvals' },
  { id: 'reports', label: 'Transaction Reports' },
  { id: 'graph', label: 'Graph' },
  { id: 'user_activities', label: 'User Activities' },
  { id: 'invites', label: 'Generate Invitation Code' },
  { id: 'users', label: 'Users' },
  { id: 'vips', label: 'VIP Levels' },
  { id: 'products', label: 'Products' },
  { id: 'basic_store', label: 'Essentials Store' },
  { id: 'notices', label: 'Send Personal Notice' },
  { id: 'content', label: 'Site content' },
  { id: 'telegram', label: 'Telegram Alerts' },
  { id: 'security', label: 'Blocked IPs' },
];

function fmtMoney(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminPreviewModal({
  currentUserEmail,
  users,
  transactions,
  invites,
  activities,
  announcements,
  userActivityLogs,
  tiers,
  catalogProducts,
  basicStoreSettings,
  basicStoreTotal,
  settings,
  onClose,
  onLockAdmin,
  onReviewTransaction,
  onGenerateInvite,
  onToggleInvite,
  onDeleteInvite,
  onToggleBanUser,
  onUnlockUserWallet,
  onAdjustBalance,
  onCreateDemoUser,
  onUpdateTier,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateBasicStoreSettings,
  onAddBasicProduct,
  onUpdateBasicProduct,
  onDeleteBasicProduct,
  onResetBasicProducts,
  onUpdateSettings,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  onSendNotice,
  onNotify,
}: AdminPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('activity');
  const [reportFilter, setReportFilter] = useState<'all' | 'deposit' | 'withdraw' | 'reward'>('all');
  const [graphDays, setGraphDays] = useState<7 | 15 | 30>(7);

  // Essentials Store CRUD state
  const [bsSearch, setBsSearch] = useState('');
  const [bsCategoryFilter, setBsCategoryFilter] = useState<BasicStoreCategory>('All');
  const [bsPage, setBsPage] = useState(1);

  // Invite generation
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // New demo user form
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [balanceInputs, setBalanceInputs] = useState<Record<string, string>>({});

  // Site content form
  const [announcementTitleDraft, setAnnouncementTitleDraft] = useState('Platform Announcement');
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [brandDraft, setBrandDraft] = useState(settings.brandName);
  const [trcDraft, setTrcDraft] = useState(settings.trc20Address);
  const [bepDraft, setBepDraft] = useState(settings.bep20Address);
  const [supportUrlDraft, setSupportUrlDraft] = useState(settings.supportUrl ?? 'https://t.me/Shiba91');
  const [supportLabelDraft, setSupportLabelDraft] = useState(settings.supportLabel ?? 'Telegram Support');
  const [payInstructionsDraft, setPayInstructionsDraft] = useState(settings.paymentInstructions ?? '');
  const [serviceHoursDraft, setServiceHoursDraft] = useState(settings.serviceHours ?? '24 Hours');

  // Personal Notice form (single, double, or multiple users)
  const [noticeTitle, setNoticeTitle] = useState('A Note From DropifyCommerce');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [selectedNoticeEmails, setSelectedNoticeEmails] = useState<string[]>(() =>
    users.slice(0, 1).map((u) => u.email)
  );

  const pendingTxs = useMemo(
    () => transactions.filter((tx) => tx.status === 'pending'),
    [transactions]
  );

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return transactions;
    return transactions.filter((tx) => tx.kind === reportFilter);
  }, [transactions, reportFilter]);

  const [bsItems, setBsItems] = useState<BasicStoreProduct[]>([]);
  const [bsFilteredTotal, setBsFilteredTotal] = useState(basicStoreTotal);
  const [bsTotalPages, setBsTotalPages] = useState(1);
  const [bsLoading, setBsLoading] = useState(false);
  const [bsReloadKey, setBsReloadKey] = useState(0);

  useEffect(() => {
    if (activeTab !== 'basic_store') return;
    let active = true;
    setBsLoading(true);
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        search: bsSearch,
        category: bsCategoryFilter,
        page: String(bsPage),
        pageSize: '10',
      });
      apiFetch<{
        items: BasicStoreProduct[];
        total: number;
        totalPages: number;
        page: number;
      }>(`/api/admin/store-products?${params.toString()}`, { auth: 'admin' })
        .then((res) => {
          if (!active) return;
          setBsItems(res.items);
          setBsFilteredTotal(res.total);
          setBsTotalPages(res.totalPages);
          setBsPage(res.page);
        })
        .catch((err) => {
          if (!active) return;
          onNotify(err instanceof Error ? err.message : 'Unable to load store items.');
        })
        .finally(() => {
          if (active) setBsLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, bsSearch, bsCategoryFilter, bsPage, bsReloadKey, basicStoreTotal]);

  const chartData = useMemo(() => {
    const today = new Date();
    const buckets: Array<{ label: string; deposits: number; withdrawals: number }> = [];
    for (let i = graphDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getMonth() + 1}/${d.getDate()}`;
      const dayDeposits = transactions
        .filter((tx) => {
          const td = new Date(tx.createdAt);
          return (
            tx.kind === 'deposit' &&
            tx.status === 'approved' &&
            td.getFullYear() === d.getFullYear() &&
            td.getMonth() === d.getMonth() &&
            td.getDate() === d.getDate()
          );
        })
        .reduce((acc, tx) => acc + tx.amount, 0);
      const dayWithdrawals = transactions
        .filter((tx) => {
          const td = new Date(tx.createdAt);
          return (
            tx.kind === 'withdraw' &&
            tx.status === 'approved' &&
            td.getFullYear() === d.getFullYear() &&
            td.getMonth() === d.getMonth() &&
            td.getDate() === d.getDate()
          );
        })
        .reduce((acc, tx) => acc + tx.amount, 0);
      buckets.push({ label: key, deposits: dayDeposits, withdrawals: dayWithdrawals });
    }
    const maxVal = Math.max(
      100,
      ...buckets.map((b) => Math.max(b.deposits, b.withdrawals))
    );
    const totalDeposits = buckets.reduce((a, b) => a + b.deposits, 0);
    const totalWithdrawals = buckets.reduce((a, b) => a + b.withdrawals, 0);
    return { buckets, maxVal, totalDeposits, totalWithdrawals };
  }, [transactions, graphDays]);

  const handleExportCsv = () => {
    const header = [
      'ID',
      'User',
      'Type',
      'Amount (USDT)',
      'Protocol',
      'Wallet / Address',
      'Reference',
      'Status',
      'Reason / Note',
      'Created At',
    ];
    const rows = filteredReports.map((tx) => [
      tx.id,
      tx.username,
      tx.kind,
      tx.amount.toFixed(2),
      tx.protocol,
      `"${(tx.targetAddress ?? (tx.protocol === 'TRC-20' ? settings.trc20Address : settings.bep20Address)).replace(/"/g, '""')}"`,
      `"${tx.referenceId.replace(/"/g, '""')}"`,
      tx.status,
      `"${(tx.note ?? `${tx.kind} request`).replace(/"/g, '""')}"`,
      tx.createdAt,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dropifycommerce-transaction-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Transaction report exported.');
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({ logoDataUrl: reader.result });
        onNotify(' brand logo updated locally.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublishContent = (e: FormEvent) => {
    e.preventDefault();
    const rawSupportInput = supportUrlDraft.trim();
    const normalizedSupportUrl = rawSupportInput.startsWith('@')
      ? `https://t.me/${rawSupportInput.slice(1).trim()}`
      : rawSupportInput;
    onUpdateSettings({
      brandName: brandDraft.trim() || 'DropifyCommerce',
      trc20Address: trcDraft.trim() || settings.trc20Address,
      bep20Address: bepDraft.trim() || settings.bep20Address,
      supportUrl: normalizedSupportUrl,
      supportLabel: supportLabelDraft.trim() || 'Telegram Support',
      paymentInstructions: payInstructionsDraft.trim(),
      serviceHours: serviceHoursDraft.trim() || '24 Hours',
    });
    if (announcementDraft.trim()) {
      onPublishAnnouncement({
        title: announcementTitleDraft.trim() || 'Platform Announcement',
        message: announcementDraft.trim(),
      });
      setAnnouncementDraft('');
    } else {
      onNotify('Website settings updated in local preview.');
    }
  };

  const handleCreateUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newEmail.trim()) {
      onNotify('Enter a username and email to create a user.');
      return;
    }
    onCreateDemoUser({
      username: newUsername.trim(),
      email: newEmail.trim().toLowerCase(),
      inviteCode: invites[0]?.code ?? '2026',
    });
    setNewUsername('');
    setNewEmail('');
  };

  const toggleNoticeEmail = (email: string) => {
    setSelectedNoticeEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const handleSendNoticeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedNoticeEmails.length === 0) {
      onNotify('Select at least one user to send a personal notice.');
      return;
    }
    if (!noticeMessage.trim()) {
      onNotify('Write a message before sending the personal notice.');
      return;
    }
    onSendNotice({
      title: noticeTitle.trim() || 'A Note From DropifyCommerce',
      message: noticeMessage.trim(),
      targetEmails: selectedNoticeEmails,
    });
    setNoticeMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/45 backdrop-blur-xs p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-[680px] flex-col overflow-hidden rounded-3xl border border-[#dbe8e8] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#eef4f4] px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#5c7c81] uppercase">
              Authenticated Admin · {currentUserEmail}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08333a] mt-0.5">Admin</h2>
            <p className="text-xs sm:text-sm text-[#6c8a8f] mt-1">
              Changes persist securely to PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin preview"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#4e6f74] hover:text-[#08333a] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Safety Banner matching screenshot */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#cbe6e2] bg-[#f2fbf9] px-4 py-3.5 text-xs sm:text-sm text-[#0b5e63]">
            <ShieldCheck className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5" />
            <span>
              This preview has no privileged access, payment controls, or remote data connection.
            </span>
          </div>

          {/* 3x3 Tabs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ADMIN_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[48px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-semibold leading-tight text-center transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#0b5d63] text-white shadow-sm'
                    : 'bg-white border border-[#e0ecec] text-[#4e6f74] hover:border-[#0f766e] hover:text-[#08333a]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB: ACTIVITY */}
          {activeTab === 'activity' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#08333a]">Activity</h3>
                <span className="text-xs font-mono text-[#6c8a8f]">{activities.length}</span>
              </div>
              <div className="space-y-2.5">
                {activities.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#08333a]">{ev.action}</p>
                      <p className="text-xs text-[#6c8a8f] truncate">
                        {ev.actor} · {ev.detail}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center rounded-full bg-[#e6f7f2] px-3 py-1 text-[11px] font-semibold text-[#0b6a58] tabular-nums">
                      {fmtDate(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: PAYOUT APPROVALS */}
          {activeTab === 'approvals' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#08333a]">Pending Reviews</h3>
                <span className="text-xs font-mono text-[#6c8a8f]">{pendingTxs.length}</span>
              </div>
              {pendingTxs.length === 0 ? (
                <div className="rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-8 text-center text-sm text-[#6c8a8f]">
                  No pending deposits or withdrawals right now.
                </div>
              ) : (
                pendingTxs.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#08333a] capitalize">
                          {tx.kind} · {tx.username}
                        </p>
                        <p className="text-xs text-[#6c8a8f] mt-0.5 font-mono">
                          {tx.protocol} · Ref: {tx.referenceId}
                        </p>
                      </div>
                      <span className="text-base font-extrabold text-[#08333a] tabular-nums">
                        {fmtMoney(tx.amount)} USDT
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onReviewTransaction(tx.id, 'approved')}
                        className="flex-1 h-10 rounded-xl bg-[#0b685e] text-white text-xs font-semibold hover:bg-[#08524a] cursor-pointer"
                      >
                        Approve Entry
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewTransaction(tx.id, 'rejected')}
                        className="flex-1 h-10 rounded-xl border border-[#fecdd3] bg-[#fff1f2] text-[#be123c] text-xs font-semibold hover:bg-[#ffe4e6] cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: TRANSACTION REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'deposit', 'withdraw', 'reward'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReportFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        reportFilter === f
                          ? 'bg-[#0b5d63] text-white'
                          : 'bg-[#f1f7f7] text-[#4e6f74]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dbe8e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0b5159] hover:border-[#0f766e] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#dbe8e8]">
                <table className="w-full text-left text-xs min-w-[620px]">
                  <thead className="bg-[#f4f9f9] text-[#5c7c81]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">User</th>
                      <th className="px-3 py-2.5 font-semibold">Type</th>
                      <th className="px-3 py-2.5 font-semibold">Wallet / Ref</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Amount</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-3 py-2.5 font-semibold">Time</th>
                      <th className="px-3 py-2.5 font-semibold">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef4f4]">
                    {filteredReports.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-[#6c8a8f]">
                          No transaction records match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredReports.map((tx) => {
                        const walletOrRef =
                          tx.targetAddress ||
                          (tx.referenceId && tx.referenceId !== 'Not submitted'
                            ? tx.referenceId
                            : tx.protocol === 'TRC-20'
                              ? settings.trc20Address
                              : settings.bep20Address);
                        const reason =
                          tx.note ||
                          (tx.kind === 'deposit'
                            ? `Deposit via ${tx.protocol}`
                            : tx.kind === 'withdraw'
                              ? `Withdrawal to ${tx.protocol} wallet`
                              : 'Task reward payment request');
                        return (
                          <tr key={tx.id} className="bg-white align-top">
                            <td className="px-3 py-2.5 font-medium text-[#08333a] whitespace-nowrap">
                              {tx.username}
                            </td>
                            <td className="px-3 py-2.5 capitalize text-[#4e6f74] whitespace-nowrap">
                              {tx.kind} · {tx.protocol}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#4e6f74] max-w-[140px] truncate" title={walletOrRef}>
                              {walletOrRef}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#08333a] tabular-nums whitespace-nowrap">
                              {fmtMoney(tx.amount)}
                            </td>
                            <td className="px-3 py-2.5 capitalize font-semibold whitespace-nowrap">
                              <span
                                className={
                                  tx.status === 'approved'
                                    ? 'text-[#047857]'
                                    : tx.status === 'rejected'
                                      ? 'text-[#be123c]'
                                      : 'text-[#b45309]'
                                }
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-[#6c8a8f] whitespace-nowrap tabular-nums">
                              {fmtDate(tx.createdAt)}
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-[#4e6f74] max-w-[150px]">
                              {reason}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: GRAPH */}
          {activeTab === 'graph' && (
            <div className="rounded-2xl border border-[#dbe8e8] bg-white p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#08333a]">
                    Deposits and withdrawals
                  </h3>
                  <p className="text-[11px] text-[#6c8a8f] mt-0.5">
                    Approved entries over the last {graphDays} days
                  </p>
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-[#6c8a8f]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0f8c82]" />
                      Deposits
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#f0b429]" />
                      Withdrawals
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {([7, 15, 30] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setGraphDays(days)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        graphDays === days
                          ? 'bg-[#0b5d63] text-white'
                          : 'bg-white border border-[#dbe8e8] text-[#5c7c81]'
                      }`}
                    >
                      {days} days
                    </button>
                  ))}
                </div>
              </div>

              {/* Clean SVG Bar Chart */}
              <div className="h-44 flex items-end justify-between gap-1.5 pt-4 border-b border-[#eef4f4]">
                {chartData.buckets.map((b, idx) => {
                  const depH = Math.max(4, Math.round((b.deposits / chartData.maxVal) * 140));
                  const witH = Math.max(4, Math.round((b.withdrawals / chartData.maxVal) * 140));
                  const showLabel =
                    graphDays === 7 || idx % (graphDays === 15 ? 2 : 5) === 0 || idx === chartData.buckets.length - 1;
                  return (
                    <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                      <div className="w-full flex items-end justify-center gap-1 h-[144px]">
                        <div
                          title={`Deposits ${b.label}: ${fmtMoney(b.deposits)} USDT`}
                          style={{ height: `${depH}px` }}
                          className="w-2 sm:w-3 rounded-t-sm bg-[#0f8c82] transition-all"
                        />
                        <div
                          title={`Withdrawals ${b.label}: ${fmtMoney(b.withdrawals)} USDT`}
                          style={{ height: `${witH}px` }}
                          className="w-2 sm:w-3 rounded-t-sm bg-[#f0b429] transition-all"
                        />
                      </div>
                      <span className="text-[10px] text-[#6c8a8f] tabular-nums h-4">
                        {showLabel ? b.label : ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-4">
                  <p className="text-xs text-[#6c8a8f]">Total deposits</p>
                  <p className="text-xl font-extrabold text-[#08333a] mt-1 tabular-nums">
                    {fmtMoney(chartData.totalDeposits)} USDT
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-4">
                  <p className="text-xs text-[#6c8a8f]">Total withdrawals</p>
                  <p className="text-xl font-extrabold text-[#08333a] mt-1 tabular-nums">
                    {fmtMoney(chartData.totalWithdrawals)} USDT
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: USER ACTIVITIES */}
          {activeTab === 'user_activities' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#08333a]">User Activities</h3>
                  <p className="text-xs text-[#6c8a8f]">
                    Sign up, login, and logout records (passwords and real IP addresses are not collected).
                  </p>
                </div>
                <span className="text-xs font-mono text-[#6c8a8f]">{userActivityLogs.length}</span>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-[#dbe8e8]">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="bg-[#f4f9f9] text-[#5c7c81]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Event</th>
                      <th className="px-3 py-2.5 font-semibold">User</th>
                      <th className="px-3 py-2.5 font-semibold">Email</th>
                      <th className="px-3 py-2.5 font-semibold">Invite Code</th>
                      <th className="px-3 py-2.5 font-semibold">Session</th>
                      <th className="px-3 py-2.5 font-semibold">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef4f4]">
                    {userActivityLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#6c8a8f]">
                          No signup, login, or logout events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      userActivityLogs.map((row) => (
                        <tr key={row.id} className="bg-white">
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                row.eventType === 'signup'
                                  ? 'bg-[#e6f7f2] text-[#047857]'
                                  : row.eventType === 'login'
                                    ? 'bg-[#e5f1f6] text-[#1c5f7a]'
                                    : 'bg-[#f1f5f9] text-[#475569]'
                              }`}
                            >
                              {row.eventType}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-[#08333a] whitespace-nowrap">
                            {row.username}
                          </td>
                          <td className="px-3 py-2.5 text-[#4e6f74] whitespace-nowrap">{row.email}</td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[#0b5159] whitespace-nowrap">
                            {row.inviteCode || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-[#6c8a8f] whitespace-nowrap">
                            {row.sessionLabel}
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-[#6c8a8f] whitespace-nowrap tabular-nums">
                            {fmtDate(row.timestamp)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: GENERATE INVITATION CODE */}
          {activeTab === 'invites' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#08333a]">
                      Generate Invitation Code
                    </h3>
                    <p className="text-xs text-[#6c8a8f]">
                      Each generated code is single-use only in local preview registration.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGenerateInvite(1)}
                    className="h-10 px-4 rounded-xl btn-teal-primary text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Generate Code</span>
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#5c7c81]">
                  <span>Total: {invites.length}</span>
                  <span>·</span>
                  <span className="text-[#047857] font-semibold">
                    Available: {invites.filter((i) => i.active && i.uses < i.maxUses).length}
                  </span>
                  <span>·</span>
                  <span className="text-[#b45309] font-semibold">
                    Used: {invites.filter((i) => i.uses >= i.maxUses).length}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {invites.map((item) => {
                  const isUsed = item.uses >= item.maxUses;
                  return (
                    <div
                      key={item.code}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ebf2f2] bg-white px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-mono text-sm font-bold text-[#08333a]">{item.code}</p>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isUsed
                                ? 'bg-[#fef3c7] text-[#92400e]'
                                : item.active
                                  ? 'bg-[#d1fae5] text-[#065f46]'
                                  : 'bg-[#f1f5f9] text-[#475569]'
                            }`}
                          >
                            {isUsed ? 'Used' : item.active ? 'Available' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-[#6c8a8f] tabular-nums mt-0.5">
                          Uses: {item.uses}/{item.maxUses}
                          {item.usedBy ? ` · Used by ${item.usedBy}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(item.code).catch(() => undefined);
                            setCopiedCode(item.code);
                            onNotify(`Copied invite code ${item.code}.`);
                            setTimeout(() => setCopiedCode(null), 1500);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6f6f4] text-[#0f766e] cursor-pointer"
                          aria-label="Copy code"
                        >
                          {copiedCode === item.code ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {!isUsed && (
                          <button
                            type="button"
                            onClick={() => onToggleInvite(item.code)}
                            className="rounded-lg border border-[#dbe8e8] px-2.5 py-1.5 text-xs font-semibold text-[#4e6f74] cursor-pointer"
                          >
                            {item.active ? 'Pause' : 'Enable'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteInvite(item.code)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff1f2] text-[#be123c] cursor-pointer"
                          aria-label="Delete code"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: USERS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#08333a]">Users</h3>
                <span className="text-xs font-mono text-[#6c8a8f]">{users.length}</span>
              </div>

              <div className="space-y-2.5">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#08333a] truncate">{u.email}</p>
                        <p className="text-xs text-[#6c8a8f]">
                          {u.username} · Balance:{' '}
                          <span className="font-mono font-semibold text-[#08333a]">
                            {fmtMoney(u.balance)} USDT
                          </span>
                          {(u.lockedOrderBalance ?? 0) > 0 && (
                            <span>
                              {' '}· Held:{' '}
                              <span className="font-mono font-semibold text-[#92400e]">
                                {fmtMoney(u.lockedOrderBalance ?? 0)} USDT
                              </span>
                            </span>
                          )}
                          {(u.pendingBalance ?? 0) > 0 && (
                            <span>
                              {' '}· Pending:{' '}
                              <span className="font-mono font-semibold text-[#0b7a6f]">
                                +{fmtMoney(u.pendingBalance ?? 0)} USDT
                              </span>
                            </span>
                          )}
                          {u.banned ? ' · Paused' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {u.withdrawalWallet?.locked && (
                          <button
                            type="button"
                            onClick={() => onUnlockUserWallet(u.id)}
                            className={`rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer ${
                              u.withdrawalWallet.changeRequested
                                ? 'border-[#f5dfa6] bg-[#fff9eb] text-[#92400e]'
                                : 'border-[#dbe8e8] bg-white text-[#0b5159]'
                            }`}
                          >
                            {u.withdrawalWallet.changeRequested ? 'Approve Wallet Unlock' : 'Unlock Wallet'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleBanUser(u.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer shrink-0 ${
                            u.banned
                              ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]'
                              : 'border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#fecdd3] hover:text-[#be123c]'
                          }`}
                        >
                          {u.banned ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="any"
                        placeholder="Adjust balance (e.g. 100 or -50)"
                        value={balanceInputs[u.id] ?? ''}
                        onChange={(e) =>
                          setBalanceInputs((prev) => ({ ...prev, [u.id]: e.target.value }))
                        }
                        className="flex-1 h-9 rounded-lg border border-[#dbe8e8] bg-white px-3 text-xs font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const delta = Number(balanceInputs[u.id]);
                          if (!Number.isFinite(delta) || delta === 0) return;
                          onAdjustBalance(u.id, delta);
                          setBalanceInputs((prev) => ({ ...prev, [u.id]: '' }));
                        }}
                        className="h-9 px-3 rounded-lg bg-[#0b5d63] text-white text-xs font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateUserSubmit}
                className="rounded-2xl border border-[#dbe8e8] bg-white p-4 space-y-3"
              >
                <p className="text-sm font-bold text-[#08333a]">Create User Account</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Username"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="h-10 rounded-xl border border-[#dbe8e8] px-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-10 rounded-xl border border-[#dbe8e8] px-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl btn-teal-primary text-white text-xs font-semibold cursor-pointer"
                >
                  Add User
                </button>
              </form>
            </div>
          )}

          {/* TAB: VIP LEVELS CRUD */}
          {activeTab === 'vips' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-[#08333a]">VIP Levels Management</h3>
                <p className="text-xs text-[#6c8a8f]">
                  Configure tier names, minimum balance thresholds, daily order limits, and commission rates. Changes reflect immediately everywhere.
                </p>
              </div>
              <div className="space-y-3">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#0b5159]">{tier.id}</span>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#4e6f74] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tier.enabled !== false}
                          onChange={(e) => onUpdateTier(tier.id, { enabled: e.target.checked })}
                          className="h-4 w-4 accent-[#0f766e]"
                        />
                        Enabled
                      </label>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-[#e3eeee] bg-white p-2.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl overflow-hidden ${tier.accentBg} ${tier.accentText}`}
                      >
                        {tier.iconDataUrl ? (
                          <img
                            src={tier.iconDataUrl}
                            alt={`${tier.name} icon`}
                            className="h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <span className="text-[10px] font-extrabold uppercase tracking-tight">
                            {tier.id.replace('VIP ', 'V')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#cde7e3] bg-[#edf8f6] px-3 py-1.5 text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer">
                          <span>{tier.iconDataUrl ? 'Replace Icon' : 'Upload Icon'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateTier(tier.id, { iconDataUrl: reader.result });
                                  onNotify(`${tier.id} icon updated.`);
                                }
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {tier.iconDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTier(tier.id, { iconDataUrl: null });
                              onNotify(`${tier.id} icon reset to default.`);
                            }}
                            className="rounded-lg border border-[#fecaca] bg-[#fff1f2] px-2.5 py-1.5 text-[11px] font-semibold text-[#be123c] hover:bg-[#ffe4e6] cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">Display Name</label>
                        <input
                          type="text"
                          value={tier.name}
                          onChange={(e) => onUpdateTier(tier.id, { name: e.target.value })}
                          className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">Range Label</label>
                        <input
                          type="text"
                          value={tier.rangeLabel}
                          onChange={(e) => onUpdateTier(tier.id, { rangeLabel: e.target.value })}
                          className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">Min Balance (USDT)</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={tier.minBalance}
                          onChange={(e) =>
                            onUpdateTier(tier.id, { minBalance: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">Rate (%)</label>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={tier.ratePercent}
                            onChange={(e) =>
                              onUpdateTier(tier.id, { ratePercent: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">Max Orders</label>
                          <input
                            type="number"
                            inputMode="numeric"
                            value={tier.maxOrders ?? 25}
                            onChange={(e) =>
                              onUpdateTier(tier.id, { maxOrders: Math.max(1, Number(e.target.value) || 25) })
                            }
                            className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS CATALOG CRUD */}
          {activeTab === 'products' && (
            <VipProductsEditor
              tiers={tiers}
              catalogProducts={catalogProducts}
              onAddProduct={onAddProduct}
              onUpdateProduct={onUpdateProduct}
              onDeleteProduct={onDeleteProduct}
              onNotify={onNotify}
            />
          )}

          {/* TAB: ESSENTIALS STORE (BASIC) FULL MANAGEMENT */}
          {activeTab === 'basic_store' && (() => {
            return (
              <div className="space-y-5">
                {/* Store Settings Card */}
                <div className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#08333a]">
                        Essentials Store Settings
                      </h3>
                      <p className="text-xs text-[#6c8a8f]">
                        Customize the store name, badge, icon, gift rule, wallet address, QR code, and payment steps.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#4e6f74] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={basicStoreSettings.enabled !== false}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ enabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#0f766e]"
                      />
                      Enabled
                    </label>
                  </div>

                  {/* Store Icon Upload */}
                  <div className="flex items-center gap-3 rounded-xl border border-[#e3eeee] bg-white p-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-[#e7f8f1] text-[#0b7a6f] font-extrabold text-xs">
                      {basicStoreSettings.iconDataUrl ? (
                        <img
                          src={basicStoreSettings.iconDataUrl}
                          alt="Store icon preview"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span>ICON</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#cde7e3] bg-[#edf8f6] px-3 py-1.5 text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{basicStoreSettings.iconDataUrl ? 'Replace Icon' : 'Upload Icon'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                onUpdateBasicStoreSettings({ iconDataUrl: reader.result });
                                onNotify('Essentials Store icon updated.');
                              }
                            };
                            reader.readAsDataURL(file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {basicStoreSettings.iconDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateBasicStoreSettings({ iconDataUrl: null });
                            onNotify('Essentials Store icon reset to default.');
                          }}
                          className="rounded-lg border border-[#fecaca] bg-[#fff1f2] px-2.5 py-1.5 text-[11px] font-semibold text-[#be123c] hover:bg-[#ffe4e6] cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Store Text Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Store Name
                      </label>
                      <input
                        type="text"
                        value={basicStoreSettings.storeName}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ storeName: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={basicStoreSettings.badgeLabel}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ badgeLabel: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={basicStoreSettings.subtitle}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ subtitle: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Promo Title
                      </label>
                      <input
                        type="text"
                        value={basicStoreSettings.promoTitle}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ promoTitle: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Free Gift Threshold (items)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={basicStoreSettings.giftThreshold}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({
                            giftThreshold: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                          })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Store Wallet & QR */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-[#e3eeee]">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Store TRC-20 Address (leave blank to use site default)
                      </label>
                      <input
                        type="text"
                        value={basicStoreSettings.trc20Address}
                        placeholder={settings.trc20Address}
                        onChange={(e) =>
                          onUpdateBasicStoreSettings({ trc20Address: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2.5 font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                        Store TRC-20 QR Image
                      </label>
                      <div className="flex items-center gap-2">
                        {basicStoreSettings.trc20QrDataUrl && (
                          <img
                            src={basicStoreSettings.trc20QrDataUrl}
                            alt="Store QR preview"
                            className="h-9 w-9 rounded-lg border border-[#dbe8e8] bg-white object-contain p-0.5 shrink-0"
                          />
                        )}
                        <label className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#cde7e3] bg-[#edf8f6] px-3 text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{basicStoreSettings.trc20QrDataUrl ? 'Replace QR' : 'Upload QR'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateBasicStoreSettings({ trc20QrDataUrl: reader.result });
                                  onNotify('Essentials Store QR image updated.');
                                }
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {basicStoreSettings.trc20QrDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateBasicStoreSettings({ trc20QrDataUrl: null });
                              onNotify('Essentials Store QR reset to default.');
                            }}
                            className="h-9 rounded-lg border border-[#fecaca] bg-[#fff1f2] px-2.5 text-[11px] font-semibold text-[#be123c] hover:bg-[#ffe4e6] cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Payment Procedure */}
                  <div className="text-xs">
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-1">
                      Payment Procedure (one step per line)
                    </label>
                    <textarea
                      rows={4}
                      value={basicStoreSettings.paymentProcedure}
                      onChange={(e) =>
                        onUpdateBasicStoreSettings({ paymentProcedure: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#dbe8e8] bg-white p-2.5 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Products CRUD Card */}
                <StoreProductsEditor
                  items={bsItems}
                  basicStoreTotal={basicStoreTotal}
                  bsFilteredTotal={bsFilteredTotal}
                  bsTotalPages={bsTotalPages}
                  bsPage={bsPage}
                  bsSearch={bsSearch}
                  bsCategoryFilter={bsCategoryFilter}
                  bsLoading={bsLoading}
                  onSearchChange={(v) => {
                    setBsSearch(v);
                    setBsPage(1);
                  }}
                  onCategoryChange={(c) => {
                    setBsCategoryFilter(c);
                    setBsPage(1);
                  }}
                  onPageChange={(p) => setBsPage(p)}
                  onReload={() => setBsReloadKey((k) => k + 1)}
                  onAddBasicProduct={(item) => {
                    onAddBasicProduct(item);
                    setBsPage(1);
                    window.setTimeout(() => setBsReloadKey((k) => k + 1), 350);
                  }}
                  onUpdateBasicProduct={(itemId, patch) => {
                    onUpdateBasicProduct(itemId, patch);
                    window.setTimeout(() => setBsReloadKey((k) => k + 1), 300);
                  }}
                  onDeleteBasicProduct={(itemId) => {
                    onDeleteBasicProduct(itemId);
                    setBsItems((prev) => prev.filter((row) => row.id !== itemId));
                    window.setTimeout(() => setBsReloadKey((k) => k + 1), 300);
                  }}
                  onResetBasicProducts={() => {
                    onResetBasicProducts();
                    setBsPage(1);
                    window.setTimeout(() => setBsReloadKey((k) => k + 1), 350);
                  }}
                  onNotify={onNotify}
                />
              </div>
            );
          })()}

          {/* TAB: SITE CONTENT */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <form onSubmit={handlePublishContent} className="space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-[#08333a]">Publish announcement</h3>
                  <p className="text-xs text-[#6c8a8f]">
                    Text shown on the home screen for every visitor in this preview.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                    Announcement title
                  </label>
                  <input
                    type="text"
                    value={announcementTitleDraft}
                    onChange={(e) => setAnnouncementTitleDraft(e.target.value)}
                    placeholder="e.g. Scheduled Maintenance Notice"
                    className="w-full h-10 rounded-xl border border-[#dbe8e8] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none mb-3"
                  />
                  <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                    Announcement message
                  </label>
                  <textarea
                    rows={3}
                    value={announcementDraft}
                    onChange={(e) => setAnnouncementDraft(e.target.value)}
                    placeholder="Write an announcement to publish on Home and Message Center..."
                    className="w-full rounded-2xl border border-[#dbe8e8] p-3.5 text-sm font-medium text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                      Brand name
                    </label>
                    <input
                      type="text"
                      value={brandDraft}
                      onChange={(e) => setBrandDraft(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] px-3 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#4e6f74]">Logo image</p>
                      <p className="text-[11px] text-[#6c8a8f]">Replace the workspace logo.</p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#dbe8e8] bg-white px-3.5 py-2 text-xs font-semibold text-[#0b5d63] hover:border-[#0f766e] cursor-pointer whitespace-nowrap">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload image</span>
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] p-3 space-y-2.5">
                    <label className="block text-xs font-bold text-[#08333a]">
                      Deposit TRC-20 Address (Admin Only)
                    </label>
                    <input
                      type="text"
                      value={trcDraft}
                      onChange={(e) => setTrcDraft(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-white px-3 text-xs font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                    <div className="flex items-center gap-3">
                      {settings.trc20QrDataUrl && (
                        <img
                          src={settings.trc20QrDataUrl}
                          alt="Current TRC-20 QR"
                          className="h-14 w-14 rounded-lg border border-[#dbe8e8] object-contain bg-white shrink-0"
                        />
                      )}
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#dbe8e8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0b5d63] cursor-pointer hover:border-[#0f766e]">
                          <Upload className="h-3 w-3" />
                          <span>{settings.trc20QrDataUrl ? 'Replace TRC-20 QR' : 'Upload TRC-20 QR'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateSettings({ trc20QrDataUrl: reader.result });
                                  onNotify('TRC-20 deposit QR updated.');
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                        {settings.trc20QrDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSettings({ trc20QrDataUrl: null });
                              onNotify('TRC-20 deposit QR removed.');
                            }}
                            className="rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-2.5 py-1.5 text-[11px] font-semibold text-[#be123c] cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] p-3 space-y-2.5">
                    <label className="block text-xs font-bold text-[#08333a]">
                      Deposit BEP-20 Address (Admin Only)
                    </label>
                    <input
                      type="text"
                      value={bepDraft}
                      onChange={(e) => setBepDraft(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] bg-white px-3 text-xs font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                    <div className="flex items-center gap-3">
                      {settings.bep20QrDataUrl && (
                        <img
                          src={settings.bep20QrDataUrl}
                          alt="Current BEP-20 QR"
                          className="h-14 w-14 rounded-lg border border-[#dbe8e8] object-contain bg-white shrink-0"
                        />
                      )}
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#dbe8e8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0b5d63] cursor-pointer hover:border-[#0f766e]">
                          <Upload className="h-3 w-3" />
                          <span>{settings.bep20QrDataUrl ? 'Replace BEP-20 QR' : 'Upload BEP-20 QR'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateSettings({ bep20QrDataUrl: reader.result });
                                  onNotify('BEP-20 deposit QR updated.');
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                        {settings.bep20QrDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSettings({ bep20QrDataUrl: null });
                              onNotify('BEP-20 deposit QR removed.');
                            }}
                            className="rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-2.5 py-1.5 text-[11px] font-semibold text-[#be123c] cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                      Telegram / Support Link (e.g. https://t.me/Shiba91 or @username)
                    </label>
                    <input
                      type="text"
                      value={supportUrlDraft}
                      onChange={(e) => setSupportUrlDraft(e.target.value)}
                      placeholder="https://t.me/Shiba91"
                      className="w-full h-10 rounded-xl border border-[#dbe8e8] px-3 text-xs font-mono text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                        Support Label
                      </label>
                      <input
                        type="text"
                        value={supportLabelDraft}
                        onChange={(e) => setSupportLabelDraft(e.target.value)}
                        className="w-full h-10 rounded-xl border border-[#dbe8e8] px-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                        Service Hours
                      </label>
                      <input
                        type="text"
                        value={serviceHoursDraft}
                        onChange={(e) => setServiceHoursDraft(e.target.value)}
                        className="w-full h-10 rounded-xl border border-[#dbe8e8] px-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4e6f74] mb-1.5">
                    Payment Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={payInstructionsDraft}
                    onChange={(e) => setPayInstructionsDraft(e.target.value)}
                    className="w-full rounded-xl border border-[#dbe8e8] p-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl btn-teal-primary text-white text-sm font-bold cursor-pointer"
                >
                  Save Settings &amp; Publish Announcement
                </button>
              </form>

              {/* Published Announcements History */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-[#08333a]">Published Announcements</h4>
                  <span className="text-xs font-mono text-[#6c8a8f]">{announcements.length}</span>
                </div>
                {announcements.length === 0 ? (
                  <p className="text-xs text-[#6c8a8f] rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-4 text-center">
                    No announcements published yet.
                  </p>
                ) : (
                  announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#08333a]">{ann.title}</p>
                        <p className="text-xs text-[#4e6f74] mt-0.5 leading-relaxed">
                          {ann.message}
                        </p>
                        <p className="text-[10px] font-mono text-[#6c8a8f] mt-1">
                          {fmtDate(ann.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnouncement(ann.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff1f2] text-[#be123c] cursor-pointer"
                        aria-label="Delete announcement"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* End Published Announcements History */}
            </div>
          )}

          {/* TAB: SEND PERSONAL NOTICE */}
          {activeTab === 'notices' && (
            <form onSubmit={handleSendNoticeSubmit} className="space-y-4">
              <div className="rounded-2xl bg-[#07262b] p-5 text-white space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-white">Send Personal Notice</h3>
                  <p className="text-xs text-[#97bec3] mt-0.5">
                    Select a single, double, or multiple users. Sent notices appear immediately in
                    their Announcements section and notification bell.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#97bec3]">
                      Recipients ({selectedNoticeEmails.length} selected)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedNoticeEmails(users.map((u) => u.email))}
                        className="rounded-lg bg-[#0e363d] border border-[#1f535b] px-2.5 py-1 text-[11px] font-semibold text-[#5de6d3] hover:bg-[#13464f] cursor-pointer"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedNoticeEmails([])}
                        className="rounded-lg bg-[#0e363d] border border-[#1f535b] px-2.5 py-1 text-[11px] font-semibold text-[#97bec3] hover:bg-[#13464f] cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {users.map((u) => {
                      const checked = selectedNoticeEmails.includes(u.email);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                            checked
                              ? 'border-[#14b8a6] bg-[#0e3d44] text-white'
                              : 'border-[#1f535b] bg-[#0b3036] text-[#c7dfe2]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleNoticeEmail(u.email)}
                            className="h-4 w-4 accent-[#14b8a6] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{u.username}</p>
                            <p className="text-[10px] text-[#97bec3] truncate">{u.email}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#97bec3] mb-1.5">
                    Notice title
                  </label>
                  <input
                    type="text"
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#0b3036] border border-[#1f535b] px-3.5 text-sm font-semibold text-white placeholder:text-[#668f94] focus:outline-none focus:border-[#14b8a6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#97bec3] mb-1.5">
                    Customized message
                  </label>
                  <textarea
                    rows={4}
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    placeholder="Write a personalized notice for the selected users..."
                    className="w-full rounded-xl bg-[#0b3036] border border-[#1f535b] p-3.5 text-sm text-white placeholder:text-[#668f94] focus:outline-none focus:border-[#14b8a6]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl btn-teal-primary text-white text-sm font-bold cursor-pointer"
                >
                  Send Personal Notice to {selectedNoticeEmails.length}{' '}
                  {selectedNoticeEmails.length === 1 ? 'User' : 'Users'}
                </button>
              </div>
            </form>
          )}

          {/* TAB: TELEGRAM ALERTS */}
          {activeTab === 'telegram' && <AdminTelegramPanel onNotify={onNotify} />}

          {/* TAB: BLOCKED IPS */}
          {activeTab === 'security' && <AdminBlockedIpsPanel onNotify={onNotify} />}
        </div>

        {/* Bottom Close + Lock Admin bar */}
        <div className="border-t border-[#eef4f4] bg-white px-6 py-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onLockAdmin}
            className="h-12 px-4 rounded-2xl border border-[#fecaca] bg-[#fff1f2] text-[#be123c] text-xs sm:text-sm font-bold cursor-pointer hover:bg-[#ffe4e6] whitespace-nowrap"
          >
            Lock Admin
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 rounded-2xl btn-teal-primary text-white text-sm font-bold cursor-pointer"
          >
            Close Admin
          </button>
        </div>
      </div>
    </div>
  );
}
