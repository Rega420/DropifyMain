import { SEED_VIP_PRODUCTS } from './vipCatalogData.ts';
export { SEED_VIP_PRODUCTS };

export const SEED_SITE_SETTINGS = {
  id: 'primary',
  brandName: 'DropifyCommerce',
  announcement: 'Welcome to DropifyCommerce',
  logoDataUrl: null as string | null,
  trc20Address: 'TDEMO0000000000000000000000000TRC20',
  bep20Address: '0x0000000000000000000000000000000BEP20',
  trc20QrDataUrl: null as string | null,
  bep20QrDataUrl: null as string | null,
  supportLabel: 'Telegram Support',
  supportUrl: 'https://t.me/Shiba91',
  supportEmail: 'shibaoffice788@gmail.com',
  serviceHours: '24 Hours',
  paymentInstructions:
    'Select TRC-20 or BEP-20, enter the amount, and submit your reference ID for Admin review.',
  referralNote: 'Share your invitation code or link to build your Level 1–3 team.',
};

export const SEED_STORE_SETTINGS = {
  id: 'primary',
  enabled: true,
  storeName: 'Essentials Store 🎁',
  badgeLabel: 'BASIC',
  subtitle: 'Open to everyone · 0.00 USDT balance required',
  iconDataUrl: null as string | null,
  promoTitle: 'Order 3 Products at Once — Unlock 1 Free Bonus Gift!',
  giftThreshold: 3,
  trc20Address: '',
  trc20QrDataUrl: null as string | null,
  paymentProcedure:
    '1. Confirm your order total and gift status.\n2. Copy the TRC-20 network address shown above or scan the QR code.\n3. Ensure you select the TRON (TRC-20) network when sending USDT.\n4. Enter your transaction reference (TXID) below and confirm your order.',
};

export const SEED_VIP_TIERS = [
  {
    id: 'VIP 1' as const,
    name: 'Starter Market',
    subtitle: 'Standard catalog orders',
    rangeLabel: '20 – 498 USDT',
    minBalance: 20,
    ratePercent: 4,
    maxOrders: 25,
    enabled: true,
    accentBg: 'bg-[#e5f1f6]',
    accentText: 'text-[#1c5f7a]',
    iconDataUrl: null as string | null,
    code: 'SM',
    sortOrder: 1,
    sampleTasks: [
      { id: 't1', title: 'Minimalist Ceramic Desk Lamp', sku: 'SM-1042', value: 48 },
      { id: 't2', title: 'Wireless Charging Valet Tray', sku: 'SM-1089', value: 72 },
      { id: 't3', title: 'Ergonomic Aluminum Laptop Riser', sku: 'SM-1114', value: 64 },
    ],
  },
  {
    id: 'VIP 2' as const,
    name: 'Wholesale Hub',
    subtitle: 'Bulk merchant bundles',
    rangeLabel: '499 – 998 USDT',
    minBalance: 499,
    ratePercent: 8,
    maxOrders: 25,
    enabled: true,
    accentBg: 'bg-[#fef3dc]',
    accentText: 'text-[#a36205]',
    iconDataUrl: null as string | null,
    code: 'WH',
    sortOrder: 2,
    sampleTasks: [
      { id: 't4', title: 'Smart Home Sensor Kit (10-pack)', sku: 'WH-2019', value: 180 },
      { id: 't5', title: 'Canvas Commuter Backpack Batch', sku: 'WH-2044', value: 240 },
      { id: 't6', title: 'Acoustic Felt Desk Panels (Set)', sku: 'WH-2091', value: 155 },
    ],
  },
  {
    id: 'VIP 3' as const,
    name: 'Global Exchange',
    subtitle: 'Cross-border fulfillment',
    rangeLabel: '999+ USDT',
    minBalance: 999,
    ratePercent: 12,
    maxOrders: 25,
    enabled: true,
    accentBg: 'bg-[#fde9ec]',
    accentText: 'text-[#b4233d]',
    iconDataUrl: null as string | null,
    code: 'GE',
    sortOrder: 3,
    sampleTasks: [
      { id: 't7', title: 'Studio Reference Monitor Pair', sku: 'GE-3012', value: 390 },
      { id: 't8', title: 'Commercial Espresso Grinder Unit', sku: 'GE-3056', value: 460 },
      { id: 't9', title: 'Portable Field Lighting Rig', sku: 'GE-3088', value: 320 },
    ],
  },
];

export const SEED_INVITES = [
  { code: 'DEMO-2026', createdBy: 'Admin', maxUses: 100, uses: 0, active: true },
  { code: 'DROP-7842', createdBy: 'Admin', maxUses: 5, uses: 0, active: true },
];

export const SEED_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    title: 'Welcome to DropifyCommerce',
    message:
      'Complete workspace tiers in Menu once your balance meets the tier requirement. Deposits and payment requests stay Pending until reviewed in Admin.',
    author: 'Admin',
  },
];

export const SEED_NOTICES = [
  {
    id: 'notice-1',
    title: 'A Note From DropifyCommerce',
    message:
      'Your account is backed by persistent database storage. Balances and deposit settings are managed strictly by authenticated administrators.',
    targetEmail: 'all',
  },
];

import { buildUniqueStoreCatalog } from './catalogGenerator.ts';

export function buildSeedStoreProducts() {
  return buildUniqueStoreCatalog(1080);
}
