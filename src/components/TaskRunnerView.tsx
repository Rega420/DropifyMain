import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Layers,
  Lock,
  PackageCheck,
  Search,
  ShoppingCart,
  Store,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  BasicStoreSettings,
  CatalogItem,
  DemoOrderRecord,
  DemoUser,
  TierLevel,
  TierSpec,
} from '../types';
import { getActiveTierId } from '../data/seed';
import { playClickSound, playNoticeSound, playSuccessSound } from '../utils/sound';

function fmtMoney(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function shuffleIds(ids: string[], avoidFirstId?: string): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  if (avoidFirstId && arr.length > 1 && arr[0] === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    const tmp = arr[0]!;
    arr[0] = arr[swapIdx]!;
    arr[swapIdx] = tmp;
  }
  return arr;
}

const PROCESS_STEPS = [
  { label: 'Validating Order', icon: Zap },
  { label: 'Matching Products', icon: Search },
  { label: 'Selecting Products', icon: Store },
  { label: 'Creating Order', icon: PackageCheck },
  { label: 'Order Ready', icon: CheckCircle2 },
] as const;

interface MatchedLineItem extends CatalogItem {
  quantity: number;
  lineTotal: number;
}

interface MatchedOrder {
  orderNumber: string;
  items: MatchedLineItem[];
  orderTime: string;
  orderAmount: number;
  commission: number;
  expectedReturn: number;
  ratePercent: number;
  isCombined: boolean;
}

