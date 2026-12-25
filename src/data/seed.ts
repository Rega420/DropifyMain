import {
  ActivityEvent,
  AnnouncementEntry,
  CatalogItem,
  DemoOrderRecord,
  DemoTransaction,
  DemoUser,
  InviteCodeEntry,
  PersonalNotice,
  SiteSettings,
  TierSpec,
  UserActivityLog,
} from '../types';
import backpackImg from '../assets/images/prod_backpack_1798122750861.jpg';
import deskLampImg from '../assets/images/prod_desk_lamp_1798122712845.jpg';
import espressoGrinderImg from '../assets/images/prod_espresso_grinder_1798122712666.jpg';
import headphonesImg from '../assets/images/prod_headphones_1798122714049.jpg';
import laptopProImg from '../assets/images/prod_laptop_pro_1798122714852.jpg';
import pourOverImg from '../assets/images/prod_pour_over_1798122751567.jpg';
import sensorKitImg from '../assets/images/prod_sensor_kit_1798122750785.jpg';
import smartWatchImg from '../assets/images/prod_smart_watch_1798122713222.jpg';
import speakerImg from '../assets/images/prod_speaker_1798122717845.jpg';
import tableClockImg from '../assets/images/prod_table_clock_1798122750640.jpg';

export const TIER_SPECS: TierSpec[] = [
  {
    id: 'VIP 1',
    name: 'Starter Market',
    subtitle: 'Standard catalog orders ',
    rangeLabel: '20 – 498 USDT',
    minBalance: 20,
    ratePercent: 4,
    accentBg: 'bg-[#e5f1f6]',
    accentText: 'text-[#1c5f7a]',
    code: 'SM',
    sampleTasks: [
      { id: 't1', title: 'Minimalist Ceramic Desk Lamp', sku: 'SM-1042', value: 48 },
      { id: 't2', title: 'Wireless Charging Valet Tray', sku: 'SM-1089', value: 72 },
      { id: 't3', title: 'Ergonomic Aluminum Laptop Riser', sku: 'SM-1114', value: 64 },
    ],
  },
  {
    id: 'VIP 2',
    name: 'Wholesale Hub',
    subtitle: 'Bulk merchant bundles',
    rangeLabel: '499 – 998 USDT',
    minBalance: 499,
    ratePercent: 8,
    accentBg: 'bg-[#fef3dc]',
    accentText: 'text-[#a36205]',
    code: 'WH',
    sampleTasks: [
      { id: 't4', title: 'Smart Home Sensor Kit (10-pack)', sku: 'WH-2019', value: 180 },
      { id: 't5', title: 'Canvas Commuter Backpack Batch', sku: 'WH-2044', value: 240 },
      { id: 't6', title: 'Acoustic Felt Desk Panels (Set)', sku: 'WH-2091', value: 155 },
    ],
  },
  {
    id: 'VIP 3',
    name: 'Global Exchange',
    subtitle: 'Cross-border fulfillment',
    rangeLabel: '999+ USDT',
    minBalance: 999,
    ratePercent: 12,
    accentBg: 'bg-[#fde9ec]',
    accentText: 'text-[#b4233d]',
    code: 'GE',
    sampleTasks: [
      { id: 't7', title: 'Studio Reference Monitor Pair', sku: 'GE-3012', value: 390 },
      { id: 't8', title: 'Commercial Espresso Grinder Unit', sku: 'GE-3056', value: 460 },
      { id: 't9', title: 'Portable Field Lighting Rig', sku: 'GE-3088', value: 320 },
    ],
  },
];

