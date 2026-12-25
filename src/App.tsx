import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardList,
  Headphones,
  Home,
  LayoutGrid,
  Moon,
  Sun,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActivityEvent,
  AnnouncementEntry,
  AppTab,
  BasicStoreProduct,
  BasicStoreSettings,
  CatalogItem,
  InviteCodeEntry,
  LanguageCode,
  OrderRecord,
  PersonalNotice,
  ProtocolType,
  SiteSettings,
  TierLevel,
  TierSpec,
  Transaction,
  User,
  UserActivityLog,
} from './types';
import {
  INITIAL_CATALOG_PRODUCTS,
  INITIAL_SETTINGS,
  TIER_SPECS,
} from './data/seed';
import { INITIAL_BASIC_STORE_SETTINGS } from './data/basicStoreCatalog';
import { getTranslations, LANGUAGES } from './data/translations';
import { DropifyLogo } from './components/IconsAndVisuals';
import { AuthViews } from './components/AuthViews';
import {
  AccountView,
  DepositView,
  HomeView,
  RecordView,
  ServiceView,
  WithdrawView,
} from './components/WorkspaceViews';
import { AdminPreviewModal } from './components/AdminPreviewModal';
import { AdminPasscodeModal } from './components/AdminPasscodeModal';
import { FloatingSupportButton } from './components/FloatingSupportButton';
import { HowEarningsView } from './components/HowEarningsView';
import { TaskRunnerView } from './components/TaskRunnerView';
import { BasicStoreView } from './components/BasicStoreView';
import {
  ApiError,
  apiFetch,
  getAdminToken,
  setAdminToken,
  setMemberToken,
} from './lib/api';
import {
  isSoundEnabled,
  playClickSound,
  playNoticeSound,
  playSuccessSound,
  setSoundEnabled,
} from './utils/sound';

const THEME_KEY = 'dropifycommerce_theme';
const SUPPORT_BTN_KEY = 'dropifycommerce_show_support';
const LANG_KEY = 'dropifycommerce_lang';

interface BootstrapPayload {
  settings: SiteSettings;
  basicStoreSettings: BasicStoreSettings;
  basicStoreCount: number;
  tiers: TierSpec[];
  catalogProducts: Record<TierSpec['id'], CatalogItem[]>;
  announcements: AnnouncementEntry[];
}

interface WorkspacePayload extends BootstrapPayload {
  user: User;
  transactions: Transaction[];
  orders: OrderRecord[];
  approvedWithdrawals: Transaction[];
  notices: PersonalNotice[];
  activities: ActivityEvent[];
  teamUsers: User[];
}

