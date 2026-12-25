import { FormEvent, useState } from 'react';
import { Pencil, Trash2, Upload, X, Check } from 'lucide-react';
import {
  BasicStoreCategory,
  BasicStoreProduct,
  CatalogItem,
  TierSpec,
} from '../types';
import { BASIC_STORE_CATEGORIES } from '../data/basicStoreCatalog';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function readImageAsDataUrl(file: File, onLoaded: (url: string) => void): void {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onLoaded(reader.result);
  };
  reader.readAsDataURL(file);
}

function calcExpectedFromRate(priceStr: string, rateStr: string): string {
  const p = Number(priceStr);
  const r = Number(rateStr);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(r) || r < 0) return '';
  return String(round2(p + (p * r) / 100));
}

function calcRateFromExpected(priceStr: string, expectedStr: string): string {
  const p = Number(priceStr);
  const e = Number(expectedStr);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(e) || e <= 0) return '';
  return String(round2(Math.max(0, ((e - p) / p) * 100)));
}

/* -------------------------------------------------------------------------- */
/* VIP TIER PRODUCTS FULL ADD / EDIT PANEL                                    */
/* -------------------------------------------------------------------------- */
interface VipProductsEditorProps {
  tiers: TierSpec[];
  catalogProducts: Record<TierSpec['id'], CatalogItem[]>;
  onAddProduct: (tierId: TierSpec['id'], item: CatalogItem) => void;
  onUpdateProduct: (tierId: TierSpec['id'], itemId: string, patch: Partial<CatalogItem>) => void;
  onDeleteProduct: (tierId: TierSpec['id'], itemId: string) => void;
  onNotify: (msg: string) => void;
}

interface VipDraft {
  name: string;
  sku: string;
  category: string;
  description: string;
  basePrice: string;
  commissionRate: string;
  expectedReturn: string;
  defaultQty: string;
  image: string;
}

