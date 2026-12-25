import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Gift,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  BasicStoreCategory,
  BasicStoreProduct,
  BasicStoreSettings,
  SiteSettings,
} from '../types';
import { BASIC_STORE_CATEGORIES } from '../data/basicStoreCatalog';
import { DemoQrPlaceholder } from './IconsAndVisuals';
import { apiFetch } from '../lib/api';

interface ShippingDetails {
  fullName: string;
  phone: string;
  country: string;
  city: string;
  postalCode: string;
  streetAddress: string;
  note: string;
}

interface StoreProductsResponse {
  items: BasicStoreProduct[];
  total: number;
  grandTotal: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categoryCounts: Record<string, number>;
}

const PAGE_SIZE = 12;

function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function BasicStoreView({
  settings,
  storeSettings,
  onBack,
  onSubmitStoreOrder,
  onNotify,
}: {
  settings: SiteSettings;
  storeSettings: BasicStoreSettings;
  onBack: () => void;
  onSubmitStoreOrder: (payload: {
    items: Array<{ id: string; qty: number }>;
    shipping: ShippingDetails;
    referenceId: string;
  }) => Promise<{ orderNo: string; total: number; items: number; giftUnlocked: boolean } | null>;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<BasicStoreCategory>('All');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pageItems, setPageItems] = useState<BasicStoreProduct[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});

  // Preserve full product objects for anything added to cart across pages
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartCatalog, setCartCatalog] = useState<Record<string, BasicStoreProduct>>({});

  const [step, setStep] = useState<'catalog' | 'cart' | 'shipping' | 'payment' | 'done'>('catalog');
  const [refId, setRefId] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [shipping, setShipping] = useState<ShippingDetails>({
    fullName: '',
    phone: '',
    country: '',
    city: '',
    postalCode: '',
    streetAddress: '',
    note: '',
  });
  const [lastOrderSummary, setLastOrderSummary] = useState<{
    orderNo: string;
    total: number;
    items: number;
    giftUnlocked: boolean;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      search: debouncedSearch,
      category,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    apiFetch<StoreProductsResponse>(`/api/store/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setPageItems(res.items);
        setTotalFiltered(res.total);
        setGrandTotal(res.grandTotal);
        setTotalPages(res.totalPages);
        setCategoryCounts(res.categoryCounts);
        setPage(res.page);
      })
      .catch((err) => {
        if (!active) return;
        onNotify(err instanceof Error ? err.message : 'Unable to load store catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, page]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = cartCatalog[id];
        return product ? { product, qty } : null;
      })
      .filter((row): row is { product: BasicStoreProduct; qty: number } => row !== null);
  }, [cart, cartCatalog]);

  const giftThreshold = Math.max(1, Number(storeSettings.giftThreshold) || 3);
  const totalQty = cartEntries.reduce((sum, r) => sum + r.qty, 0);
  const subtotal = cartEntries.reduce((sum, r) => sum + r.product.price * r.qty, 0);
  const giftUnlocked = totalQty >= giftThreshold;
  const remainingForGift = Math.max(0, giftThreshold - totalQty);

  const addOne = (product: BasicStoreProduct) => {
    setCartCatalog((prev) => ({ ...prev, [product.id]: product }));
    setCart((prev) => ({ ...prev, [product.id]: (prev[product.id] ?? 0) + 1 }));
  };

  const decOne = (id: string) => {
    setCart((prev) => {
      const next = (prev[id] ?? 0) - 1;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const removeItem = (id: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleBuyNow = (product: BasicStoreProduct) => {
    addOne(product);
    setStep('cart');
  };

  const handleShippingSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !shipping.fullName.trim() ||
      !shipping.phone.trim() ||
      !shipping.country.trim() ||
      !shipping.city.trim() ||
      !shipping.postalCode.trim() ||
      !shipping.streetAddress.trim()
    ) {
      onNotify('Please complete all required delivery fields.');
      return;
    }
    setStep('payment');
  };

  const handleConfirmDemoOrder = async () => {
    if (cartEntries.length === 0) return;
    setSubmittingOrder(true);
    try {
      const summary = await onSubmitStoreOrder({
        items: cartEntries.map((entry) => ({ id: entry.product.id, qty: entry.qty })),
        shipping,
        referenceId: refId.trim(),
      });
      if (!summary) return;
      setLastOrderSummary(summary);
      setCart({});
      setCartCatalog({});
      setRefId('');
      setStep('done');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const trcAddress =
    storeSettings.trc20Address?.trim() ||
    settings.trc20Address ||
    'TDEMO0000000000000000000000000TRC20';
  const trcQrUrl = storeSettings.trc20QrDataUrl || settings.trc20QrDataUrl || null;
  const procedureLines = (storeSettings.paymentProcedure || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (step === 'catalog' || step === 'done') {
                onBack();
              } else if (step === 'cart') {
                setStep('catalog');
              } else if (step === 'shipping') {
                setStep('cart');
              } else {
                setStep('shipping');
              }
            }}
            aria-label="Back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#0f766e] cursor-pointer"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#e7f8f1] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#0b7a6f]">
                {storeSettings.badgeLabel || 'BASIC'}
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#08333a] truncate">
                {storeSettings.storeName}
              </h1>
            </div>
            <p className="text-xs text-[#6c8a8f] truncate">
              {storeSettings.subtitle} · {grandTotal.toLocaleString()} items
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStep('cart')}
          className="relative flex items-center gap-2 rounded-xl border border-[#cde7e3] bg-[#edf8f6] px-3.5 py-2.5 text-xs font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <ShoppingCart className="h-4 w-4" />
          <span className="hidden sm:inline">Cart</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0b5159] px-1 text-[10px] font-bold text-white tabular-nums">
            {totalQty}
          </span>
        </button>
      </div>

      {/* Promo Banner */}
      <div className="hero-teal-card rounded-3xl p-5 text-white card-shadow space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/25 overflow-hidden">
              {storeSettings.iconDataUrl ? (
                <img
                  src={storeSettings.iconDataUrl}
                  alt={storeSettings.storeName}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <Gift className="h-5 w-5 text-[#f6c453]" />
              )}
            </span>
            <div>
              <p className="text-sm sm:text-base font-extrabold">{storeSettings.promoTitle}</p>
              <p className="text-xs text-white/80 mt-0.5">
                Open to all members · No wallet balance required to browse or test checkout.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-bold whitespace-nowrap self-start sm:self-center">
            {giftUnlocked
              ? '🎁 1 Free Gift Unlocked'
              : `Add ${remainingForGift} more for free gift`}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              giftUnlocked ? 'bg-[#34d399]' : 'bg-[#f6c453]'
            }`}
            style={{ width: `${Math.min(100, (totalQty / giftThreshold) * 100)}%` }}
          />
        </div>
      </div>

      {/* STEP: CATALOG */}
      {step === 'catalog' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-[#dbe8e8] bg-white p-4 card-shadow">
            <div className="relative">
              <Search className="h-4 w-4 text-[#8fa8ac] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${grandTotal.toLocaleString() || '1,000'}+ tech, digital, kitchen & home essentials...`}
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] pl-10 pr-9 text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6c8a8f] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {BASIC_STORE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    category === cat
                      ? 'bg-[#0b5159] text-white'
                      : 'border border-[#dbe8e8] bg-[#f8fbfb] text-[#4e6f74] hover:border-[#0f766e]'
                  }`}
                >
                  {cat} ({(categoryCounts[cat] ?? 0).toLocaleString()})
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#6c8a8f] px-1">
            <span>
              {loading
                ? 'Loading products...'
                : `Showing ${pageItems.length} of ${totalFiltered.toLocaleString()} products`}
            </span>
            <span className="font-mono">
              Page {page} / {totalPages}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#dbe8e8] bg-white p-3 space-y-3 animate-pulse"
                >
                  <div className="aspect-square rounded-xl bg-[#edf4f4]" />
                  <div className="h-3 w-1/3 rounded bg-[#edf4f4]" />
                  <div className="h-4 w-5/6 rounded bg-[#edf4f4]" />
                  <div className="h-9 w-full rounded-xl bg-[#edf4f4]" />
                </div>
              ))}
            </div>
          ) : pageItems.length === 0 ? (
            <div className="rounded-2xl border border-[#dbe8e8] bg-white p-10 text-center text-sm text-[#6c8a8f] card-shadow">
              No matching products found. Try another keyword or category.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
              {pageItems.map((product) => {
                const qtyInCart = cart[product.id] ?? 0;
                return (
                  <div
                    key={product.id}
                    className="rounded-2xl border border-[#dbe8e8] bg-white overflow-hidden card-shadow flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-square bg-[#f4f9f9] overflow-hidden">
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#0b5159] shadow-xs">
                          {product.category}
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-[10px] font-mono text-[#6c8a8f]">{product.sku}</p>
                        <h3 className="text-xs sm:text-sm font-bold text-[#08333a] leading-snug line-clamp-2 min-h-[2.4rem]">
                          {product.name}
                        </h3>
                        <p className="text-sm sm:text-base font-extrabold text-[#0b7a6f] tabular-nums">
                          {fmt(product.price)}{' '}
                          <span className="text-[11px] font-bold text-[#5c7c81]">USDT</span>
                        </p>
                        {(product.commissionRate !== null && product.commissionRate !== undefined) ||
                        (product.expectedReturn !== null && product.expectedReturn !== undefined) ? (
                          <p className="text-[10px] font-semibold text-[#0b5159] tabular-nums">
                            {product.commissionRate !== null && product.commissionRate !== undefined
                              ? `Return: ${product.commissionRate}%`
                              : ''}
                            {product.commissionRate !== null &&
                            product.commissionRate !== undefined &&
                            product.expectedReturn !== null &&
                            product.expectedReturn !== undefined
                              ? ' · '
                              : ''}
                            {product.expectedReturn !== null && product.expectedReturn !== undefined
                              ? `Est: ${fmt(product.expectedReturn)} USDT`
                              : ''}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-3 pt-0 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => addOne(product)}
                        className="h-9 rounded-xl border border-[#cde7e3] bg-[#edf8f6] text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer"
                      >
                        {qtyInCart > 0 ? `+ Add (${qtyInCart})` : '+ Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBuyNow(product)}
                        className="h-9 rounded-xl btn-teal-primary text-[11px] font-bold text-white cursor-pointer"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dbe8e8] bg-white px-4 py-3 card-shadow text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(1)}
                  className="rounded-lg border border-[#dbe8e8] px-2.5 py-1.5 font-bold text-[#0b5159] disabled:opacity-40 cursor-pointer"
                >
                  First
                </button>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#dbe8e8] px-3 py-1.5 font-bold text-[#0b5159] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
              </div>
              <span className="font-mono font-semibold text-[#4e6f74] tabular-nums">
                Page {page} / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-[#dbe8e8] px-3 py-1.5 font-bold text-[#0b5159] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="rounded-lg border border-[#dbe8e8] px-2.5 py-1.5 font-bold text-[#0b5159] disabled:opacity-40 cursor-pointer"
                >
                  Last
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP: CART REVIEW */}
      {step === 'cart' && (
        <div className="rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-6 card-shadow space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#08333a]">
              Shopping Cart ({totalQty} {totalQty === 1 ? 'item' : 'items'})
            </h2>
            <button
              type="button"
              onClick={() => setStep('catalog')}
              className="text-xs font-bold text-[#0b5159] hover:underline cursor-pointer"
            >
              Continue shopping
            </button>
          </div>

          {cartEntries.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <ShoppingBag className="h-10 w-10 text-[#8fa8ac] mx-auto" />
              <p className="text-sm text-[#6c8a8f]">Your cart is empty.</p>
              <button
                type="button"
                onClick={() => setStep('catalog')}
                className="inline-flex items-center gap-2 rounded-xl btn-teal-primary px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                {cartEntries.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-3"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-14 w-14 rounded-xl object-cover shrink-0 border border-[#dbe8e8]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#08333a] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs font-semibold text-[#0b7a6f] tabular-nums">
                        {fmt(product.price)} USDT × {qty} = {fmt(product.price * qty)} USDT
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => decOne(product.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dbe8e8] bg-white text-[#08333a] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => addOne(product)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dbe8e8] bg-white text-[#08333a] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#fecaca] bg-[#fff1f2] text-[#be123c] cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {giftUnlocked && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#86efac] bg-[#ecfdf5] p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
                        <Gift className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-[#065f46] truncate">
                          Bonus Mystery Gift ({giftThreshold}+ Item Offer)
                        </p>
                        <p className="text-[11px] text-[#047857]">Included free with your order</p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#065f46] shrink-0">
                      0.00 USDT
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#5c7c81]">Subtotal ({totalQty} items)</span>
                  <span className="font-bold text-[#08333a] tabular-nums">{fmt(subtotal)} USDT</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5c7c81]">Free Bonus Gift</span>
                  <span className="font-bold text-[#0b7a6f]">
                    {giftUnlocked ? 'Included (0.00 USDT)' : `Add ${remainingForGift} more`}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#dbe8e8] text-base">
                  <span className="font-extrabold text-[#08333a]">Total</span>
                  <span className="font-extrabold text-[#0b5159] tabular-nums">
                    {fmt(subtotal)} USDT
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('shipping')}
                className="w-full h-12 rounded-2xl btn-teal-primary text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Enter Delivery Details</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      )}

      {/* STEP: SHIPPING DETAILS */}
      {step === 'shipping' && (
        <form
          onSubmit={handleShippingSubmit}
          className="rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-6 card-shadow space-y-4"
        >
          <div>
            <h2 className="text-lg font-extrabold text-[#08333a]">Delivery Details</h2>
            <p className="text-xs text-[#6c8a8f] mt-0.5">
              Enter your recipient and shipping details below.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={shipping.fullName}
                onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                placeholder="Recipient full name"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">Phone Number *</label>
              <input
                type="tel"
                inputMode="tel"
                required
                value={shipping.phone}
                onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                placeholder="+1 555 0100"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">Country *</label>
              <input
                type="text"
                required
                value={shipping.country}
                onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                placeholder="Country"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">City *</label>
              <input
                type="text"
                required
                value={shipping.city}
                onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                placeholder="City"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">Postal Code *</label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={shipping.postalCode}
                onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                placeholder="Postal / ZIP Code"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
                Street Delivery Address *
              </label>
              <input
                type="text"
                required
                value={shipping.streetAddress}
                onChange={(e) => setShipping({ ...shipping, streetAddress: e.target.value })}
                placeholder="House / Apt, Street, Area"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
                Delivery Note (optional)
              </label>
              <input
                type="text"
                value={shipping.note}
                onChange={(e) => setShipping({ ...shipping, note: e.target.value })}
                placeholder="Gate code or preferred delivery window"
                className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl btn-teal-primary text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue to Payment</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* STEP: PAYMENT */}
      {step === 'payment' && (
        <div className="rounded-3xl border border-[#dbe8e8] bg-white p-5 sm:p-6 card-shadow space-y-5">

          <div className="flex flex-col items-center gap-3 py-2">
            {trcQrUrl ? (
              <img
                src={trcQrUrl}
                alt="Configured TRC-20 QR"
                className="h-44 w-44 rounded-2xl border border-[#dbe8e8] object-contain bg-white p-2"
              />
            ) : (
              <DemoQrPlaceholder label="TRC-20" />
            )}

            <div className="w-full max-w-md space-y-1.5">
              <p className="text-[11px] font-bold text-[#5c7c81] text-center">
                TRON (TRC-20) Address
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 py-2.5">
                <span className="truncate font-mono text-xs text-[#08333a]">{trcAddress}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(trcAddress).catch(() => undefined);
                    onNotify('TRC-20 address copied.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0b5159] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-4 space-y-2 text-xs text-[#4e6f74]">
            <p className="font-extrabold text-[#08333a] text-sm">Payment Procedure</p>
            <div className="space-y-1.5 leading-relaxed">
              {procedureLines.length > 0 ? (
                procedureLines.map((line, i) => <p key={i}>{line}</p>)
              ) : (
                <p>
                  Confirm your total of{' '}
                  <strong className="text-[#08333a] tabular-nums">{fmt(subtotal)} USDT</strong>,
                  copy the TRC-20 address above, and submit your reference ID below.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c7c81] mb-1">
              Transaction Reference / TXID (optional)
            </label>
            <input
              type="text"
              value={refId}
              onChange={(e) => setRefId(e.target.value)}
              placeholder="e.g. TX-12345"
              className="w-full h-11 rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3 font-mono text-sm text-[#08333a] focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-3.5 text-xs text-[#4e6f74] space-y-1">
            <p className="font-bold text-[#08333a]">Shipping to:</p>
            <p>{shipping.fullName} · {shipping.phone}</p>
            <p>{shipping.streetAddress}, {shipping.city}, {shipping.postalCode}, {shipping.country}</p>
          </div>

          <button
            type="button"
            disabled={submittingOrder}
            onClick={handleConfirmDemoOrder}
            className="w-full h-12 rounded-2xl btn-teal-primary text-sm font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {submittingOrder ? 'Recording Order...' : `Confirm Order (${fmt(subtotal)} USDT)`}
          </button>
        </div>
      )}

      {/* STEP: DONE */}
      {step === 'done' && lastOrderSummary && (
        <div className="rounded-3xl border border-[#cde7e3] bg-white p-7 card-shadow text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d1fae5] text-[#059669]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-[#08333a]">Order Recorded!</h2>
            <p className="text-xs text-[#6c8a8f]">
              Order <span className="font-mono font-bold text-[#0b5159]">{lastOrderSummary.orderNo}</span> saved to your account records.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e3eeee] bg-[#f8fbfb] p-4 text-sm space-y-1.5 max-w-sm mx-auto">
            <div className="flex justify-between">
              <span className="text-[#5c7c81]">Items Ordered</span>
              <span className="font-bold text-[#08333a] tabular-nums">{lastOrderSummary.items}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5c7c81]">Total Amount</span>
              <span className="font-bold text-[#0b5159] tabular-nums">{fmt(lastOrderSummary.total)} USDT</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5c7c81]">Free Bonus Gift</span>
              <span className="font-bold text-[#059669]">
                {lastOrderSummary.giftUnlocked ? '🎁 Unlocked (Free)' : 'Not reached'}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('catalog')}
              className="rounded-xl border border-[#dbe8e8] bg-white px-5 py-2.5 text-sm font-bold text-[#0b5159] cursor-pointer hover:border-[#0f766e]"
            >
              Browse More
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl btn-teal-primary px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Back to Workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