export const INITIAL_CATALOG_PRODUCTS: Record<TierSpec['id'], CatalogItem[]> = {
  'VIP 1': [
    { id: 'p1', sku: 'SM-101', name: 'Ceramic Desk Lamp', category: 'Home', description: 'Warm matte ceramic lighting unit', basePrice: 18.5, defaultQty: 1, image: deskLampImg },
    { id: 'p2', sku: 'SM-102', name: 'Wireless Mini Speaker', category: 'Audio', description: 'Compact stereo desk speaker', basePrice: 24.9, defaultQty: 1, image: speakerImg },
    { id: 'p3', sku: 'SM-103', name: 'Slim Laptop Workstation', category: 'Desk', description: 'Portable workspace computer unit', basePrice: 31.2, defaultQty: 1, image: laptopProImg },
    { id: 'p4', sku: 'SM-104', name: 'Daily Smart Tracker', category: 'Wearable', description: 'Minimalist activity watch', basePrice: 42.0, defaultQty: 1, image: smartWatchImg },
    { id: 'p5', sku: 'SM-105', name: 'Studio Wireless Headphones', category: 'Audio', description: 'Closed-back over-ear headset', basePrice: 15.8, defaultQty: 1, image: headphonesImg },
    { id: 'p6', sku: 'SM-106', name: 'Minimalist Table Clock', category: 'Home', description: 'Brushed metal silent timepiece', basePrice: 27.4, defaultQty: 1, image: tableClockImg },
  ],
  'VIP 2': [
    { id: 'p7', sku: 'WH-201', name: 'Commuter Backpack Pack', category: 'Bulk', description: 'Water-resistant merchant pack', basePrice: 168.0, defaultQty: 1, image: backpackImg },
    { id: 'p8', sku: 'WH-202', name: 'Smart Home Sensor Kit', category: 'Tech', description: 'Multi-room connected kit', basePrice: 142.5, defaultQty: 1, image: sensorKitImg },
    { id: 'p9', sku: 'WH-203', name: 'Barista Pour-Over Set', category: 'Kitchen', description: 'Borosilicate carafe and dripper', basePrice: 118.4, defaultQty: 1, image: pourOverImg },
    { id: 'p10', sku: 'WH-204', name: 'Pro Studio Headphones', category: 'Audio', description: 'Reference wireless headset pack', basePrice: 215.0, defaultQty: 1, image: headphonesImg },
    { id: 'p11', sku: 'WH-205', name: 'Desk Lamp Bundle (x4)', category: 'Bulk', description: 'Wholesale four-unit lighting lot', basePrice: 196.0, defaultQty: 2, image: deskLampImg },
    { id: 'p12', sku: 'WH-206', name: 'Portable Speaker Pair', category: 'Audio', description: 'Matched stereo speaker set', basePrice: 238.0, defaultQty: 1, image: speakerImg },
  ],
  'VIP 3': [
    { id: 'p13', sku: 'GE-301', name: 'Commercial Grinder Unit', category: 'Pro', description: 'Heavy-duty burr coffee grinder', basePrice: 412.0, defaultQty: 1, image: espressoGrinderImg },
    { id: 'p14', sku: 'GE-302', name: 'Workstation Laptop Pro', category: 'Tech', description: 'High-spec studio notebook', basePrice: 540.0, defaultQty: 1, image: laptopProImg },
    { id: 'p15', sku: 'GE-303', name: 'Enterprise Sensor Array', category: 'Tech', description: 'Commercial facility sensor lot', basePrice: 365.0, defaultQty: 1, image: sensorKitImg },
    { id: 'p16', sku: 'GE-304', name: 'Flagship Watch Edition', category: 'Luxury', description: 'Titanium smart timepiece', basePrice: 298.5, defaultQty: 1, image: smartWatchImg },
    { id: 'p17', sku: 'GE-305', name: 'Studio Monitor Speaker', category: 'Audio', description: 'Balanced acoustic reference unit', basePrice: 448.0, defaultQty: 1, image: speakerImg },
    { id: 'p18', sku: 'GE-306', name: 'Barista Pour-Over Lot', category: 'Bulk', description: 'Hospitality glass brew set', basePrice: 389.0, defaultQty: 1, image: pourOverImg },
  ],
};

export function getActiveTierId(
  balance: number,
  tiers: TierSpec[] = TIER_SPECS
): TierSpec['id'] | null {
  const sorted = [...tiers]
    .filter((t) => t.enabled !== false)
    .sort((a, b) => b.minBalance - a.minBalance);
  for (const tier of sorted) {
    if (balance >= tier.minBalance) {
      return tier.id;
    }
  }
  return null;
}