interface AdminOverviewPayload {
  users: User[];
  transactions: Transaction[];
  invites: InviteCodeEntry[];
  activities: ActivityEvent[];
  announcements: AnnouncementEntry[];
  userActivityLogs: UserActivityLog[];
  tiers: TierSpec[];
  catalogProducts: Record<TierSpec['id'], CatalogItem[]>;
  settings: SiteSettings;
  basicStoreSettings: BasicStoreSettings;
  basicStoreCount: number;
}

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY) as LanguageCode | null;
      return saved && LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  // Public config loaded from PostgreSQL
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [basicStoreSettings, setBasicStoreSettings] = useState<BasicStoreSettings>(
    INITIAL_BASIC_STORE_SETTINGS
  );
  const [basicStoreCount, setBasicStoreCount] = useState<number>(1080);
  const [tiers, setTiers] = useState<TierSpec[]>(TIER_SPECS);
  const [catalogProducts, setCatalogProducts] =
    useState<Record<TierSpec['id'], CatalogItem[]>>(INITIAL_CATALOG_PRODUCTS);
  const [announcements, setAnnouncements] = useState<AnnouncementEntry[]>([]);

  // Authenticated member workspace (in-memory bearer session)
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [approvedWithdrawals, setApprovedWithdrawals] = useState<Transaction[]>([]);
  const [userNotices, setUserNotices] = useState<PersonalNotice[]>([]);
  const [memberActivities, setMemberActivities] = useState<ActivityEvent[]>([]);
  const [teamUsers, setTeamUsers] = useState<User[]>([]);

  // Authenticated admin panel state
  const [adminUnlockOpen, setAdminUnlockOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminData, setAdminData] = useState<AdminOverviewPayload | null>(null);

  // Navigation & UI state
  const [tab, setTab] = useState<AppTab>('home');
  const [recordSubTab, setRecordSubTab] = useState<'deposit' | 'withdraw' | 'incomplete' | 'order'>(
    'deposit'
  );
  const [menuInitialTier, setMenuInitialTier] = useState<TierLevel>('All');
  const [accountInitialDrawer, setAccountInitialDrawer] = useState<
    'none' | 'teams' | 'invite' | 'profile' | 'settings'
  >('none');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [noticeTab, setNoticeTab] = useState<'announcement' | 'notification' | 'activity'>(
    'notification'
  );
  const [toast, setToast] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [showFloatingSupport, setShowFloatingSupport] = useState<boolean>(true);

  const langRef = useRef<HTMLDivElement | null>(null);
  const debounceRefs = useRef<Record<string, number>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const applyBootstrap = (data: BootstrapPayload) => {
    setSettings(data.settings);
    setBasicStoreSettings(data.basicStoreSettings);
    setBasicStoreCount(data.basicStoreCount);
    setTiers(data.tiers);
    setCatalogProducts(data.catalogProducts);
    setAnnouncements(data.announcements);
  };

  const applyWorkspace = (ws: WorkspacePayload) => {
    applyBootstrap(ws);
    setActiveUser(ws.user);
    setUserTransactions(ws.transactions);
    setUserOrders(ws.orders);
    setApprovedWithdrawals(ws.approvedWithdrawals);
    setUserNotices(ws.notices);
    setMemberActivities(ws.activities);
    setTeamUsers(ws.teamUsers);
  };

  const applyAdminOverview = (overview: AdminOverviewPayload) => {
    setAdminData(overview);
    setSettings(overview.settings);
    setBasicStoreSettings(overview.basicStoreSettings);
    setBasicStoreCount(overview.basicStoreCount);
    setTiers(overview.tiers);
    setCatalogProducts(overview.catalogProducts);
    setAnnouncements(overview.announcements);
    if (activeUser) {
      const updatedSelf = overview.users.find((u) => u.id === activeUser.id);
      if (updatedSelf) setActiveUser(updatedSelf);
    }
  };

  const handleMemberError = (err: unknown, fallback = 'Action failed.'): string => {
    if (err instanceof ApiError && err.status === 401) {
      setMemberToken(null);
      setActiveUser(null);
      setTab('home');
    }
    const msg = err instanceof Error ? err.message : fallback;
    showToast(msg);
    return msg;
  };

  const handleAdminError = (err: unknown, fallback = 'Admin action failed.') => {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      setAdminToken(null);
      setAdminOpen(false);
      setAdminData(null);
      setAdminUnlockOpen(true);
    }
    showToast(err instanceof Error ? err.message : fallback);
  };

  const refreshMemberWorkspace = async () => {
    try {
      const ws = await apiFetch<WorkspacePayload>('/api/me/workspace', { auth: 'member' });
      applyWorkspace(ws);
    } catch (err) {
      handleMemberError(err, 'Unable to refresh account data.');
    }
  };

  const loadAdminOverview = async () => {
    const overview = await apiFetch<AdminOverviewPayload>('/api/admin/overview', {
      auth: 'admin',
    });
    applyAdminOverview(overview);
  };

  // Load initial public config from backend PostgreSQL
  useEffect(() => {
    let active = true;
    apiFetch<BootstrapPayload>('/api/bootstrap')
      .then((data) => {
        if (active) applyBootstrap(data);
      })
      .catch((err) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Unable to connect to server.');
        }
      })
      .finally(() => {
        if (active) setBootLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleFloatingSupport = (nextVal?: boolean) => {
    setShowFloatingSupport((prev) => (typeof nextVal === 'boolean' ? nextVal : !prev));
  };

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const toggleSound = () => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) {
        setTimeout(() => playSuccessSound(), 20);
      }
      return next;
    });
  };

  useEffect(() => {
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, a, [role="button"], label');
      if (interactive && !(interactive as HTMLButtonElement).disabled) {
        playClickSound();
      }
    };
    document.addEventListener('click', onGlobalClick, true);
    return () => document.removeEventListener('click', onGlobalClick, true);
  }, []);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.dir = meta?.dir ?? 'ltr';
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const t = useMemo(() => getTranslations(lang), [lang]);
  const currentLang = useMemo(
    () => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0],
    [lang]
  );

  const unreadCount = useMemo(
    () => userNotices.filter((n) => !n.read).length,
    [userNotices]
  );

  // Utility to debounce frequent keystroke updates to PATCH endpoints
  const schedulePatch = (key: string, fn: () => void, delayMs = 350) => {
    const existing = debounceRefs.current[key];
    if (existing) window.clearTimeout(existing);
    debounceRefs.current[key] = window.setTimeout(fn, delayMs);
  };

  /* ---------------------------------------------------------------------- */
  /* Auth Handlers                                                          */
  /* ---------------------------------------------------------------------- */
  const handleLogin = async (payload: {
    identifier: string;
    password: string;
  }): Promise<string | null> => {
    try {
      const res = await apiFetch<{ token: string; workspace: WorkspacePayload }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: { email: payload.identifier, password: payload.password },
        }
      );
      setMemberToken(res.token);
      applyWorkspace(res.workspace);
      setTab('home');
      showToast(`Signed in as ${res.workspace.user.username}`);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Sign-in failed.';
    }
  };

  const handleRegister = async (payload: {
    username: string;
    email: string;
    password: string;
    inviteCode: string;
  }): Promise<string | null> => {
    try {
      const res = await apiFetch<{ token: string; workspace: WorkspacePayload }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: payload,
        }
      );
      setMemberToken(res.token);
      applyWorkspace(res.workspace);
      setTab('home');
      showToast(`Welcome to ${settings.brandName}, ${res.workspace.user.username}!`);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Registration failed.';
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', auth: 'member' });
    } catch {
      // Clear local session regardless
    }
    setMemberToken(null);
    setActiveUser(null);
    setUserTransactions([]);
    setUserOrders([]);
    setUserNotices([]);
    setMemberActivities([]);
    setTeamUsers([]);
    setTab('home');
    showToast('Signed out.');
  };

  /* ---------------------------------------------------------------------- */
  /* Authenticated Member Handlers                                          */
  /* ---------------------------------------------------------------------- */
  const handleSubmitDeposit = async (payload: {
    amount: number;
    protocol: ProtocolType;
    referenceId: string;
  }) => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/deposits', {
        method: 'POST',
        auth: 'member',
        body: payload,
      });
      applyWorkspace(res.workspace);
      setRecordSubTab('deposit');
      setTab('record');
      showToast('Pending deposit submitted for Admin review.');
    } catch (err) {
      handleMemberError(err, 'Unable to submit deposit.');
    }
  };

  const handleSaveWallet = async (wallet: {
    network: ProtocolType;
    address: string;
    trc20Address?: string;
    bep20Address?: string;
    qrDataUrl?: string;
    locked?: boolean;
  }) => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/wallet', {
        method: 'POST',
        auth: 'member',
        body: wallet,
      });
      applyWorkspace(res.workspace);
    } catch (err) {
      handleMemberError(err, 'Unable to save wallet.');
    }
  };

  const handleRequestWalletChange = async () => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>(
        '/api/me/wallet/request-change',
        { method: 'POST', auth: 'member' }
      );
      applyWorkspace(res.workspace);
      showToast('Change request sent. Admin can unlock your wallet.');
    } catch (err) {
      handleMemberError(err, 'Unable to request wallet change.');
    }
  };

  const handleSubmitWithdraw = async (payload: {
    amount: number;
    protocol: ProtocolType;
    targetAddress: string;
    pin: string;
  }): Promise<boolean> => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/withdrawals', {
        method: 'POST',
        auth: 'member',
        body: payload,
      });
      applyWorkspace(res.workspace);
      setRecordSubTab('withdraw');
      setTab('record');
      showToast(`Withdrawal submitted (-${payload.amount.toFixed(2)} USDT held from balance).`);
      return true;
    } catch (err) {
      handleMemberError(err, 'Unable to submit withdrawal.');
      return false;
    }
  };

  const handleLogDemoTask = async (payload: {
    tier: TierSpec['id'];
    catalogName: string;
    title: string;
    orderValue: number;
    ratePercent: number;
    productId?: string;
  }) => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/tasks', {
        method: 'POST',
        auth: 'member',
        body: payload,
      });
      applyWorkspace(res.workspace);
      showToast('Order submitted and held for commission review.');
    } catch (err) {
      handleMemberError(err, 'Unable to submit order.');
    }
  };

  const handleRequestPaymentApproval = async () => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>(
        '/api/me/payment-approval',
        { method: 'POST', auth: 'member' }
      );
      applyWorkspace(res.workspace);
      showToast('Payment Approval requested. Awaiting Admin review.');
    } catch (err) {
      handleMemberError(err, 'Unable to request payment approval.');
    }
  };

  const handleSubmitStoreOrder = async (payload: {
    items: Array<{ id: string; qty: number }>;
    shipping: {
      fullName: string;
      phone: string;
      country: string;
      city: string;
      postalCode: string;
      streetAddress: string;
      note: string;
    };
    referenceId: string;
  }) => {
    try {
      const res = await apiFetch<{
        orderNo: string;
        total: number;
        items: number;
        giftUnlocked: boolean;
        workspace: WorkspacePayload;
      }>('/api/me/store-orders', {
        method: 'POST',
        auth: 'member',
        body: payload,
      });
      applyWorkspace(res.workspace);
      playSuccessSound();
      showToast('Essentials Store order recorded.');
      return {
        orderNo: res.orderNo,
        total: res.total,
        items: res.items,
        giftUnlocked: res.giftUnlocked,
      };
    } catch (err) {
      handleMemberError(err, 'Unable to record store order.');
      return null;
    }
  };

  const handleOpenNotices = async () => {
    setNoticesOpen(true);
    if (unreadCount > 0 && activeUser) {
      try {
        const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/notices/read', {
          method: 'POST',
          auth: 'member',
        });
        applyWorkspace(res.workspace);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleUpdateProfile = async (username: string) => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/profile', {
        method: 'PATCH',
        auth: 'member',
        body: { username },
      });
      applyWorkspace(res.workspace);
      showToast('Profile display name updated.');
    } catch (err) {
      handleMemberError(err, 'Unable to update display name.');
    }
  };

  const handleUpdateAvatar = async (dataUrl: string) => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>('/api/me/avatar', {
        method: 'PATCH',
        auth: 'member',
        body: { dataUrl: dataUrl || null },
      });
      applyWorkspace(res.workspace);
      showToast(dataUrl ? 'Profile photo updated.' : 'Profile photo removed.');
    } catch (err) {
      handleMemberError(err, 'Unable to update profile photo.');
    }
  };

  const handleUpdateWithdrawalPassword = async (payload: {
    currentPin: string;
    newPin: string;
  }): Promise<string | null> => {
    try {
      const res = await apiFetch<{ workspace: WorkspacePayload }>(
        '/api/me/withdrawal-password',
        {
          method: 'POST',
          auth: 'member',
          body: payload,
        }
      );
      applyWorkspace(res.workspace);
      showToast('Withdrawal password saved securely.');
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Unable to save withdrawal password.';
    }
  };

  /* ---------------------------------------------------------------------- */
  /* Footer Admin Gate & Admin Handlers                                     */
  /* ---------------------------------------------------------------------- */
  const handleFooterAdminClick = async () => {
    if (getAdminToken()) {
      try {
        await loadAdminOverview();
        setAdminOpen(true);
        return;
      } catch (err) {
        handleAdminError(err, 'Admin session expired.');
        return;
      }
    }
    setAdminUnlockOpen(true);
  };

  const handleAdminUnlocked = async () => {
    setAdminUnlockOpen(false);
    try {
      await loadAdminOverview();
      setAdminOpen(true);
      showToast('Admin dashboard unlocked.');
    } catch (err) {
      handleAdminError(err, 'Unable to load admin overview.');
    }
  };

  const handleLockAdmin = () => {
    setAdminToken(null);
    setAdminOpen(false);
    setAdminData(null);
    showToast('Admin session locked.');
  };

  const handleReviewTransaction = async (txId: string, decision: 'approved' | 'rejected') => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/transactions/${encodeURIComponent(txId)}/review`,
        {
          method: 'POST',
          auth: 'admin',
          body: { decision },
        }
      );
      applyAdminOverview(res.overview);
      if (activeUser) await refreshMemberWorkspace();
      if (decision === 'approved') {
        playSuccessSound();
        showToast('Approved! Balances updated in PostgreSQL.');
      } else {
        playNoticeSound();
        showToast('Transaction rejected and notice sent.');
      }
    } catch (err) {
      handleAdminError(err, 'Unable to review transaction.');
    }
  };

  const handleGenerateInvite = async (maxUses: number) => {
    try {
      const res = await apiFetch<{ code: string; overview: AdminOverviewPayload }>(
        '/api/admin/invites',
        { method: 'POST', auth: 'admin', body: { maxUses } }
      );
      applyAdminOverview(res.overview);
      showToast(`Generated invite code ${res.code}.`);
    } catch (err) {
      handleAdminError(err, 'Unable to generate invite code.');
    }
  };

  const handleToggleInvite = async (code: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/invites/${encodeURIComponent(code)}`,
        { method: 'PATCH', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
    } catch (err) {
      handleAdminError(err, 'Unable to toggle invite code.');
    }
  };

  const handleDeleteInvite = async (code: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/invites/${encodeURIComponent(code)}`,
        { method: 'DELETE', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
    } catch (err) {
      handleAdminError(err, 'Unable to delete invite code.');
    }
  };

  const handleToggleBanUser = async (userId: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/users/${encodeURIComponent(userId)}/ban`,
        { method: 'PATCH', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
    } catch (err) {
      handleAdminError(err, 'Unable to update user status.');
    }
  };

  const handleUnlockUserWallet = async (userId: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/users/${encodeURIComponent(userId)}/unlock-wallet`,
        { method: 'POST', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
      if (activeUser && activeUser.id === userId) await refreshMemberWorkspace();
      showToast('User withdrawal wallet unlocked.');
    } catch (err) {
      handleAdminError(err, 'Unable to unlock wallet.');
    }
  };

  const handleAdjustBalance = async (userId: string, delta: number) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/users/${encodeURIComponent(userId)}/adjust-balance`,
        { method: 'POST', auth: 'admin', body: { delta } }
      );
      applyAdminOverview(res.overview);
      if (activeUser && activeUser.id === userId) await refreshMemberWorkspace();
      showToast('Balance updated in PostgreSQL.');
    } catch (err) {
      handleAdminError(err, 'Unable to adjust balance.');
    }
  };

  const handleCreateDemoUser = async (payload: {
    username: string;
    email: string;
    inviteCode: string;
  }) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>('/api/admin/users', {
        method: 'POST',
        auth: 'admin',
        body: payload,
      });
      applyAdminOverview(res.overview);
      showToast(`Created member account ${payload.username}.`);
    } catch (err) {
      handleAdminError(err, 'Unable to create member account.');
    }
  };

  const handleUpdateTier = (tierId: TierSpec['id'], patch: Partial<TierSpec>) => {
    setAdminData((prev) =>
      prev
        ? {
            ...prev,
            tiers: prev.tiers.map((tier) => (tier.id === tierId ? { ...tier, ...patch } : tier)),
          }
        : prev
    );
    schedulePatch(`tier-${tierId}`, async () => {
      try {
        const res = await apiFetch<{ overview: AdminOverviewPayload }>(
          `/api/admin/tiers/${encodeURIComponent(tierId)}`,
          { method: 'PATCH', auth: 'admin', body: patch }
        );
        applyAdminOverview(res.overview);
      } catch (err) {
        handleAdminError(err, 'Unable to update VIP tier.');
      }
    });
  };

  const handleAddProduct = async (tierId: TierSpec['id'], item: CatalogItem) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>('/api/admin/vip-products', {
        method: 'POST',
        auth: 'admin',
        body: { ...item, tierId },
      });
      applyAdminOverview(res.overview);
      showToast(`Added "${item.name}" to ${tierId}.`);
    } catch (err) {
      handleAdminError(err, 'Unable to add product.');
    }
  };

  const handleUpdateProduct = (
    tierId: TierSpec['id'],
    itemId: string,
    patch: Partial<CatalogItem>
  ) => {
    setAdminData((prev) =>
      prev
        ? {
            ...prev,
            catalogProducts: {
              ...prev.catalogProducts,
              [tierId]: (prev.catalogProducts[tierId] ?? []).map((item) =>
                item.id === itemId ? { ...item, ...patch } : item
              ),
            },
          }
        : prev
    );
    schedulePatch(`vprod-${itemId}`, async () => {
      try {
        const res = await apiFetch<{ overview: AdminOverviewPayload }>(
          `/api/admin/vip-products/${encodeURIComponent(itemId)}`,
          { method: 'PATCH', auth: 'admin', body: patch }
        );
        applyAdminOverview(res.overview);
      } catch (err) {
        handleAdminError(err, 'Unable to update product.');
      }
    });
  };

  const handleDeleteProduct = async (_tierId: TierSpec['id'], itemId: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/vip-products/${encodeURIComponent(itemId)}`,
        { method: 'DELETE', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
      showToast('Product removed.');
    } catch (err) {
      handleAdminError(err, 'Unable to remove product.');
    }
  };

  const handleUpdateBasicStoreSettings = (patch: Partial<BasicStoreSettings>) => {
    setBasicStoreSettings((prev) => ({ ...prev, ...patch }));
    setAdminData((prev) =>
      prev ? { ...prev, basicStoreSettings: { ...prev.basicStoreSettings, ...patch } } : prev
    );
    schedulePatch('store-settings', async () => {
      try {
        const res = await apiFetch<{ overview: AdminOverviewPayload }>(
          '/api/admin/store-settings',
          { method: 'PATCH', auth: 'admin', body: patch }
        );
        applyAdminOverview(res.overview);
      } catch (err) {
        handleAdminError(err, 'Unable to update store settings.');
      }
    });
  };

  const handleAddBasicProduct = async (item: BasicStoreProduct) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        '/api/admin/store-products',
        { method: 'POST', auth: 'admin', body: item }
      );
      applyAdminOverview(res.overview);
      showToast(`Added "${item.name}" to Essentials Store.`);
    } catch (err) {
      handleAdminError(err, 'Unable to add store product.');
    }
  };

  const handleUpdateBasicProduct = (itemId: string, patch: Partial<BasicStoreProduct>) => {
    schedulePatch(`bsprod-${itemId}`, async () => {
      try {
        const res = await apiFetch<{ overview: AdminOverviewPayload }>(
          `/api/admin/store-products/${encodeURIComponent(itemId)}`,
          { method: 'PATCH', auth: 'admin', body: patch }
        );
        applyAdminOverview(res.overview);
      } catch (err) {
        handleAdminError(err, 'Unable to update store product.');
      }
    });
  };

  const handleDeleteBasicProduct = async (itemId: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/store-products/${encodeURIComponent(itemId)}`,
        { method: 'DELETE', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
      showToast('Store product removed.');
    } catch (err) {
      handleAdminError(err, 'Unable to delete store product.');
    }
  };

  const handleResetBasicProducts = async () => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload; restoredCount: number }>(
        '/api/admin/store-products/reset',
        { method: 'POST', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
      showToast(`Restored default ${res.restoredCount.toLocaleString()} store products.`);
    } catch (err) {
      handleAdminError(err, 'Unable to reset store products.');
    }
  };

  const handleUpdateSettings = (patch: Partial<SiteSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setAdminData((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev));
    schedulePatch('site-settings', async () => {
      try {
        const res = await apiFetch<{ overview: AdminOverviewPayload }>(
          '/api/admin/site-settings',
          { method: 'PATCH', auth: 'admin', body: patch }
        );
        applyAdminOverview(res.overview);
      } catch (err) {
        handleAdminError(err, 'Unable to update site settings.');
      }
    });
  };

  const handlePublishAnnouncement = async (payload: { title: string; message: string }) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>('/api/admin/announcements', {
        method: 'POST',
        auth: 'admin',
        body: payload,
      });
      applyAdminOverview(res.overview);
      showToast('Announcement published.');
    } catch (err) {
      handleAdminError(err, 'Unable to publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>(
        `/api/admin/announcements/${encodeURIComponent(id)}`,
        { method: 'DELETE', auth: 'admin' }
      );
      applyAdminOverview(res.overview);
      showToast('Announcement removed.');
    } catch (err) {
      handleAdminError(err, 'Unable to remove announcement.');
    }
  };

  const handleSendNotice = async (payload: {
    title: string;
    message: string;
    targetEmails: string[];
  }) => {
    try {
      const res = await apiFetch<{ overview: AdminOverviewPayload }>('/api/admin/notices', {
        method: 'POST',
        auth: 'admin',
        body: payload,
      });
      applyAdminOverview(res.overview);
      if (activeUser) await refreshMemberWorkspace();
      playNoticeSound();
      showToast(
        `Personal notice sent to ${payload.targetEmails.length} ${
          payload.targetEmails.length === 1 ? 'user' : 'users'
        }.`
      );
    } catch (err) {
      handleAdminError(err, 'Unable to send personal notice.');
    }
  };

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.home, icon: <Home className="h-5 w-5" /> },
    { id: 'service', label: t.service, icon: <Headphones className="h-5 w-5" /> },
    { id: 'menu', label: t.menu, icon: <LayoutGrid className="h-5 w-5" /> },
    { id: 'record', label: t.record, icon: <ClipboardList className="h-5 w-5" /> },
    { id: 'account', label: t.account, icon: <UserIcon className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e2eded]/80 bg-[#f7fbfb]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => activeUser && setTab('home')}
            className="cursor-pointer"
          >
            <DropifyLogo
              brandName={settings.brandName}
              logoDataUrl={settings.logoDataUrl}
              size="sm"
            />
          </button>

          {/* Header Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? 'Switch to Day mode' : 'Switch to Night mode'}
              title={darkMode ? 'Switch to Day mode' : 'Switch to Night mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dbe8e8] bg-white text-[#0b5159] card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#f5b942]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute click sounds' : 'Enable click sounds'}
              title={soundEnabled ? 'Click sounds On' : 'Click sounds Off'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dbe8e8] bg-white text-[#0b5159] card-shadow hover:border-[#0f766e] transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#8fa8ac]" />
              )}
            </button>

            <div ref={langRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-[#dbe8e8] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#08333a] card-shadow hover:border-[#0f766e] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="text-base leading-none" aria-hidden="true">
                  {currentLang.flag}
                </span>
                <span>{currentLang.nativeName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5c7c81]" />
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-2 max-h-80 w-56 overflow-y-auto rounded-2xl border border-[#dbe8e8] bg-white p-1.5 shadow-xl z-40">
                  {LANGUAGES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLang(item.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                        item.code === lang
                          ? 'bg-[#e6f6f4] text-[#0b5159] font-bold'
                          : 'text-[#08333a] hover:bg-[#f4f9f9]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-base leading-none">{item.flag}</span>
                        <span className="truncate">{item.nativeName}</span>
                      </span>
                      <span className="text-[10px] text-[#6c8a8f] uppercase">{item.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {bootLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center px-4 text-sm font-medium text-[#5c7c81]">
            Loading workspace...
          </div>
        ) : !activeUser ? (
          <AuthViews t={t} onLogin={handleLogin} onRegister={handleRegister} />
        ) : (
          <div className="mx-auto w-full max-w-[920px] px-4 sm:px-6 pt-6 pb-28">
            {tab === 'home' && (
              <HomeView
                user={activeUser}
                t={t}
                tiers={tiers}
                settings={settings}
                basicStoreSettings={basicStoreSettings}
                basicStoreCount={basicStoreCount}
                announcements={announcements}
                personalNotices={userNotices}
                approvedWithdrawals={approvedWithdrawals}
                unreadCount={unreadCount}
                hasPendingRewardRequest={userTransactions.some(
                  (tx) => tx.kind === 'reward' && tx.status === 'pending'
                )}
                onOpenNotices={handleOpenNotices}
                onOpenAnnouncements={() => {
                  setNoticeTab('announcement');
                  handleOpenNotices();
                }}
                onNavigate={setTab}
                onOpenAccountDrawer={(targetDrawer) => {
                  setAccountInitialDrawer(targetDrawer);
                  setTab('account');
                }}
                onSelectTierForMenu={(tier) => {
                  setMenuInitialTier(tier);
                  setTab('menu');
                }}
                onRequestPaymentApproval={handleRequestPaymentApproval}
              />
            )}
            {tab === 'how_it_works' && (
              <HowEarningsView
                onBack={() => setTab('home')}
                onGoDeposit={() => setTab('deposit')}
              />
            )}
            {tab === 'deposit' && (
              <DepositView
                t={t}
                settings={settings}
                onBack={() => setTab('home')}
                onSubmitDeposit={handleSubmitDeposit}
                onNotify={showToast}
              />
            )}
            {tab === 'withdraw' && (
              <WithdrawView
                t={t}
                user={activeUser}
                onBack={() => setTab('home')}
                onSaveWallet={handleSaveWallet}
                onRequestWalletChange={handleRequestWalletChange}
                onUpdateWithdrawalPassword={handleUpdateWithdrawalPassword}
                onSubmitWithdraw={handleSubmitWithdraw}
                onNotify={showToast}
              />
            )}
            {tab === 'service' && <ServiceView t={t} settings={settings} />}
            {tab === 'menu' && (
              <TaskRunnerView
                user={activeUser}
                orders={userOrders}
                tiers={tiers}
                catalogProducts={catalogProducts}
                basicStoreSettings={basicStoreSettings}
                basicStoreCount={basicStoreCount}
                initialTier={menuInitialTier}
                onNavigateDeposit={() => setTab('deposit')}
                onOpenHowItWorks={() => setTab('how_it_works')}
                onOpenBasicStore={() => setTab('basic_store')}
                onLogDemoTask={handleLogDemoTask}
              />
            )}
            {tab === 'basic_store' && (
              <BasicStoreView
                settings={settings}
                storeSettings={basicStoreSettings}
                onBack={() => setTab('menu')}
                onSubmitStoreOrder={handleSubmitStoreOrder}
                onNotify={showToast}
              />
            )}
            {tab === 'record' && (
              <RecordView
                t={t}
                transactions={userTransactions}
                orders={userOrders}
                initialSubTab={recordSubTab}
                onBack={() => setTab('home')}
              />
            )}
            {tab === 'account' && (
              <AccountView
                user={activeUser}
                t={t}
                allUsers={[activeUser, ...teamUsers]}
                soundEnabled={soundEnabled}
                onToggleSound={toggleSound}
                darkMode={darkMode}
                onToggleTheme={toggleTheme}
                showFloatingSupport={showFloatingSupport}
                onToggleFloatingSupport={() => toggleFloatingSupport()}
                initialDrawer={accountInitialDrawer}
                onConsumeInitialDrawer={() => setAccountInitialDrawer('none')}
                onNavigate={setTab}
                onOpenRecords={(sub) => {
                  setRecordSubTab(sub);
                  setTab('record');
                }}
                onUpdateProfile={handleUpdateProfile}
                onUpdateAvatar={handleUpdateAvatar}
                onUpdateWithdrawalPassword={handleUpdateWithdrawalPassword}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer with Server-Gated Admin Trigger */}
      <footer
        className={`relative z-10 border-t border-[#e2eded] bg-white/80 ${
          activeUser ? 'pb-28 sm:pb-28' : 'pb-10'
        }`}
      >
        <div className="mx-auto flex max-w-[1040px] flex-col items-center justify-center gap-3 px-4 sm:px-6 pt-6 text-center">
          <p className="footer-fade-loop text-xs sm:text-sm font-semibold tracking-wide text-[#08333a]">
            All Copyrights Of This Website are Reserved to REGA DAVID 💀
          </p>
          <button
            type="button"
            onClick={handleFooterAdminClick}
            className="inline-flex items-center justify-center rounded-xl border border-[#cde7e3] bg-[#edf8f6] px-5 py-2 text-xs font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            {t.admin}
          </button>
        </div>
      </footer>

      {/* Floating Bottom Navigation Dock */}
      {activeUser && (
        <nav
          aria-label="Workspace navigation"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[760px] rounded-3xl border border-[#dce8e8] bg-white/95 backdrop-blur-md px-2 py-2 dock-shadow"
        >
          <div className="grid grid-cols-5">
            {navItems.map((item) => {
              const isActive =
                tab === item.id ||
                ((tab === 'deposit' || tab === 'withdraw') && item.id === 'account');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0b5d63] font-bold'
                      : 'text-[#739095] hover:text-[#08333a] font-medium'
                  }`}
                >
                  {item.icon}
                  <span className="text-[11px] whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Message Center Modal */}
      {noticesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#08333a]">Message Center</h3>
              <button
                type="button"
                onClick={() => setNoticesOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer"
                aria-label="Close message center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#f1f7f7] p-1">
              {(
                [
                  ['announcement', 'Announcement'],
                  ['notification', 'Notification'],
                  ['activity', 'Activity'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setNoticeTab(key)}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    noticeTab === key ? 'bg-white text-[#0b5159] shadow-xs' : 'text-[#6c8a8f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-72 overflow-y-auto space-y-3">
              {noticeTab === 'announcement' &&
                (userNotices.length === 0 && announcements.length === 0 ? (
                  <p className="text-sm text-[#6c8a8f] py-6 text-center">
                    No announcements published yet.
                  </p>
                ) : (
                  <>
                    {userNotices.map((n) => (
                      <div
                        key={`ann-p-${n.id}`}
                        className="rounded-2xl border border-[#0f766e]/40 bg-[#e6f6f4] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#0b5159] px-2 py-0.5 text-[10px] font-bold text-white">
                            Personal Notice
                          </span>
                          <span className="text-[10px] font-mono text-[#5c7c81] shrink-0">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#08333a]">{n.title}</p>
                        <p className="text-xs text-[#315459] leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-1.5"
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
                  </>
                ))}

              {noticeTab === 'notification' &&
                (userNotices.length === 0 ? (
                  <p className="text-sm text-[#6c8a8f] py-6 text-center">{t.noNotices}</p>
                ) : (
                  userNotices.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-1.5"
                    >
                      <p className="text-sm font-bold text-[#08333a]">{n.title}</p>
                      <p className="text-xs text-[#4e6f74] leading-relaxed">{n.message}</p>
                    </div>
                  ))
                ))}

              {noticeTab === 'activity' &&
                (memberActivities.length === 0 ? (
                  <p className="text-sm text-[#6c8a8f] py-6 text-center">No activity yet.</p>
                ) : (
                  memberActivities.slice(0, 15).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#08333a]">{ev.action}</p>
                        <span className="text-[10px] font-mono text-[#6c8a8f]">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#4e6f74]">{ev.detail}</p>
                    </div>
                  ))
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Admin Passcode Unlock / First-Run Setup Modal */}
      {adminUnlockOpen && (
        <AdminPasscodeModal
          onClose={() => setAdminUnlockOpen(false)}
          onUnlocked={handleAdminUnlocked}
        />
      )}

      {/* Server-Backed Admin Modal */}
      {adminOpen && adminData && (
        <AdminPreviewModal
          currentUserEmail={activeUser?.email ?? 'admin@dropify'}
          users={adminData.users}
          transactions={adminData.transactions}
          invites={adminData.invites}
          activities={adminData.activities}
          announcements={adminData.announcements}
          userActivityLogs={adminData.userActivityLogs}
          tiers={adminData.tiers}
          catalogProducts={adminData.catalogProducts}
          basicStoreSettings={adminData.basicStoreSettings}
          basicStoreTotal={adminData.basicStoreCount}
          settings={adminData.settings}
          onClose={() => setAdminOpen(false)}
          onLockAdmin={handleLockAdmin}
          onReviewTransaction={handleReviewTransaction}
          onGenerateInvite={handleGenerateInvite}
          onToggleInvite={handleToggleInvite}
          onDeleteInvite={handleDeleteInvite}
          onToggleBanUser={handleToggleBanUser}
          onUnlockUserWallet={handleUnlockUserWallet}
          onAdjustBalance={handleAdjustBalance}
          onCreateDemoUser={handleCreateDemoUser}
          onUpdateTier={handleUpdateTier}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onUpdateBasicStoreSettings={handleUpdateBasicStoreSettings}
          onAddBasicProduct={handleAddBasicProduct}
          onUpdateBasicProduct={handleUpdateBasicProduct}
          onDeleteBasicProduct={handleDeleteBasicProduct}
          onResetBasicProducts={handleResetBasicProducts}
          onUpdateSettings={handleUpdateSettings}
          onPublishAnnouncement={handlePublishAnnouncement}
          onDeleteAnnouncement={handleDeleteAnnouncement}
          onSendNotice={handleSendNotice}
          onNotify={showToast}
        />
      )}

      {/* Global Dismissible Floating Telegram Support Button */}
      <FloatingSupportButton
        supportUrl={settings.supportUrl}
        supportLabel={settings.supportLabel}
        visible={showFloatingSupport}
        hasBottomNav={Boolean(activeUser)}
        onDismiss={() => toggleFloatingSupport(false)}
        onFallbackOpen={() => {
          if (activeUser) {
            setTab('service');
          } else {
            showToast(`Support contact: ${settings.supportEmail ?? 'shibaoffice788@gmail.com'}`);
          }
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#08333a] px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