export function TaskRunnerView({
  user,
  orders,
  tiers,
  catalogProducts,
  basicStoreSettings,
  basicStoreCount,
  initialTier,
  onNavigateDeposit,
  onOpenHowItWorks,
  onOpenBasicStore,
  onLogDemoTask,
}: {
  user: DemoUser;
  orders: DemoOrderRecord[];
  tiers: TierSpec[];
  catalogProducts: Record<TierSpec['id'], CatalogItem[]>;
  basicStoreSettings: BasicStoreSettings;
  basicStoreCount: number;
  initialTier: TierLevel;
  onNavigateDeposit: () => void;
  onOpenHowItWorks: () => void;
  onOpenBasicStore: () => void;
  onLogDemoTask: (payload: {
    tier: TierSpec['id'];
    catalogName: string;
    title: string;
    orderValue: number;
    ratePercent: number;
    productId?: string;
  }) => void;
}) {
  const lockedBalance = user.lockedOrderBalance ?? 0;
  const accountEquity = Number((user.balance + lockedBalance).toFixed(2));
  const enabledTiers = useMemo(() => tiers.filter((t) => t.enabled !== false), [tiers]);
  const eligibleTierId = getActiveTierId(accountEquity, enabledTiers);
  const eligibleTierSpec = useMemo(
    () => (eligibleTierId ? enabledTiers.find((item) => item.id === eligibleTierId) ?? null : null),
    [eligibleTierId, enabledTiers]
  );

  const [loading, setLoading] = useState(true);
  const [selectedTierId, setSelectedTierId] = useState<TierSpec['id'] | null>(() => {
    if (initialTier === 'All') return null;
    return initialTier === getActiveTierId(accountEquity, tiers) ? initialTier : null;
  });
  const [lockedTier, setLockedTier] = useState<TierSpec | null>(null);
  const [redirectTierModal, setRedirectTierModal] = useState<TierSpec | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Carousel rotation & swipe state
  const [carouselIdx, setCarouselIdx] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const matchDeckRef = useRef<Record<string, string[]>>({});
  const lastMatchedIdRef = useRef<Record<string, string>>({});

  // Order matching modal states
  const [modal, setModal] = useState<'none' | 'processing' | 'result'>('none');
  const [processStep, setProcessStep] = useState(0);
  const [matchedOrder, setMatchedOrder] = useState<MatchedOrder | null>(null);
  const stepTimerRef = useRef<number | null>(null);

  // Initial spinner matching reference video transition
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 550);
    return () => {
      clearTimeout(timer);
      if (stepTimerRef.current !== null) {
        clearInterval(stepTimerRef.current);
      }
    };
  }, []);

  const activeTier = useMemo(
    () => (selectedTierId ? enabledTiers.find((item) => item.id === selectedTierId) ?? null : null),
    [selectedTierId, enabledTiers]
  );

  const products = useMemo(
    () => (activeTier ? catalogProducts[activeTier.id] ?? [] : []),
    [activeTier, catalogProducts]
  );

  // Shuffled display order per tier so swiping reveals fresh products with zero repeats
  const orderedProducts = useMemo(() => {
    if (products.length === 0) return [];
    const ids = shuffleIds(products.map((p) => p.id));
    const map = new Map(products.map((p) => [p.id, p]));
    return ids.map((id) => map.get(id)!).filter(Boolean);
  }, [products]);

  const maxOrders = activeTier?.maxOrders ?? 25;

  const drawNextFromDeck = (tierId: string, pool: CatalogItem[], excludeIds: string[] = []): CatalogItem => {
    const map = new Map(pool.map((p) => [p.id, p]));
    let deck = (matchDeckRef.current[tierId] ?? []).filter((id) => map.has(id));
    if (deck.length === 0) {
      deck = shuffleIds(pool.map((p) => p.id), lastMatchedIdRef.current[tierId]);
    }
    let pickedIdx = deck.findIndex((id) => !excludeIds.includes(id));
    if (pickedIdx === -1) {
      deck = shuffleIds(pool.map((p) => p.id), excludeIds[0] ?? lastMatchedIdRef.current[tierId]);
      pickedIdx = deck.findIndex((id) => !excludeIds.includes(id));
      if (pickedIdx === -1) pickedIdx = 0;
    }
    const [pickedId] = deck.splice(pickedIdx, 1);
    matchDeckRef.current[tierId] = deck;
    if (pickedId) lastMatchedIdRef.current[tierId] = pickedId;
    return map.get(pickedId!) ?? pool[0]!;
  };

  // Smooth auto-rotating product carousel cycling through unseen items
  useEffect(() => {
    if (!activeTier || modal !== 'none' || orderedProducts.length === 0) return;
    const id = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % orderedProducts.length);
    }, 2600);
    return () => clearInterval(id);
  }, [activeTier, modal, orderedProducts.length]);

  const handleSwipeStep = (delta: number) => {
    if (orderedProducts.length === 0) return;
    playClickSound();
    setCarouselIdx((prev) => (prev + delta + orderedProducts.length) % orderedProducts.length);
  };

  const tierOrderCount = useMemo(() => {
    if (!activeTier) return 0;
    return orders.filter((o) => o.tier === activeTier.id).length;
  }, [orders, activeTier]);

  const handleOpenTier = (tier: TierSpec) => {
    if (tier.id !== eligibleTierId) {
      playNoticeSound();
      if (accountEquity < tier.minBalance) {
        setLockedTier(tier);
      } else {
        setRedirectTierModal(tier);
      }
      return;
    }
    setCarouselIdx(0);
    setSelectedTierId(tier.id);
  };

  const handleStartMatching = () => {
    if (!activeTier || products.length === 0 || modal === 'processing') return;
    if (tierOrderCount >= maxOrders) {
      playNoticeSound();
      return;
    }

    playClickSound();
    setSubmitting(false);
    setModal('processing');
    setProcessStep(0);

    // Draw a guaranteed-unseen product from this tier's shuffled deck on every match
    const primary = drawNextFromDeck(activeTier.id, products);
    const shouldCombine = products.length > 1 && Math.random() < 0.3;
    const secondary = shouldCombine
      ? drawNextFromDeck(activeTier.id, products, [primary.id])
      : null;
    const rawItems = secondary && secondary.id !== primary.id ? [primary, secondary] : [primary];
    // Advance carousel so the showcase visibly lands on a fresh item too
    if (orderedProducts.length > 0) {
      setCarouselIdx((prev) => (prev + 1) % orderedProducts.length);
    }
    const items: MatchedLineItem[] = rawItems.map((it, idx) => {
      const qty = it.defaultQty && it.defaultQty > 0 ? it.defaultQty : idx === 0 ? 1 : 1;
      return {
        ...it,
        quantity: qty,
        lineTotal: Number((it.basePrice * qty).toFixed(2)),
      };
    });

    const rawSum = items.reduce((acc, item) => acc + item.lineTotal, 0);
    const orderAmount = Number(rawSum.toFixed(2));
    const commission = Number(
      items
        .reduce((acc, item) => {
          const itemRate =
            item.commissionRate !== null &&
            item.commissionRate !== undefined &&
            Number.isFinite(item.commissionRate)
              ? item.commissionRate
              : activeTier.ratePercent;
          if (
            item.quantity === 1 &&
            item.expectedReturn !== null &&
            item.expectedReturn !== undefined &&
            Number.isFinite(item.expectedReturn) &&
            item.expectedReturn > item.lineTotal
          ) {
            return acc + (item.expectedReturn - item.lineTotal);
          }
          return acc + (item.lineTotal * itemRate) / 100;
        }, 0)
        .toFixed(2)
    );
    const effectiveRate =
      orderAmount > 0 ? Number(((commission / orderAmount) * 100).toFixed(2)) : activeTier.ratePercent;
    const expectedReturn = Number((orderAmount + commission).toFixed(2));
    const now = new Date();
    const orderNumber = `DC${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const matched: MatchedOrder = {
      orderNumber,
      items,
      orderTime: now.toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      orderAmount,
      commission,
      expectedReturn,
      ratePercent: effectiveRate,
      isCombined: items.length > 1,
    };

    // Animate 5 steps sequentially (~600ms each)
    if (stepTimerRef.current !== null) {
      clearInterval(stepTimerRef.current);
    }
    let current = 0;
    stepTimerRef.current = window.setInterval(() => {
      current += 1;
      if (current < PROCESS_STEPS.length) {
        setProcessStep(current);
        playClickSound();
      } else {
        if (stepTimerRef.current !== null) {
          clearInterval(stepTimerRef.current);
          stepTimerRef.current = null;
        }
        setMatchedOrder(matched);
        setModal('result');
        if (user.balance >= matched.orderAmount) {
          playSuccessSound();
        } else {
          playNoticeSound();
        }
      }
    }, 600);
  };

  const handleSubmitMatchedOrder = () => {
    if (!activeTier || !matchedOrder || submitting) return;
    if (user.balance < matchedOrder.orderAmount) {
      playNoticeSound();
      return;
    }
    setSubmitting(true);
    onLogDemoTask({
      tier: activeTier.id,
      catalogName: activeTier.name,
      title:
        matchedOrder.items.length > 1
          ? `Combo: ${matchedOrder.items.map((i) => `${i.name} x${i.quantity}`).join(' + ')}`
          : `${matchedOrder.items[0].name}${matchedOrder.items[0].quantity > 1 ? ` x${matchedOrder.items[0].quantity}` : ''}`,
      orderValue: matchedOrder.orderAmount,
      ratePercent: matchedOrder.ratePercent,
      productId: matchedOrder.items.length === 1 ? matchedOrder.items[0].id : undefined,
    });
    playSuccessSound();
    setModal('none');
    setMatchedOrder(null);
    setCarouselIdx((prev) => (prev + 1) % Math.max(1, products.length));
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center gap-4">
        <div className="h-12 w-12 rounded-full border-4 border-[#dceaea] border-t-[#0b5159] animate-spin" />
        <p className="text-sm font-semibold text-[#5c7c81]">Loading Task Workspace...</p>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* PHASE 1: TIER PICKER                                                   */
  /* ---------------------------------------------------------------------- */
  if (!activeTier) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[#08333a]">Start Task</h1>
          <p className="text-xs sm:text-sm text-[#5c7c81] mt-1">
            Select an eligible tier to launch the rotating order matcher.
          </p>
        </div>

        {/* Higher rewards banner matching video */}
        <button
          type="button"
          onClick={onOpenHowItWorks}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[#cde7e3] bg-[#edf8f6] px-5 py-4 text-left hover:border-[#0f766e] transition-colors cursor-pointer card-shadow"
        >
          <div>
            <p className="text-sm font-extrabold text-[#08333a]">Want higher rewards?</p>
            <p className="text-xs text-[#4e6f74] mt-0.5">
              Explore all VIP levels, cycle rules and commission rates
            </p>
          </div>
          <ChevronRight className="h-5 w-5 text-[#0b5159] shrink-0" />
        </button>

        {/* Tier Cards */}
        <div className="space-y-4">
          {enabledTiers.map((tier) => {
            const isActiveTier = tier.id === eligibleTierId;
            const isBelowActive = Boolean(eligibleTierId && !isActiveTier && accountEquity >= tier.minBalance);
            return (
              <div
                key={tier.id}
                className={`rounded-3xl border p-5 sm:p-6 card-shadow space-y-4 transition-colors ${
                  isActiveTier
                    ? 'border-[#0f766e]/50 bg-white'
                    : 'border-[#dbe8e8] bg-[#f8fbfb] opacity-90'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl overflow-hidden ${tier.accentBg} ${tier.accentText}`}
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
                        <Layers className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-extrabold text-[#08333a]">{tier.name}</h2>
                        <span className="text-xs font-semibold text-[#6c8a8f]">· {tier.id}</span>
                      </div>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          isActiveTier
                            ? 'bg-[#d1fae5] text-[#065f46]'
                            : isBelowActive
                              ? 'bg-[#e0f2fe] text-[#075985]'
                              : 'bg-[#eef2f6] text-[#64748b]'
                        }`}
                      >
                        {isActiveTier ? 'ACTIVE' : isBelowActive ? 'HIGHER TIER ACTIVE' : 'LOCKED'}
                      </span>
                    </div>
                  </div>
                  {!isActiveTier && (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2f6] text-[#64748b]">
                      <Lock className="h-4 w-4" />
                    </div>
                  )}
                </div>

                {/* Spec chips matching video */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#ebf2f2] bg-[#f8fbfb] px-3.5 py-2.5 flex items-center gap-2">
                    <Zap className="h-3.5 w-3.5 text-[#0f766e]" />
                    <span className="font-semibold text-[#08333a]">
                      {tier.ratePercent}% Commission
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#ebf2f2] bg-[#f8fbfb] px-3.5 py-2.5 flex items-center gap-2">
                    <CalendarClock className="h-3.5 w-3.5 text-[#0f766e]" />
                    <span className="font-semibold text-[#08333a]">
                      Max Orders: {tier.maxOrders ?? 25}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#ebf2f2] bg-[#f8fbfb] px-3.5 py-2.5 flex items-center gap-2">
                    <Wallet className="h-3.5 w-3.5 text-[#0f766e]" />
                    <span className="font-semibold text-[#08333a] tabular-nums">
                      Limit: {tier.rangeLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenTier(tier)}
                  className={`w-full h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    isActiveTier
                      ? 'btn-teal-primary text-white shadow-sm'
                      : 'border border-[#dbe8e8] bg-white text-[#5c7c81] hover:border-[#0f766e]'
                  }`}
                >
                  {isActiveTier ? (
                    <>
                      <span>Start Task</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : isBelowActive && eligibleTierSpec ? (
                    <>
                      <span>Open {eligibleTierSpec.name} ({eligibleTierSpec.id})</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>Requires {tier.minBalance} USDT balance</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {/* BASIC — Open-Access Essentials Store (0 USDT Required) */}
          {basicStoreSettings.enabled !== false && (
            <div className="rounded-3xl border border-[#0f766e]/40 bg-[#f2fbf9] p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-[#e7f8f1] text-[#0b7a6f]">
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
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-extrabold text-[#08333a]">
                        {basicStoreSettings.storeName}
                      </h2>
                      <span className="text-xs font-semibold text-[#6c8a8f]">
                        · {basicStoreSettings.badgeLabel || 'BASIC'}
                      </span>
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#d1fae5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#065f46]">
                      OPEN TO ALL · 0.00 USDT REQUIRED
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl border border-[#cde7e3] bg-white px-3.5 py-2.5 flex items-center gap-2">
                  <ShoppingCart className="h-3.5 w-3.5 text-[#0f766e]" />
                  <span className="font-semibold text-[#08333a]">{basicStoreCount} Products</span>
                </div>
                <div className="rounded-xl border border-[#cde7e3] bg-white px-3.5 py-2.5 flex items-center gap-2">
                  <Gift className="h-3.5 w-3.5 text-[#0f766e]" />
                  <span className="font-semibold text-[#08333a]">
                    Buy {Math.max(1, basicStoreSettings.giftThreshold)} → 1 Free Gift
                  </span>
                </div>
                <div className="rounded-xl border border-[#cde7e3] bg-white px-3.5 py-2.5 flex items-center gap-2">
                  <Wallet className="h-3.5 w-3.5 text-[#0f766e]" />
                  <span className="font-semibold text-[#08333a]">0.00 USDT Minimum</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenBasicStore}
                className="w-full h-12 rounded-2xl btn-teal-primary text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Open {basicStoreSettings.storeName}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {lockedTier && (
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
                  {lockedTier.minBalance} USDT ({lockedTier.name} — {lockedTier.id}) Kindly Deposit
                  and Start Your Earning Here !
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-3.5 text-left">
                <div>
                  <p className="text-[10px] text-[#6c8a8f]">Required ({lockedTier.id})</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-[#08333a] mt-0.5 tabular-nums">
                    {fmtMoney(lockedTier.minBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#6c8a8f]">Your balance</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-[#b45309] mt-0.5 tabular-nums">
                    {fmtMoney(accountEquity)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#6c8a8f]">Needed</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-[#be123c] mt-0.5 tabular-nums">
                    +{fmtMoney(Math.max(0, lockedTier.minBalance - accountEquity))}
                  </p>
                </div>
              </div>
              <p className="text-xs font-semibold text-[#92400e] bg-[#fff9eb] border border-[#f5dfa6] rounded-xl px-3 py-2">
                {lockedTier.name} ({lockedTier.id}) remains locked until your account balance
                reaches {fmtMoney(lockedTier.minBalance)} USDT. Please deposit to unlock.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setLockedTier(null)}
                  className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer hover:bg-[#f4f9f9]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLockedTier(null);
                    onNavigateDeposit();
                  }}
                  className="h-11 rounded-xl btn-teal-primary text-sm font-semibold text-white cursor-pointer"
                >
                  Deposit Now
                </button>
              </div>
            </div>
          </div>
        )}

        {redirectTierModal && eligibleTierSpec && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/45 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e0f2fe] text-[#075985]">
                <Layers className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-[#08333a]">
                  Active Tier Matched
                </h3>
                <p className="text-sm font-medium text-[#4e6f74] leading-relaxed">
                  Your current balance of{' '}
                  <span className="font-bold text-[#08333a] tabular-nums">
                    {fmtMoney(user.balance)} USDT
                  </span>{' '}
                  qualifies exclusively for{' '}
                  <span className="font-bold text-[#0b5159]">
                    {eligibleTierSpec.name} ({eligibleTierSpec.id})
                  </span>
                  . {redirectTierModal.name} ({redirectTierModal.id}) is locked while a higher tier
                  is active.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRedirectTierModal(null)}
                  className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer hover:bg-[#f4f9f9]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRedirectTierModal(null);
                    setCarouselIdx(0);
                    setSelectedTierId(eligibleTierSpec.id);
                  }}
                  className="h-11 rounded-xl btn-teal-primary text-sm font-semibold text-white cursor-pointer"
                >
                  Open {eligibleTierSpec.id}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* PHASE 2: ACTIVE TIER ROTATING PRODUCT RUNNER                           */
  /* ---------------------------------------------------------------------- */
  const safeProducts = orderedProducts.length > 0 ? orderedProducts : [];
  const leftProduct = safeProducts[(carouselIdx - 1 + safeProducts.length) % Math.max(1, safeProducts.length)];
  const centerProduct = safeProducts[carouselIdx % Math.max(1, safeProducts.length)];
  const rightProduct = safeProducts[(carouselIdx + 1) % Math.max(1, safeProducts.length)];
  const cyclePct = Math.min(100, Math.round((tierOrderCount / Math.max(1, maxOrders)) * 100));

  return (
    <div className="space-y-5">
      {/* Top navigation back */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSelectedTierId(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#dbe8e8] bg-white px-3.5 py-2 text-xs font-bold text-[#08333a] hover:border-[#0f766e] cursor-pointer card-shadow"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Tiers</span>
        </button>
        <span className="rounded-full bg-[#edf8f6] border border-[#cde7e3] px-3 py-1 text-xs font-bold text-[#0b5159]">
          {activeTier.id} · {activeTier.ratePercent}%
        </span>
      </div>

      {/* Greeting Hero Strip */}
      <div className="hero-teal-card rounded-3xl p-5 text-white card-shadow flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/25 font-bold text-lg">
            {user.username.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold truncate">Hi {user.username} 👋</h1>
            <p className="text-xs text-white/80 truncate">
              Exclusive channel for workspace members
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#08333a] shrink-0">
          {activeTier.name}
        </span>
      </div>

      {/* Total Amount & Today's Commission KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className="rounded-2xl border border-[#dbe8e8] bg-white p-4 sm:p-5 card-shadow space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6c8a8f]">
            <Wallet className="h-4 w-4 text-[#0f766e]" />
            <span>Total Amount</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#08333a] tabular-nums">
            {fmtMoney(user.balance)}{' '}
            <span className="text-xs font-semibold text-[#5c7c81]">USDT</span>
          </p>
          <p className="text-[11px] text-[#6c8a8f]">
            {lockedBalance > 0
              ? `${fmtMoney(lockedBalance)} USDT held in orders`
              : 'Available main balance'}
          </p>
        </div>
        <div className="rounded-2xl border border-[#dbe8e8] bg-white p-4 sm:p-5 card-shadow space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6c8a8f]">
            <Zap className="h-4 w-4 text-[#f59e0b]" />
            <span>Pending &amp; Held</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#0b7a6f] tabular-nums">
            {fmtMoney(lockedBalance + (user.pendingBalance ?? 0))}{' '}
            <span className="text-xs font-semibold text-[#5c7c81]">USDT</span>
          </p>
          <p className="text-[11px] text-[#6c8a8f]">
            +{fmtMoney(user.pendingBalance ?? 0)} USDT commission pending
          </p>
        </div>
      </div>

      {/* Auto-Rotating Product Showcase Card */}
      <section className="rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-7 card-shadow space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#08333a]">{activeTier.name}</h2>
            <p className="text-xs font-semibold text-[#0f766e] mt-0.5">
              Commission Rate: {activeTier.ratePercent}%
            </p>
          </div>
          <span className="rounded-full bg-[#e6f6f4] px-3 py-1 text-xs font-extrabold font-mono text-[#0b5159] tabular-nums">
            {tierOrderCount}/{maxOrders}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[#eef4f4] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0b5159] to-[#14b8a6] transition-all duration-500"
            style={{ width: `${Math.max(4, cyclePct)}%` }}
          />
        </div>

        {/* 3-Slot Swipeable Product Carousel */}
        {safeProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-8 text-center text-xs text-[#6c8a8f]">
            No products configured for {activeTier.name}. Add products in Admin → Products.
          </div>
        ) : (
        <div
          className="relative py-3 select-none"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const diff = endX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(diff) > 36) {
              handleSwipeStep(diff < 0 ? 1 : -1);
            }
          }}
        >
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] font-medium text-[#6c8a8f]">
              Swipe or tap arrows · {safeProducts.length} unique products ({(carouselIdx % safeProducts.length) + 1}/{safeProducts.length})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSwipeStep(-1)}
                aria-label="Previous product"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#dbe8e8] bg-white text-[#0b5159] hover:border-[#0f766e] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSwipeStep(1)}
                aria-label="Next product"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#dbe8e8] bg-white text-[#0b5159] hover:border-[#0f766e] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 items-center gap-3 sm:gap-5">
            {[
              { item: leftProduct, role: 'side' as const },
              { item: centerProduct, role: 'center' as const },
              { item: rightProduct, role: 'side' as const },
            ].filter((entry): entry is { item: CatalogItem; role: 'side' | 'center' } => Boolean(entry.item)).map(({ item, role }) => (
              <div
                key={`${role}-${item.id}`}
                onClick={() => {
                  if (role === 'side') {
                    handleSwipeStep(item.id === leftProduct?.id ? -1 : 1);
                  }
                }}
                className={`rounded-2xl border p-3 sm:p-4 text-center transition-all duration-500 ${
                  role === 'center'
                    ? 'scale-105 border-2 border-[#0d9488] bg-[#f4fbfa] shadow-[0_14px_30px_-14px_rgba(13,148,136,0.45)]'
                    : 'scale-95 border-[#e2eded] bg-[#f8fbfb] opacity-65 cursor-pointer hover:opacity-90'
                }`}
              >
                <div
                  className={`mx-auto overflow-hidden rounded-2xl border border-[#dbe8e8] bg-white mb-3 ${
                    role === 'center' ? 'h-24 w-24 sm:h-28 sm:w-28 shadow-sm' : 'h-16 w-16 sm:h-20 sm:w-20'
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                </div>
                <p
                  className={`font-bold text-[#08333a] truncate ${
                    role === 'center' ? 'text-xs sm:text-sm' : 'text-[10px] sm:text-xs'
                  }`}
                >
                  {item.name}
                </p>
                <p className="text-[10px] font-mono text-[#6c8a8f] mt-0.5">{item.sku}</p>
                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-0.5 font-mono font-extrabold tabular-nums ${
                    role === 'center'
                      ? 'bg-[#0b5159] text-white text-xs'
                      : 'bg-[#e6efef] text-[#4e6f74] text-[10px]'
                  }`}
                >
                  {fmtMoney(item.basePrice)} USDT
                </span>
              </div>
            ))}
          </div>
        </div>
        )}

        {/* Live Expected Return Preview for Focused Product */}
        {centerProduct && (() => {
          const previewQty = centerProduct.defaultQty && centerProduct.defaultQty > 0 ? centerProduct.defaultQty : 1;
          const previewOrderTotal = Number((centerProduct.basePrice * previewQty).toFixed(2));
          const previewRate =
            centerProduct.commissionRate !== null &&
            centerProduct.commissionRate !== undefined &&
            Number.isFinite(centerProduct.commissionRate)
              ? centerProduct.commissionRate
              : activeTier.ratePercent;
          const previewCommission =
            previewQty === 1 &&
            centerProduct.expectedReturn !== null &&
            centerProduct.expectedReturn !== undefined &&
            Number.isFinite(centerProduct.expectedReturn) &&
            centerProduct.expectedReturn > previewOrderTotal
              ? Number((centerProduct.expectedReturn - previewOrderTotal).toFixed(2))
              : Number(((previewOrderTotal * previewRate) / 100).toFixed(2));
          const previewReturn = Number((previewOrderTotal + previewCommission).toFixed(2));
          const previewAfterApproval = Number((user.balance + previewCommission).toFixed(2));
          return (
            <div className="rounded-2xl border border-[#cde7e3] bg-[#f4fbfa] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#0b5159]">
                <span>Expected Return Preview</span>
                <span>{centerProduct.name}{previewQty > 1 ? ` ×${previewQty}` : ''}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl bg-white border border-[#e2eded] px-3 py-2">
                  <p className="text-[10px] text-[#6c8a8f]">Order Value</p>
                  <p className="font-mono font-bold text-[#08333a] tabular-nums mt-0.5">
                    {fmtMoney(previewOrderTotal)} USDT
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#e2eded] px-3 py-2">
                  <p className="text-[10px] text-[#6c8a8f]">
                    Est. Profit ({previewRate}%)
                  </p>
                  <p className="font-mono font-bold text-[#0b7a6f] tabular-nums mt-0.5">
                    +{fmtMoney(previewCommission)} USDT
                  </p>
                </div>
                <div className="rounded-xl bg-[#0b5159] px-3 py-2 text-white">
                  <p className="text-[10px] text-white/75">Expected Return</p>
                  <p className="font-mono font-extrabold tabular-nums mt-0.5">
                    {fmtMoney(previewReturn)} USDT
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#e2eded] px-3 py-2">
                  <p className="text-[10px] text-[#6c8a8f]">Balance After</p>
                  <p className="font-mono font-bold text-[#08333a] tabular-nums mt-0.5">
                    {fmtMoney(previewAfterApproval)} USDT
                  </p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Big Start CTA */}
        <button
          type="button"
          onClick={handleStartMatching}
          disabled={tierOrderCount >= maxOrders || safeProducts.length === 0}
          className={`w-full h-13 rounded-2xl text-base font-extrabold tracking-wide transition-all ${
            tierOrderCount >= maxOrders || safeProducts.length === 0
              ? 'bg-[#eef2f6] text-[#64748b] cursor-not-allowed'
              : 'btn-teal-primary text-white cursor-pointer shadow-md'
          }`}
        >
          {tierOrderCount >= maxOrders ? `Daily Cycle Complete (${maxOrders}/${maxOrders})` : 'Start Task'}
        </button>
      </section>

      {/* Notice Footer Card */}
      <div className="rounded-2xl border border-[#cde7e3] bg-[#edf8f6] p-4 flex items-start gap-3">
        <AlertTriangle className="h-4.5 w-4.5 text-[#0f766e] shrink-0 mt-0.5" />
        <p className="text-xs text-[#315459] leading-relaxed">
          <span className="font-bold text-[#08333a]">Notice:</span> Clicking{' '}
          <span className="font-semibold">Start</span> runs the catalog matcher across normal and
          combined items. Submitting an order holds the order amount from your main balance and
          records the expected return in{' '}
          <span className="font-semibold">Pending Order Returns</span> on Home until reviewed via
          Payment Approval.
        </p>
      </div>

      {/* Processing Order Modal (5-step animated sequence matching video) */}
      {modal === 'processing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-5">
            <div className="text-center space-y-2">
              <h3 className="text-xl font-extrabold text-[#08333a]">Processing Order</h3>
              <div className="h-2 w-full rounded-full bg-[#eef4f4] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0b5159] to-[#14b8a6] transition-all duration-500"
                  style={{ width: `${((processStep + 1) / PROCESS_STEPS.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {PROCESS_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx < processStep;
                const isActive = idx === processStep;
                return (
                  <div
                    key={step.label}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-bold transition-all ${
                      isActive
                        ? 'border-[#0f766e] bg-[#0b5159] text-white shadow-sm'
                        : isDone
                          ? 'border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]'
                          : 'border-[#e6efef] bg-[#f8fbfb] text-[#8fa8ac]'
                    }`}
                  >
                    <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'animate-pulse' : ''}`} />
                    <span className="flex-1">{step.label}</span>
                    {isDone && <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Matched Order Result Modal */}
      {modal === 'result' && matchedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08333a]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-4">
            <div className="flex items-center justify-between border-b border-[#eef4f4] pb-3">
              <div>
                <p className="text-[11px] font-semibold text-[#6c8a8f]">Order Number</p>
                <p className="font-mono text-xs sm:text-sm font-bold text-[#08333a]">
                  {matchedOrder.orderNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {matchedOrder.isCombined && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3dc] px-3 py-1 text-[11px] font-bold text-[#a36205]">
                <Layers className="h-3.5 w-3.5" />
                Combined Order (2 Items)
              </span>
            )}

            {/* Matched Product Rows with Quantity × Unit Price */}
            <div className="space-y-2.5">
              {matchedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-3"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#dbe8e8] bg-white">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#08333a] truncate">{item.name}</p>
                    <p className="text-[11px] font-mono text-[#6c8a8f] tabular-nums">
                      {item.quantity} × {fmtMoney(item.basePrice)} USDT
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-extrabold text-[#0b5159] tabular-nums">
                      {fmtMoney(item.lineTotal)} USDT
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Breakdown */}
            <div className="space-y-2 rounded-2xl border border-[#eef4f4] bg-[#f8fbfb] p-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6c8a8f]">Order Time</span>
                <span className="font-semibold text-[#08333a] tabular-nums">
                  {matchedOrder.orderTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6c8a8f]">Order Amount (Held on Submit)</span>
                <span className="font-mono font-bold text-[#08333a] tabular-nums">
                  {fmtMoney(matchedOrder.orderAmount)} USDT
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6c8a8f]">Principal Returned</span>
                <span className="font-mono font-semibold text-[#08333a] tabular-nums">
                  {fmtMoney(matchedOrder.orderAmount)} USDT
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6c8a8f]">Commissions ({matchedOrder.ratePercent}%)</span>
                <span className="font-mono font-bold text-[#0b7a6f] tabular-nums">
                  +{matchedOrder.commission.toFixed(3)} USDT
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#e2eded]">
                <span className="font-bold text-[#08333a]">Total Expected Return</span>
                <span className="text-lg font-extrabold font-mono text-[#0b5159] tabular-nums">
                  {matchedOrder.expectedReturn.toFixed(3)} USDT
                </span>
              </div>
            </div>

            {user.balance >= matchedOrder.orderAmount && (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-[#e6efef] bg-white px-3 py-2.5">
                  <p className="text-[10px] text-[#6c8a8f]">Main Balance After Submit</p>
                  <p className="font-mono font-bold text-[#08333a] tabular-nums mt-0.5">
                    {fmtMoney(Math.max(0, user.balance - matchedOrder.orderAmount))} USDT
                  </p>
                </div>
                <div className="rounded-xl border border-[#cde7e3] bg-[#edf8f6] px-3 py-2.5">
                  <p className="text-[10px] text-[#0b5159]">Projected After Approval</p>
                  <p className="font-mono font-extrabold text-[#0b7a6f] tabular-nums mt-0.5">
                    {fmtMoney(user.balance + matchedOrder.commission)} USDT
                  </p>
                </div>
              </div>
            )}

            {user.balance >= matchedOrder.orderAmount ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModal('none')}
                  className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitMatchedOrder}
                  className="h-11 rounded-xl btn-teal-primary text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  Review &amp; Confirm
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-semibold text-[#be123c] leading-relaxed">
                  Insufficient balance! You need{' '}
                  {fmtMoney(matchedOrder.orderAmount - user.balance)} USDT more to submit this
                  order.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModal('none')}
                    className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal('none');
                      onNavigateDeposit();
                    }}
                    className="h-11 rounded-xl btn-teal-primary text-white text-sm font-bold cursor-pointer"
                  >
                    Go to Deposit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