export function VipProductsEditor({
  tiers,
  catalogProducts,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onNotify,
}: VipProductsEditorProps) {
  const [productTier, setProductTier] = useState<TierSpec['id']>('VIP 1');
  const [vipProdSearch, setVipProdSearch] = useState('');

  const activeTierSpec = tiers.find((t) => t.id === productTier);
  const defaultTierRate = activeTierSpec?.ratePercent ?? 4;

  // Add form state
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCat, setNewCat] = useState('General');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newRate, setNewRate] = useState('');
  const [newExpected, setNewExpected] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newImg, setNewImg] = useState('');

  // Inline editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<VipDraft | null>(null);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const price = Number(newPrice);
    if (!newName.trim() || !Number.isFinite(price) || price <= 0) {
      onNotify('Enter a product name and valid unit price.');
      return;
    }
    const parsedRate =
      newRate.trim() !== '' && Number.isFinite(Number(newRate)) ? round2(Number(newRate)) : null;
    const parsedExpected =
      newExpected.trim() !== '' && Number.isFinite(Number(newExpected))
        ? round2(Number(newExpected))
        : parsedRate !== null
          ? round2(price + (price * parsedRate) / 100)
          : null;

    const fallbackImg =
      catalogProducts[productTier]?.[0]?.image ?? '/src/assets/images/prod_desk_lamp_1798122712845.jpg';

    onAddProduct(productTier, {
      id: `prod-${Date.now()}`,
      sku:
        newSku.trim() ||
        `${productTier.replace(' ', '')}-${Math.floor(100 + Math.random() * 899)}`,
      name: newName.trim(),
      category: newCat.trim() || 'General',
      description: newDesc.trim(),
      basePrice: round2(price),
      commissionRate: parsedRate,
      expectedReturn: parsedExpected,
      defaultQty: Math.max(1, Math.floor(Number(newQty) || 1)),
      image: newImg || fallbackImg,
    });
    setNewName('');
    setNewSku('');
    setNewDesc('');
    setNewPrice('');
    setNewRate('');
    setNewExpected('');
    setNewQty('1');
    setNewImg('');
  };

  const startEdit = (item: CatalogItem) => {
    const rateVal =
      item.commissionRate !== null && item.commissionRate !== undefined
        ? String(item.commissionRate)
        : '';
    const expVal =
      item.expectedReturn !== null && item.expectedReturn !== undefined
        ? String(item.expectedReturn)
        : '';
    setEditingId(item.id);
    setDraft({
      name: item.name,
      sku: item.sku,
      category: item.category,
      description: item.description ?? '',
      basePrice: String(item.basePrice),
      commissionRate: rateVal,
      expectedReturn: expVal,
      defaultQty: String(item.defaultQty ?? 1),
      image: item.image,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveEdit = (item: CatalogItem) => {
    if (!draft) return;
    const price = Number(draft.basePrice);
    if (!draft.name.trim() || !Number.isFinite(price) || price <= 0) {
      onNotify('Enter a valid product name and price.');
      return;
    }
    const rateVal =
      draft.commissionRate.trim() !== '' && Number.isFinite(Number(draft.commissionRate))
        ? round2(Number(draft.commissionRate))
        : null;
    const expVal =
      draft.expectedReturn.trim() !== '' && Number.isFinite(Number(draft.expectedReturn))
        ? round2(Number(draft.expectedReturn))
        : rateVal !== null
          ? round2(price + (price * rateVal) / 100)
          : null;

    onUpdateProduct(productTier, item.id, {
      name: draft.name.trim(),
      sku: draft.sku.trim() || item.sku,
      category: draft.category.trim() || 'General',
      description: draft.description.trim(),
      basePrice: round2(price),
      commissionRate: rateVal,
      expectedReturn: expVal,
      defaultQty: Math.max(1, Math.floor(Number(draft.defaultQty) || 1)),
      image: draft.image || item.image,
    });
    onNotify(`Saved changes to "${draft.name.trim()}".`);
    cancelEdit();
  };

  const visibleItems = (catalogProducts[productTier] ?? []).filter((item) => {
    const q = vipProdSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#08333a]">VIP Tier Products</h3>
          <p className="text-xs text-[#6c8a8f]">
            Add or edit name, SKU, image, price, return %, expected return, and description across VIP 1, VIP 2 &amp; VIP 3. Every change alerts your Telegram bot.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {(['VIP 1', 'VIP 2', 'VIP 3'] as TierSpec['id'][]).map((tid) => (
            <button
              key={tid}
              type="button"
              onClick={() => {
                setProductTier(tid);
                setVipProdSearch('');
                cancelEdit();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                productTier === tid ? 'bg-[#0b5159] text-white' : 'bg-[#f1f7f7] text-[#4e6f74]'
              }`}
            >
              {tid} ({(catalogProducts[tid] ?? []).length})
            </button>
          ))}
        </div>
      </div>

      {/* Add New VIP Product */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-2xl border border-[#dbe8e8] bg-white p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#08333a]">Add New Product to {productTier}</p>
          <span className="text-[11px] font-semibold text-[#0b7a6f]">
            Tier default return: {defaultTierRate}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="col-span-2">
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Product Name</label>
            <input
              type="text"
              placeholder="e.g. Titanium ANC Headset"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">SKU</label>
            <input
              type="text"
              placeholder="Optional"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Category</label>
            <input
              type="text"
              placeholder="Category"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Price (USDT)</label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="100.00"
              value={newPrice}
              onChange={(e) => {
                const v = e.target.value;
                setNewPrice(v);
                if (newRate.trim() !== '') {
                  setNewExpected(calcExpectedFromRate(v, newRate));
                } else {
                  setNewExpected(calcExpectedFromRate(v, String(defaultTierRate)));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
              Return % (optional)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder={String(defaultTierRate)}
              value={newRate}
              onChange={(e) => {
                const v = e.target.value;
                setNewRate(v);
                if (v.trim() !== '') {
                  setNewExpected(calcExpectedFromRate(newPrice, v));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
              Expected Return (USDT)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder="Auto-calculated"
              value={newExpected}
              onChange={(e) => {
                const v = e.target.value;
                setNewExpected(v);
                if (v.trim() !== '') {
                  setNewRate(calcRateFromExpected(newPrice, v));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono text-[#0b7a6f] font-semibold focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Default Qty</label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <div className="col-span-2 sm:col-span-3">
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Description</label>
            <input
              type="text"
              placeholder="Short product description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div className="col-span-2 sm:col-span-1 flex items-end">
            <label className="w-full flex items-center justify-center gap-1.5 h-9 rounded-lg border border-[#dbe8e8] bg-[#f8fbfb] text-[11px] font-semibold text-[#0b5159] cursor-pointer hover:border-[#0f766e]">
              <Upload className="h-3.5 w-3.5" />
              <span>{newImg ? 'Photo ready' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readImageAsDataUrl(file, setNewImg);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {newImg && (
            <img
              src={newImg}
              alt="New product preview"
              className="h-10 w-10 rounded-lg object-cover border border-[#dbe8e8]"
            />
          )}
          <button
            type="submit"
            className="h-9 px-4 rounded-lg btn-teal-primary text-white text-xs font-bold cursor-pointer"
          >
            Add Product to {productTier}
          </button>
        </div>
      </form>

      {/* Search */}
      <input
        type="text"
        value={vipProdSearch}
        onChange={(e) => setVipProdSearch(e.target.value)}
        placeholder={`Search ${(catalogProducts[productTier] ?? []).length} products in ${productTier}...`}
        className="w-full h-9 rounded-xl border border-[#dbe8e8] bg-white px-3 text-xs text-[#08333a] focus:border-[#0f766e] focus:outline-none"
      />

      {/* Existing VIP Products List */}
      <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
        {visibleItems.map((item) => {
          const isEditing = editingId === item.id && draft !== null;
          const effRate = item.commissionRate ?? defaultTierRate;
          const effExpected =
            item.expectedReturn ?? round2(item.basePrice + (item.basePrice * effRate) / 100);

          if (isEditing && draft) {
            return (
              <div
                key={item.id}
                className="rounded-2xl border-2 border-[#14b8a6] bg-[#f4fbfa] p-3.5 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={draft.image}
                      alt={draft.name}
                      className="h-11 w-11 rounded-xl object-cover border border-[#cde7e3] bg-white shrink-0"
                    />
                    <div>
                      <p className="font-extrabold text-[#08333a]">Editing {item.sku}</p>
                      <p className="text-[10px] text-[#5c7c81]">
                        Click Save Changes to update database &amp; notify Telegram.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-[#dbe8e8] text-[#4e6f74] cursor-pointer"
                    aria-label="Cancel edit"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Name</label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">SKU</label>
                    <input
                      type="text"
                      value={draft.sku}
                      onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Category</label>
                    <input
                      type="text"
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Price (USDT)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      value={draft.basePrice}
                      onChange={(e) => {
                        const v = e.target.value;
                        const nextExp =
                          draft.commissionRate.trim() !== ''
                            ? calcExpectedFromRate(v, draft.commissionRate)
                            : draft.expectedReturn;
                        setDraft({ ...draft, basePrice: v, expectedReturn: nextExp });
                      }}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
                      Return % (blank = tier)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      placeholder={String(defaultTierRate)}
                      value={draft.commissionRate}
                      onChange={(e) => {
                        const v = e.target.value;
                        setDraft({
                          ...draft,
                          commissionRate: v,
                          expectedReturn:
                            v.trim() !== '' ? calcExpectedFromRate(draft.basePrice, v) : '',
                        });
                      }}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
                      Expected Return (USDT)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      placeholder="Auto"
                      value={draft.expectedReturn}
                      onChange={(e) => {
                        const v = e.target.value;
                        setDraft({
                          ...draft,
                          expectedReturn: v,
                          commissionRate:
                            v.trim() !== '' ? calcRateFromExpected(draft.basePrice, v) : '',
                        });
                      }}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#0b7a6f] font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Qty</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={draft.defaultQty}
                      onChange={(e) => setDraft({ ...draft, defaultQty: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Description</label>
                    <input
                      type="text"
                      value={draft.description}
                      onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a]"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex items-end">
                    <label className="w-full flex items-center justify-center gap-1 h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[11px] font-semibold text-[#0b5159] cursor-pointer">
                      <Upload className="h-3 w-3" />
                      <span>Replace Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            readImageAsDataUrl(file, (url) =>
                              setDraft((prev) => (prev ? { ...prev, image: url } : prev))
                            );
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="h-8 px-3 rounded-lg border border-[#dbe8e8] bg-white text-xs font-semibold text-[#4e6f74] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEdit(item)}
                    className="inline-flex items-center gap-1 h-8 px-3.5 rounded-lg btn-teal-primary text-white text-xs font-bold cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Changes
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-3"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-12 w-12 rounded-xl object-cover border border-[#dbe8e8] bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <p className="text-xs font-bold text-[#08333a] truncate">{item.name}</p>
                  <span className="text-[10px] font-mono text-[#6c8a8f]">{item.sku}</span>
                </div>
                <p className="text-[11px] text-[#4e6f74] mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 font-mono">
                  <span>Price: {item.basePrice.toFixed(2)}</span>
                  <span className="text-[#0b7a6f] font-semibold">
                    Return: {effRate}%{item.commissionRate !== null && item.commissionRate !== undefined ? ' (custom)' : ''}
                  </span>
                  <span className="text-[#0b5159] font-semibold">
                    Expected: {effExpected.toFixed(2)} USDT
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#cde7e3] bg-[#edf8f6] text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteProduct(productTier, item.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff1f2] text-[#be123c] cursor-pointer"
                  aria-label="Delete product"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ESSENTIALS STORE PRODUCTS FULL ADD / EDIT PANEL                            */
/* -------------------------------------------------------------------------- */
interface StoreProductsEditorProps {
  items: BasicStoreProduct[];
  basicStoreTotal: number;
  bsFilteredTotal: number;
  bsTotalPages: number;
  bsPage: number;
  bsSearch: string;
  bsCategoryFilter: BasicStoreCategory;
  bsLoading: boolean;
  onSearchChange: (v: string) => void;
  onCategoryChange: (c: BasicStoreCategory) => void;
  onPageChange: (p: number) => void;
  onReload: () => void;
  onAddBasicProduct: (item: BasicStoreProduct) => void;
  onUpdateBasicProduct: (itemId: string, patch: Partial<BasicStoreProduct>) => void;
  onDeleteBasicProduct: (itemId: string) => void;
  onResetBasicProducts: () => void;
  onNotify: (msg: string) => void;
}

interface StoreDraft {
  name: string;
  sku: string;
  category: Exclude<BasicStoreCategory, 'All'>;
  price: string;
  commissionRate: string;
  expectedReturn: string;
  description: string;
  image: string;
}

export function StoreProductsEditor({
  items,
  basicStoreTotal,
  bsFilteredTotal,
  bsTotalPages,
  bsPage,
  bsSearch,
  bsCategoryFilter,
  bsLoading,
  onSearchChange,
  onCategoryChange,
  onPageChange,
  onReload,
  onAddBasicProduct,
  onUpdateBasicProduct,
  onDeleteBasicProduct,
  onResetBasicProducts,
  onNotify,
}: StoreProductsEditorProps) {
  const editableCats = BASIC_STORE_CATEGORIES.filter(
    (c): c is Exclude<BasicStoreCategory, 'All'> => c !== 'All'
  );
  const safeBsPage = Math.min(bsPage, Math.max(1, bsTotalPages));

  // Add form state
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] =
    useState<Exclude<BasicStoreCategory, 'All'>>('Home Needs');
  const [newPrice, setNewPrice] = useState('');
  const [newRate, setNewRate] = useState('');
  const [newExpected, setNewExpected] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImg, setNewImg] = useState('');

  // Inline editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StoreDraft | null>(null);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const price = Number(newPrice);
    if (!newName.trim() || !Number.isFinite(price) || price <= 0) {
      onNotify('Enter a product name and valid price in USDT.');
      return;
    }
    const parsedRate =
      newRate.trim() !== '' && Number.isFinite(Number(newRate)) ? round2(Number(newRate)) : null;
    const parsedExpected =
      newExpected.trim() !== '' && Number.isFinite(Number(newExpected))
        ? round2(Number(newExpected))
        : parsedRate !== null
          ? round2(price + (price * parsedRate) / 100)
          : null;
    const fallbackImg =
      items[0]?.image ?? '/src/assets/images/prod_desk_lamp_1798122712845.jpg';

    onAddBasicProduct({
      id: `bs-custom-${Date.now()}`,
      sku: newSku.trim() || `ES-${Math.floor(1000 + Math.random() * 8999)}`,
      name: newName.trim(),
      category: newCategory,
      price: round2(price),
      commissionRate: parsedRate,
      expectedReturn: parsedExpected,
      description: newDesc.trim() || 'Store essential item.',
      image: newImg || fallbackImg,
    });
    setNewName('');
    setNewSku('');
    setNewPrice('');
    setNewRate('');
    setNewExpected('');
    setNewDesc('');
    setNewImg('');
    onPageChange(1);
    setTimeout(onReload, 350);
  };

  const startEdit = (item: BasicStoreProduct) => {
    setEditingId(item.id);
    setDraft({
      name: item.name,
      sku: item.sku,
      category: item.category,
      price: String(item.price),
      commissionRate:
        item.commissionRate !== null && item.commissionRate !== undefined
          ? String(item.commissionRate)
          : '',
      expectedReturn:
        item.expectedReturn !== null && item.expectedReturn !== undefined
          ? String(item.expectedReturn)
          : '',
      description: item.description,
      image: item.image,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveEdit = (item: BasicStoreProduct) => {
    if (!draft) return;
    const price = Number(draft.price);
    if (!draft.name.trim() || !Number.isFinite(price) || price <= 0) {
      onNotify('Enter a valid store product name and price.');
      return;
    }
    const rateVal =
      draft.commissionRate.trim() !== '' && Number.isFinite(Number(draft.commissionRate))
        ? round2(Number(draft.commissionRate))
        : null;
    const expVal =
      draft.expectedReturn.trim() !== '' && Number.isFinite(Number(draft.expectedReturn))
        ? round2(Number(draft.expectedReturn))
        : rateVal !== null
          ? round2(price + (price * rateVal) / 100)
          : null;

    onUpdateBasicProduct(item.id, {
      name: draft.name.trim(),
      sku: draft.sku.trim() || item.sku,
      category: draft.category,
      price: round2(price),
      commissionRate: rateVal,
      expectedReturn: expVal,
      description: draft.description.trim(),
      image: draft.image || item.image,
    });
    onNotify(`Saved changes to "${draft.name.trim()}".`);
    cancelEdit();
    setTimeout(onReload, 350);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#08333a]">
            Essentials Store Products ({basicStoreTotal.toLocaleString()})
          </h3>
          <p className="text-xs text-[#6c8a8f]">
            Add or edit name, SKU, photo, price, return %, expected return, and description. Every change alerts your Telegram bot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onResetBasicProducts();
            onPageChange(1);
            setTimeout(onReload, 350);
          }}
          className="rounded-lg border border-[#dbe8e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0b5159] hover:border-[#0f766e] cursor-pointer"
        >
          Reset Default (1,080)
        </button>
      </div>

      {/* Add Store Product Form */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-2xl border border-[#dbe8e8] bg-white p-4 space-y-3"
      >
        <p className="text-xs font-extrabold text-[#08333a]">Add New Store Product</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="col-span-2">
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Product Name</label>
            <input
              type="text"
              placeholder="Product name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">SKU</label>
            <input
              type="text"
              placeholder="Optional"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Category</label>
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as Exclude<BasicStoreCategory, 'All'>)
              }
              className="w-full h-9 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
            >
              {editableCats.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Price (USDT)</label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="25.00"
              value={newPrice}
              onChange={(e) => {
                const v = e.target.value;
                setNewPrice(v);
                if (newRate.trim() !== '') {
                  setNewExpected(calcExpectedFromRate(v, newRate));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
              Return % (optional)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder="e.g. 5"
              value={newRate}
              onChange={(e) => {
                const v = e.target.value;
                setNewRate(v);
                if (v.trim() !== '') {
                  setNewExpected(calcExpectedFromRate(newPrice, v));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
              Expected Return (USDT)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder="Optional"
              value={newExpected}
              onChange={(e) => {
                const v = e.target.value;
                setNewExpected(v);
                if (v.trim() !== '') {
                  setNewRate(calcRateFromExpected(newPrice, v));
                }
              }}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 font-mono text-[#0b7a6f] font-semibold focus:border-[#0f766e] focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <label className="w-full flex items-center justify-center gap-1.5 h-9 rounded-lg border border-[#dbe8e8] bg-[#f8fbfb] text-[11px] font-semibold text-[#0b5159] cursor-pointer hover:border-[#0f766e]">
              <Upload className="h-3.5 w-3.5" />
              <span>{newImg ? 'Photo ready' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readImageAsDataUrl(file, setNewImg);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="col-span-2 sm:col-span-4">
            <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Short Description</label>
            <input
              type="text"
              placeholder="Short description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#dbe8e8] px-2.5 focus:border-[#0f766e] focus:outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg btn-teal-primary text-white text-xs font-bold cursor-pointer"
        >
          Add Store Product
        </button>
      </form>

      {/* Search & Category Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <input
          type="text"
          placeholder="Search name, SKU, or description..."
          value={bsSearch}
          onChange={(e) => {
            onSearchChange(e.target.value);
            onPageChange(1);
          }}
          className="sm:col-span-2 h-9 rounded-xl border border-[#dbe8e8] bg-white px-3 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
        />
        <select
          value={bsCategoryFilter}
          onChange={(e) => {
            onCategoryChange(e.target.value as BasicStoreCategory);
            onPageChange(1);
          }}
          className="h-9 rounded-xl border border-[#dbe8e8] bg-white px-2.5 text-[#08333a] focus:border-[#0f766e] focus:outline-none"
        >
          {BASIC_STORE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Product List */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-6 text-center text-xs text-[#6c8a8f]">
          No products match your filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isEditing = editingId === item.id && draft !== null;
            if (isEditing && draft) {
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border-2 border-[#14b8a6] bg-[#f4fbfa] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={draft.image}
                        alt={draft.name}
                        className="h-11 w-11 rounded-xl object-cover border border-[#cde7e3] bg-white shrink-0"
                      />
                      <div>
                        <p className="font-extrabold text-[#08333a]">Editing {item.sku}</p>
                        <p className="text-[10px] text-[#5c7c81]">
                          Click Save Changes to update database &amp; notify Telegram.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-[#dbe8e8] text-[#4e6f74] cursor-pointer"
                      aria-label="Cancel edit"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Name</label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">SKU</label>
                      <input
                        type="text"
                        value={draft.sku}
                        onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Category</label>
                      <select
                        value={draft.category}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            category: e.target.value as Exclude<BasicStoreCategory, 'All'>,
                          })
                        }
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-1.5 text-[#08333a]"
                      >
                        {editableCats.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Price (USDT)</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={draft.price}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDraft({
                            ...draft,
                            price: v,
                            expectedReturn:
                              draft.commissionRate.trim() !== ''
                                ? calcExpectedFromRate(v, draft.commissionRate)
                                : draft.expectedReturn,
                          });
                        }}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Return %</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        value={draft.commissionRate}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDraft({
                            ...draft,
                            commissionRate: v,
                            expectedReturn:
                              v.trim() !== '' ? calcExpectedFromRate(draft.price, v) : '',
                          });
                        }}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#08333a]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">
                        Expected Return (USDT)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        value={draft.expectedReturn}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDraft({
                            ...draft,
                            expectedReturn: v,
                            commissionRate:
                              v.trim() !== '' ? calcRateFromExpected(draft.price, v) : '',
                          });
                        }}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 font-mono text-[#0b7a6f] font-semibold"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="w-full flex items-center justify-center gap-1 h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[11px] font-semibold text-[#0b5159] cursor-pointer">
                        <Upload className="h-3 w-3" />
                        <span>Replace Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              readImageAsDataUrl(file, (url) =>
                                setDraft((prev) => (prev ? { ...prev, image: url } : prev))
                              );
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <div className="col-span-2 sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-[#5c7c81] mb-0.5">Description</label>
                      <input
                        type="text"
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        className="w-full h-8 rounded-lg border border-[#dbe8e8] bg-white px-2 text-[#08333a]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="h-8 px-3 rounded-lg border border-[#dbe8e8] bg-white text-xs font-semibold text-[#4e6f74] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(item)}
                      className="inline-flex items-center gap-1 h-8 px-3.5 rounded-lg btn-teal-primary text-white text-xs font-bold cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save Changes
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-3"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-12 w-12 rounded-xl object-cover border border-[#dbe8e8] bg-white shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <p className="text-xs font-bold text-[#08333a] truncate">{item.name}</p>
                    <span className="text-[10px] font-mono text-[#6c8a8f]">{item.sku}</span>
                    <span className="text-[10px] font-semibold text-[#0b5159]">{item.category}</span>
                  </div>
                  <p className="text-[11px] text-[#4e6f74] mt-0.5 flex flex-wrap gap-x-3 font-mono">
                    <span>Price: {item.price.toFixed(2)} USDT</span>
                    {item.commissionRate !== null && item.commissionRate !== undefined && (
                      <span className="text-[#0b7a6f] font-semibold">
                        Return: {item.commissionRate}%
                      </span>
                    )}
                    {item.expectedReturn !== null && item.expectedReturn !== undefined && (
                      <span className="text-[#0b5159] font-semibold">
                        Expected: {item.expectedReturn.toFixed(2)} USDT
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#cde7e3] bg-[#edf8f6] text-[11px] font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteBasicProduct(item.id);
                      setTimeout(onReload, 300);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff1f2] text-[#be123c] cursor-pointer"
                    aria-label="Delete store product"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {bsTotalPages > 1 && (
        <div className="flex items-center justify-between gap-2 pt-2 text-xs">
          <span className="text-[#6c8a8f]">
            {bsLoading
              ? 'Loading...'
              : `${bsFilteredTotal.toLocaleString()} item${bsFilteredTotal === 1 ? '' : 's'} · Page ${safeBsPage} of ${bsTotalPages}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeBsPage <= 1}
              onClick={() => onPageChange(Math.max(1, safeBsPage - 1))}
              className="h-8 px-3 rounded-lg border border-[#dbe8e8] bg-white font-semibold text-[#0b5159] disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safeBsPage >= bsTotalPages}
              onClick={() => onPageChange(Math.min(bsTotalPages, safeBsPage + 1))}
              className="h-8 px-3 rounded-lg border border-[#dbe8e8] bg-white font-semibold text-[#0b5159] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