export const INITIAL_SETTINGS: SiteSettings = {
  brandName: 'DropifyCommerce',
  announcement: 'Welcome to DropifyCommerce',
  logoDataUrl: null,
  trc20Address: 'TDEMO0000000000000000000000000TRC20',
  bep20Address: '0x0000000000000000000000000000000BEP20',
  supportLabel: 'Telegram Support',
  supportUrl: 'https://t.me/Shiba91',
  supportEmail: 'shibaoffice788@gmail.com',
  serviceHours: '24 Hours',
  paymentInstructions:
    'Select TRC-20 or BEP-20, enter the amount, and submit your reference ID for local Admin Preview review.',
  referralNote: 'Share your invitation code or link to build your Level 1–3 team.',
};

export const INITIAL_USERS: DemoUser[] = [
  {
    id: 'user-1',
    username: 'alex_max',
    email: 'alex@max.local',
    role: 'user',
    inviteCodeUsed: 'ALEX-2026',
    ownInviteCode: '830417',
    balance: 0,
    pendingBalance: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    totalCommission: 0,
    vipTier: 'Unranked',
    banned: false,
    createdAt: '2026-12-19T08:15:00.000Z',
  },
  {
    id: 'user-2',
    username: 'maria_demo',
    email: 'maria@AWU.local',
    role: 'user',
    inviteCodeUsed: 'DEMO-2026',
    ownInviteCode: '492810',
    balance: 0,
    pendingBalance: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    totalCommission: 0,
    vipTier: 'Unranked',
    banned: false,
    createdAt: '2026-12-18T14:40:00.000Z',
  },
];

export const INITIAL_INVITES: InviteCodeEntry[] = [
  {
    code: 'DEMO-2026',
    createdAt: '2026-12-18T10:00:00.000Z',
    createdBy: 'Admin Preview',
    maxUses: 100,
    uses: 2,
    active: true,
  },
  {
    code: 'DROP-7842',
    createdAt: '2026-12-19T09:12:00.000Z',
    createdBy: 'Admin Preview',
    maxUses: 5,
    uses: 0,
    active: true,
  },
];

export const INITIAL_TRANSACTIONS: DemoTransaction[] = [
  {
    id: 'tx-seed-1',
    userId: 'user-demo-1',
    username: 'alex_demo',
    kind: 'deposit',
    amount: 200,
    protocol: 'TRC-20',
    referenceId: 'Not submitted',
    status: 'pending',
    createdAt: '2026-12-20T04:05:00.000Z',
    note: 'Pending visual demo entry',
  },
];

export const INITIAL_ORDERS: DemoOrderRecord[] = [];

export const INITIAL_NOTICES: PersonalNotice[] = [
  {
    id: 'notice-1',
    title: 'A Note From DropifyCommerce',
    message: 'This is a local visual demo. Demo balances start at 0.00 USDT and update only when you approve a pending demo entry in Admin Preview.',
    targetEmail: 'all',
    createdAt: '2026-12-20T04:00:00.000Z',
    read: false,
  },
];

export const INITIAL_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'act-1',
    action: 'Demo Session',
    actor: 'alex@demo.local',
    detail: 'Workspace preview initialized locally',
    timestamp: '2026-12-20T04:03:40.000Z',
  },
  {
    id: 'act-2',
    action: 'Pending Deposit',
    actor: 'alex_demo',
    detail: '200.00 USDT (TRC-20) awaiting preview review',
    timestamp: '2026-12-20T04:05:00.000Z',
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementEntry[] = [
  {
    id: 'ann-1',
    title: 'Welcome to DropifyCommerce',
    message:
      'Complete workspace tiers in Menu once your balance meets the tier requirement. Deposits and payment requests stay Pending until reviewed in Admin Preview.',
    author: 'Admin Preview',
    createdAt: '2026-12-20T04:00:00.000Z',
  },
];

export const INITIAL_USER_ACTIVITY_LOGS: UserActivityLog[] = [
  {
    id: 'ual-1',
    eventType: 'login',
    username: 'alex_demo',
    email: 'alex@demo.local',
    inviteCode: 'DEMO-2026',
    sessionLabel: 'Local preview',
    timestamp: '2026-12-20T04:03:40.000Z',
  },
];
