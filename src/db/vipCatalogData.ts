export interface SeedVipProduct {
  id: string;
  tierId: 'VIP 1' | 'VIP 2' | 'VIP 3';
  sku: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  defaultQty: number;
  image: string;
}

// Each VIP tier uses its own EXCLUSIVE set of 8 studio product photos so VIP 1, VIP 2,
// and VIP 3 share zero products, zero names, zero SKUs, zero prices, and zero images.
const V1_IMG = {
  lamp: '/src/assets/images/prod_desk_lamp_1798122712845.jpg',
  speaker: '/src/assets/images/prod_speaker_1798122717845.jpg',
  clock: '/src/assets/images/prod_table_clock_1798122750640.jpg',
  mug: '/src/assets/images/prod_smart_mug_1798157329097.jpg',
  mirror: '/src/assets/images/prod_led_mirror_1798157328922.jpg',
  earbuds: '/src/assets/images/prod_earbuds_anc_1798157295736.jpg',
  magsafe: '/src/assets/images/prod_magsafe_bank_1798157296196.jpg',
  gan: '/src/assets/images/prod_gan_charger_1798157326127.jpg',
} as const;

const V2_IMG = {
  keyboard: '/src/assets/images/prod_mech_keyboard_1798157295283.jpg',
  mouse: '/src/assets/images/prod_gaming_mouse_1798157297376.jpg',
  mic: '/src/assets/images/prod_creator_mic_1798157298479.jpg',
  gimbal: '/src/assets/images/prod_phone_gimbal_1798157329421.jpg',
  lightbar: '/src/assets/images/prod_rgb_lightbar_1798157295869.jpg',
  ssd: '/src/assets/images/prod_portable_ssd_1798157329203.jpg',
  backpack: '/src/assets/images/prod_backpack_1798122750861.jpg',
  sensor: '/src/assets/images/prod_sensor_kit_1798122750785.jpg',
} as const;

const V3_IMG = {
  grinder: '/src/assets/images/prod_espresso_grinder_1798122712666.jpg',
  laptop: '/src/assets/images/prod_laptop_pro_1798122714852.jpg',
  watch: '/src/assets/images/prod_smart_watch_1798122713222.jpg',
  headphones: '/src/assets/images/prod_headphones_1798122714049.jpg',
  projector: '/src/assets/images/prod_mini_projector_1798157296654.jpg',
  ring: '/src/assets/images/prod_smart_ring_1798157297687.jpg',
  air: '/src/assets/images/prod_desk_air_1798157331157.jpg',
  pourover: '/src/assets/images/prod_pour_over_1798122751567.jpg',
} as const;

// ---------------------------------------------------------------------------
// VIP 1 — Starter Market (32 distinct entry-level items: $14.50 – $68.95 USDT)
// ---------------------------------------------------------------------------
const VIP1_ITEMS: SeedVipProduct[] = [
  { id: 'v1-01', tierId: 'VIP 1', sku: 'SM-101', name: 'Matte Ceramic Reading Lamp', category: 'Lighting', description: 'Warm touch-dimmed study lamp for compact desks.', basePrice: 18.40, defaultQty: 1, image: V1_IMG.lamp },
  { id: 'v1-02', tierId: 'VIP 1', sku: 'SM-102', name: 'Woven Pocket Bluetooth Speaker', category: 'Audio', description: 'Splash-safe acoustic fabric speaker with 12H cell.', basePrice: 24.90, defaultQty: 1, image: V1_IMG.speaker },
  { id: 'v1-03', tierId: 'VIP 1', sku: 'SM-103', name: 'Silent-Sweep Bedside Dial Clock', category: 'Home', description: 'Zero-tick ceramic clock with warm night tap light.', basePrice: 14.50, defaultQty: 1, image: V1_IMG.clock },
  { id: 'v1-04', tierId: 'VIP 1', sku: 'SM-104', name: 'Sage Self-Heating Ceramic Mug', category: 'Kitchen', description: '55°C insulated desk mug on an auto-sleep coaster.', basePrice: 27.60, defaultQty: 1, image: V1_IMG.mug },
  { id: 'v1-05', tierId: 'VIP 1', sku: 'SM-105', name: 'Halo Cordless LED Vanity Mirror', category: 'Home', description: 'Three-tone daylight touch mirror with tray base.', basePrice: 29.85, defaultQty: 1, image: V1_IMG.mirror },
  { id: 'v1-06', tierId: 'VIP 1', sku: 'SM-106', name: 'Smoked-Case ANC Earbuds', category: 'Audio', description: 'Translucent pocket case with crisp hybrid noise cancel.', basePrice: 32.15, defaultQty: 1, image: V1_IMG.earbuds },
  { id: 'v1-07', tierId: 'VIP 1', sku: 'SM-107', name: 'Slim 5K Magnetic Snap Pack', category: 'Power', description: 'Featherweight Qi2 clip-on battery for daily errands.', basePrice: 26.30, defaultQty: 1, image: V1_IMG.magsafe },
  { id: 'v1-08', tierId: 'VIP 1', sku: 'SM-108', name: '45W Compact GaN Wall Cube', category: 'Power', description: 'Fold-prong fast USB-C adapter built for travel bags.', basePrice: 19.75, defaultQty: 1, image: V1_IMG.gan },

  { id: 'v1-09', tierId: 'VIP 1', sku: 'SM-109', name: 'Arctic-White Clip Task Light', category: 'Lighting', description: 'Flexible eye-care monitor light with stepless dimmer.', basePrice: 22.80, defaultQty: 1, image: V1_IMG.lamp },
  { id: 'v1-10', tierId: 'VIP 1', sku: 'SM-110', name: 'Patio-Mini Sound Drum', category: 'Audio', description: 'Rich 360-degree portable speaker with silicone strap.', basePrice: 31.40, defaultQty: 1, image: V1_IMG.speaker },
  { id: 'v1-11', tierId: 'VIP 1', sku: 'SM-111', name: 'Nordic Amber Wake Timer', category: 'Home', description: 'Minimalist analog Pomodoro & bedside alarm dial.', basePrice: 16.95, defaultQty: 1, image: V1_IMG.clock },
  { id: 'v1-12', tierId: 'VIP 1', sku: 'SM-112', name: 'Oat-Cream Thermal Tea Cup', category: 'Kitchen', description: 'Wide-rim glazed cup keeping herbal teas warm longer.', basePrice: 28.45, defaultQty: 1, image: V1_IMG.mug },
  { id: 'v1-13', tierId: 'VIP 1', sku: 'SM-113', name: 'Pearl-Edge Travel Glow Mirror', category: 'Home', description: 'USB-C rechargeable makeup mirror with 5x zone.', basePrice: 34.70, defaultQty: 1, image: V1_IMG.mirror },
  { id: 'v1-14', tierId: 'VIP 1', sku: 'SM-114', name: 'Low-Latency Game In-Ears', category: 'Audio', description: 'Ultra-responsive Bluetooth 5.4 earbuds for mobile play.', basePrice: 38.20, defaultQty: 1, image: V1_IMG.earbuds },
  { id: 'v1-15', tierId: 'VIP 1', sku: 'SM-115', name: 'Brushed-Alloy 10K MagBank', category: 'Power', description: 'Anodized digital battery bar with 27W pass-through.', basePrice: 36.90, defaultQty: 1, image: V1_IMG.magsafe },
  { id: 'v1-16', tierId: 'VIP 1', sku: 'SM-116', name: '65W Triple-Port GaN Adapter', category: 'Power', description: 'Smart-allocation brick powering laptop, phone & buds.', basePrice: 33.55, defaultQty: 1, image: V1_IMG.gan },

  { id: 'v1-17', tierId: 'VIP 1', sku: 'SM-117', name: 'Circadian Architect Desk Arm', category: 'Lighting', description: 'Balanced articulated arm shifting 2700K to daylight.', basePrice: 41.30, defaultQty: 1, image: V1_IMG.lamp },
  { id: 'v1-18', tierId: 'VIP 1', sku: 'SM-118', name: 'Stereo-Pair Knit Desk Orb', category: 'Audio', description: 'Compact fabric-wrapped speaker tuned for crisp vocals.', basePrice: 44.65, defaultQty: 1, image: V1_IMG.speaker },
  { id: 'v1-19', tierId: 'VIP 1', sku: 'SM-119', name: 'Brushed-Rim Study Shelf Clock', category: 'Home', description: 'Quiet quartz movement designed for focus sessions.', basePrice: 21.10, defaultQty: 1, image: V1_IMG.clock },
  { id: 'v1-20', tierId: 'VIP 1', sku: 'SM-120', name: 'Dusk-Teal Matcha Warmer Set', category: 'Kitchen', description: 'Spill-safe thermal coaster paired with matte mug.', basePrice: 46.80, defaultQty: 1, image: V1_IMG.mug },
  { id: 'v1-21', tierId: 'VIP 1', sku: 'SM-121', name: 'Champagne Swivel Beauty Halo', category: 'Home', description: 'Memory-dimming CRI-97 vanity glass with ring caddy.', basePrice: 49.25, defaultQty: 1, image: V1_IMG.mirror },
  { id: 'v1-22', tierId: 'VIP 1', sku: 'SM-122', name: 'LDAC Hi-Res Studio Buds', category: 'Audio', description: 'Six-mic call clarity with transparency commute mode.', basePrice: 53.90, defaultQty: 1, image: V1_IMG.earbuds },
  { id: 'v1-23', tierId: 'VIP 1', sku: 'SM-123', name: 'Nomad 15K PD Magnetic Cell', category: 'Power', description: 'Airline-safe slim shell with strong N52 ring grip.', basePrice: 51.45, defaultQty: 1, image: V1_IMG.magsafe },
  { id: 'v1-24', tierId: 'VIP 1', sku: 'SM-124', name: '100W Four-Port GaN Hub', category: 'Power', description: 'Cool-core matte desktop hub for multi-device charging.', basePrice: 48.15, defaultQty: 1, image: V1_IMG.gan },

  { id: 'v1-25', tierId: 'VIP 1', sku: 'SM-125', name: 'Zero-Glare Studio Reading Arm', category: 'Lighting', description: 'High-CRI aluminum lamp with USB-C base charging.', basePrice: 56.40, defaultQty: 1, image: V1_IMG.lamp },
  { id: 'v1-26', tierId: 'VIP 1', sku: 'SM-126', name: 'Waterproof Trail Audio Bar', category: 'Audio', description: 'IPX7 bass-boosted portable speaker for weekend trips.', basePrice: 58.75, defaultQty: 1, image: V1_IMG.speaker },
  { id: 'v1-27', tierId: 'VIP 1', sku: 'SM-127', name: 'Luminous Glass Night Clock', category: 'Home', description: 'Warm backlit analog clock tailored for phone-free sleep.', basePrice: 39.60, defaultQty: 1, image: V1_IMG.clock },
  { id: 'v1-28', tierId: 'VIP 1', sku: 'SM-128', name: 'Espresso-Bar Smart Cup Duo', category: 'Kitchen', description: 'Two-piece ceramic warmer kit ideal for shared desks.', basePrice: 62.20, defaultQty: 1, image: V1_IMG.mug },
  { id: 'v1-29', tierId: 'VIP 1', sku: 'SM-129', name: 'Silk-Frame Creator Desk Mirror', category: 'Home', description: 'Soft diffused halo mirror doubling as webcam fill light.', basePrice: 60.85, defaultQty: 1, image: V1_IMG.mirror },
  { id: 'v1-30', tierId: 'VIP 1', sku: 'SM-130', name: 'Carbon-Trim Spatial Earbuds', category: 'Audio', description: '38-hour wireless flagship buds with dual-device swap.', basePrice: 66.90, defaultQty: 1, image: V1_IMG.earbuds },
  { id: 'v1-31', tierId: 'VIP 1', sku: 'SM-131', name: 'Pro 20K Travel Power Brick', category: 'Power', description: 'High-density magnetic power cell with braided C lead.', basePrice: 68.95, defaultQty: 1, image: V1_IMG.magsafe },
  { id: 'v1-32', tierId: 'VIP 1', sku: 'SM-132', name: '140W PD-3.1 Global GaN Dock', category: 'Power', description: 'Universal travel-plug charging station with surge guard.', basePrice: 64.50, defaultQty: 1, image: V1_IMG.gan },
];

// ---------------------------------------------------------------------------
// VIP 2 — Wholesale Hub (32 distinct mid-tier items: $118.40 – $288.90 USDT)
// Every single item is strictly costlier than every VIP 1 item.
// ---------------------------------------------------------------------------
const VIP2_ITEMS: SeedVipProduct[] = [
  { id: 'v2-01', tierId: 'VIP 2', sku: 'WH-201', name: 'Seafoam 75% Rotary Mech Deck', category: 'Workspace', description: 'Gasket-mount wireless keyboard with CNC aluminum knob.', basePrice: 124.50, defaultQty: 1, image: V2_IMG.keyboard },
  { id: 'v2-02', tierId: 'VIP 2', sku: 'WH-202', name: 'Pearl-Teal 49g Esports Mouse', category: 'Workspace', description: 'Ultralight 26K optical mouse with 4K wireless polling.', basePrice: 118.40, defaultQty: 1, image: V2_IMG.mouse },
  { id: 'v2-03', tierId: 'VIP 2', sku: 'WH-203', name: 'Gold-Dial Podcast Condenser Kit', category: 'Creator', description: 'Cardioid 24-bit USB-C mic with shock-mount arm.', basePrice: 138.90, defaultQty: 1, image: V2_IMG.mic },
  { id: 'v2-04', tierId: 'VIP 2', sku: 'WH-204', name: 'Fold-Flat 3-Axis Vlog Gimbal', category: 'Creator', description: 'AI face-tracking phone stabilizer with mini tripod.', basePrice: 146.20, defaultQty: 1, image: V2_IMG.gimbal },
  { id: 'v2-05', tierId: 'VIP 2', sku: 'WH-205', name: 'Chroma Dual Ambient Light Pair', category: 'Lighting', description: 'App-free RGBIC gradient towers with music-sync dial.', basePrice: 131.75, defaultQty: 1, image: V2_IMG.lightbar },
  { id: 'v2-06', tierId: 'VIP 2', sku: 'WH-206', name: '1TB Deep-Teal Pocket NVMe SSD', category: 'Storage', description: '2000MB/s rugged aluminum drive built for 4K edits.', basePrice: 154.60, defaultQty: 1, image: V2_IMG.ssd },
  { id: 'v2-07', tierId: 'VIP 2', sku: 'WH-207', name: 'WeatherSeal 16" Tech Pack Set', category: 'Travel', description: 'Water-repellent commuter backpack with cable bay.', basePrice: 128.30, defaultQty: 1, image: V2_IMG.backpack },
  { id: 'v2-08', tierId: 'VIP 2', sku: 'WH-208', name: 'Matter Home Climate Sensor 4x', category: 'Smart Home', description: 'Four-room wireless CO2, temp & motion trigger kit.', basePrice: 142.85, defaultQty: 1, image: V2_IMG.sensor },

  { id: 'v2-09', tierId: 'VIP 2', sku: 'WH-209', name: 'Slate-Alloy Linear Key Deck', category: 'Workspace', description: 'Hot-swap silent cream switches with 4000mAh battery.', basePrice: 162.40, defaultQty: 1, image: V2_IMG.keyboard },
  { id: 'v2-10', tierId: 'VIP 2', sku: 'WH-210', name: 'Creator Tri-Mode Mouse Pair', category: 'Workspace', description: 'Matched desk-and-travel ultralight mouse bundle.', basePrice: 158.95, defaultQty: 1, image: V2_IMG.mouse },
  { id: 'v2-11', tierId: 'VIP 2', sku: 'WH-211', name: 'Velvet-Voice Boom Arm Bundle', category: 'Creator', description: 'Low-profile broadcast arm paired with USB-C capsule.', basePrice: 174.10, defaultQty: 1, image: V2_IMG.mic },
  { id: 'v2-12', tierId: 'VIP 2', sku: 'WH-212', name: 'Horizon-Lock Cinema Grip Kit', category: 'Creator', description: 'Handheld stabilizer pack with cold-shoe fill light.', basePrice: 182.50, defaultQty: 1, image: V2_IMG.gimbal },
  { id: 'v2-13', tierId: 'VIP 2', sku: 'WH-213', name: 'Sunset-Glow Floor Pillar Duo', category: 'Lighting', description: 'Tall studio wash columns tuned for webcam backdrops.', basePrice: 168.70, defaultQty: 1, image: V2_IMG.lightbar },
  { id: 'v2-14', tierId: 'VIP 2', sku: 'WH-214', name: '2TB Creator Vault NVMe Drive', category: 'Storage', description: 'AES-256 encrypted high-speed pocket media storage.', basePrice: 196.35, defaultQty: 1, image: V2_IMG.ssd },
  { id: 'v2-15', tierId: 'VIP 2', sku: 'WH-215', name: 'Nomad-Lite Carryall Duo Pack', category: 'Travel', description: 'Two-unit structured city backpack merchant pack.', basePrice: 179.80, defaultQty: 1, image: V2_IMG.backpack },
  { id: 'v2-16', tierId: 'VIP 2', sku: 'WH-216', name: 'Thread-Mesh Security Node Lot', category: 'Smart Home', description: 'Six-sensor contact & occupancy pack for studios.', basePrice: 189.20, defaultQty: 1, image: V2_IMG.sensor },

  { id: 'v2-17', tierId: 'VIP 2', sku: 'WH-217', name: 'Monolith CNC Studio Keyboard', category: 'Workspace', description: 'Full-alloy acoustic typing rig with PBT keycaps.', basePrice: 212.60, defaultQty: 1, image: V2_IMG.keyboard },
  { id: 'v2-18', tierId: 'VIP 2', sku: 'WH-218', name: 'Pro Esports Team Mouse Box', category: 'Workspace', description: 'Wholesale three-unit wireless 49g competition pack.', basePrice: 206.45, defaultQty: 1, image: V2_IMG.mouse },
  { id: 'v2-19', tierId: 'VIP 2', sku: 'WH-219', name: 'Dual-Host Podcast Mic Suite', category: 'Creator', description: 'Two suspended cardioid mics with braided desk loom.', basePrice: 228.90, defaultQty: 1, image: V2_IMG.mic },
  { id: 'v2-20', tierId: 'VIP 2', sku: 'WH-220', name: 'Run-Gun Reel Rig + Hard Case', category: 'Creator', description: 'Stabilizer, gesture remote, and travel EVA shell.', basePrice: 219.15, defaultQty: 1, image: V2_IMG.gimbal },
  { id: 'v2-21', tierId: 'VIP 2', sku: 'WH-221', name: 'Prism-Shift Quad Wall Bars', category: 'Lighting', description: 'Four linked smart accent pillars for stream setups.', basePrice: 224.80, defaultQty: 1, image: V2_IMG.lightbar },
  { id: 'v2-22', tierId: 'VIP 2', sku: 'WH-222', name: '2TB Dual-Backup Render Pack', category: 'Storage', description: 'Matched RAID-ready SSD pair with heat-sink armor.', basePrice: 242.75, defaultQty: 1, image: V2_IMG.ssd },
  { id: 'v2-23', tierId: 'VIP 2', sku: 'WH-223', name: 'Cordura Urban Pack Lot (x3)', category: 'Travel', description: 'Three-bag retail bundle with hidden passport vaults.', basePrice: 235.40, defaultQty: 1, image: V2_IMG.backpack },
  { id: 'v2-24', tierId: 'VIP 2', sku: 'WH-224', name: 'AirGuard Multi-Floor Hub Kit', category: 'Smart Home', description: 'Eight-piece local-encrypted environmental array.', basePrice: 231.95, defaultQty: 1, image: V2_IMG.sensor },

  { id: 'v2-25', tierId: 'VIP 2', sku: 'WH-225', name: 'Creator Dual Keyboard Batch', category: 'Workspace', description: 'Two hot-swap 75% boards matched for dual workstations.', basePrice: 264.30, defaultQty: 1, image: V2_IMG.keyboard },
  { id: 'v2-26', tierId: 'VIP 2', sku: 'WH-226', name: 'Phantom Glass-Skate Mouse Lot', category: 'Workspace', description: 'Four-pack silent-click precision editing mice.', basePrice: 256.85, defaultQty: 1, image: V2_IMG.mouse },
  { id: 'v2-27', tierId: 'VIP 2', sku: 'WH-227', name: 'Studio Broadcast Voice Kit', category: 'Creator', description: 'Flagship condenser mic bundle with acoustic shield.', basePrice: 278.50, defaultQty: 1, image: V2_IMG.mic },
  { id: 'v2-28', tierId: 'VIP 2', sku: 'WH-228', name: 'Creator Twin Gimbal Bundle', category: 'Creator', description: 'Two 3-axis tracking rigs ready for multi-cam shoots.', basePrice: 288.90, defaultQty: 1, image: V2_IMG.gimbal },
  { id: 'v2-29', tierId: 'VIP 2', sku: 'WH-229', name: 'Cyber-Hue Room Lighting Set', category: 'Lighting', description: 'Six-zone studio glow tower pack for lounge spaces.', basePrice: 272.40, defaultQty: 1, image: V2_IMG.lightbar },
  { id: 'v2-30', tierId: 'VIP 2', sku: 'WH-230', name: '4TB Studio Cinema NVMe Vault', category: 'Storage', description: 'ProRes direct-record SSD with IP65 alloy enclosure.', basePrice: 284.60, defaultQty: 1, image: V2_IMG.ssd },
  { id: 'v2-31', tierId: 'VIP 2', sku: 'WH-231', name: 'Cabin-Ready Fleet Pack (x4)', category: 'Travel', description: 'Four-pack creator commuter backpacks for teams.', basePrice: 269.15, defaultQty: 1, image: V2_IMG.backpack },
  { id: 'v2-32', tierId: 'VIP 2', sku: 'WH-232', name: 'Smart Office Sensor Suite', category: 'Smart Home', description: 'Ten-node Thread mesh automation kit with bridge.', basePrice: 261.70, defaultQty: 1, image: V2_IMG.sensor },
];

// ---------------------------------------------------------------------------
// VIP 3 — Global Exchange (32 distinct flagship items: $342.50 – $789.80 USDT)
// Every single item is strictly costlier than every VIP 2 item.
// ---------------------------------------------------------------------------
const VIP3_ITEMS: SeedVipProduct[] = [
  { id: 'v3-01', tierId: 'VIP 3', sku: 'GE-301', name: '24-Step Commercial Burr Mill', category: 'Pro Coffee', description: 'Heavy-duty conical steel espresso grinder with magnetic cup.', basePrice: 382.40, defaultQty: 1, image: V3_IMG.grinder },
  { id: 'v3-02', tierId: 'VIP 3', sku: 'GE-302', name: 'Studio Workstation Laptop Air', category: 'Computing', description: 'Slim anodized creator notebook tuned for fast renders.', basePrice: 548.90, defaultQty: 1, image: V3_IMG.laptop },
  { id: 'v3-03', tierId: 'VIP 3', sku: 'GE-303', name: 'Titanium AMOLED Chrono Watch', category: 'Luxury', description: 'Sapphire-glass flagship watch with dual-band GPS.', basePrice: 342.50, defaultQty: 1, image: V3_IMG.watch },
  { id: 'v3-04', tierId: 'VIP 3', sku: 'GE-304', name: 'Acoustic-Pro Reference Cans', category: 'Audio', description: 'Adaptive ANC over-ear flagship with 60H marathon cell.', basePrice: 368.75, defaultQty: 1, image: V3_IMG.headphones },
  { id: 'v3-05', tierId: 'VIP 3', sku: 'GE-305', name: '1080P Auto-Focus Cine Tube', category: 'Cinema', description: 'Compact Wi-Fi 6 smart projector casting 120-inch walls.', basePrice: 412.60, defaultQty: 1, image: V3_IMG.projector },
  { id: 'v3-06', tierId: 'VIP 3', sku: 'GE-306', name: 'Brushed-Ti HRV Health Ring', category: 'Luxury', description: 'Subscription-free titanium wellness & sleep ring.', basePrice: 356.20, defaultQty: 1, image: V3_IMG.ring },
  { id: 'v3-07', tierId: 'VIP 3', sku: 'GE-307', name: 'H13 Whisper Air Purifier Trio', category: 'Facility', description: 'Three-room quiet HEPA towers with night teal ring.', basePrice: 394.80, defaultQty: 1, image: V3_IMG.air },
  { id: 'v3-08', tierId: 'VIP 3', sku: 'GE-308', name: 'Hospitality Pour-Over Suite', category: 'Pro Coffee', description: 'Borosilicate six-server cafe carafe & ceramic kit.', basePrice: 376.15, defaultQty: 1, image: V3_IMG.pourover },

  { id: 'v3-09', tierId: 'VIP 3', sku: 'GE-309', name: 'Barista-Spec Quiet Grinder Duo', category: 'Pro Coffee', description: 'Matched dual low-retention steel mills for espresso bars.', basePrice: 468.30, defaultQty: 1, image: V3_IMG.grinder },
  { id: 'v3-10', tierId: 'VIP 3', sku: 'GE-310', name: 'Executive Creator Laptop Pro', category: 'Computing', description: 'Color-calibrated OLED display built for agency teams.', basePrice: 624.50, defaultQty: 1, image: V3_IMG.laptop },
  { id: 'v3-11', tierId: 'VIP 3', sku: 'GE-311', name: 'Glacier-Steel Sport Watch Pair', category: 'Luxury', description: 'Two sapphire-tough AMOLED watches with swap bands.', basePrice: 446.90, defaultQty: 1, image: V3_IMG.watch },
  { id: 'v3-12', tierId: 'VIP 3', sku: 'GE-312', name: 'Studio-Tuned ANC Headset Pair', category: 'Audio', description: 'Two balanced acoustic monitor cans with travel cases.', basePrice: 459.40, defaultQty: 1, image: V3_IMG.headphones },
  { id: 'v3-13', tierId: 'VIP 3', sku: 'GE-313', name: 'Battery-Built 4K-Decode Beamer', category: 'Cinema', description: 'Ceiling-tilt smart projector with 360-degree stereo.', basePrice: 492.75, defaultQty: 1, image: V3_IMG.projector },
  { id: 'v3-14', tierId: 'VIP 3', sku: 'GE-314', name: 'Champagne-Ti Wellness Ring Set', category: 'Luxury', description: 'Two jewel-grade smart rings with magnetic pucks.', basePrice: 478.10, defaultQty: 1, image: V3_IMG.ring },
  { id: 'v3-15', tierId: 'VIP 3', sku: 'GE-315', name: 'Pure-Halo Studio Air Array', category: 'Facility', description: 'Four-unit architectural H13 air filtration bundle.', basePrice: 485.65, defaultQty: 1, image: V3_IMG.air },
  { id: 'v3-16', tierId: 'VIP 3', sku: 'GE-316', name: 'Boutique Cafe Carafe Lot (x10)', category: 'Pro Coffee', description: 'Ten-piece borosilicate spiral-drip hospitality batch.', basePrice: 438.25, defaultQty: 1, image: V3_IMG.pourover },

  { id: 'v3-17', tierId: 'VIP 3', sku: 'GE-317', name: 'Chef-Line Espresso Mill Fleet', category: 'Pro Coffee', description: 'Three anti-static precision mills for specialty cafes.', basePrice: 572.90, defaultQty: 1, image: V3_IMG.grinder },
  { id: 'v3-18', tierId: 'VIP 3', sku: 'GE-318', name: 'Flagship Render Station Max', category: 'Computing', description: 'High-memory studio laptop configured for 8K timelines.', basePrice: 718.40, defaultQty: 1, image: V3_IMG.laptop },
  { id: 'v3-19', tierId: 'VIP 3', sku: 'GE-319', name: 'Obsidian Chrono Trio Edition', category: 'Luxury', description: 'Three GPS flagship smart watches in gift packaging.', basePrice: 564.20, defaultQty: 1, image: V3_IMG.watch },
  { id: 'v3-20', tierId: 'VIP 3', sku: 'GE-320', name: 'Cloud-Foam Master Audio Lot', category: 'Audio', description: 'Three hi-res wired/wireless studio monitoring sets.', basePrice: 589.60, defaultQty: 1, image: V3_IMG.headphones },
  { id: 'v3-21', tierId: 'VIP 3', sku: 'GE-321', name: 'Cinema-Can Rooftop Kit + Screen', category: 'Cinema', description: 'Auto-keystone projector paired with 120" travel screen.', basePrice: 604.15, defaultQty: 1, image: V3_IMG.projector },
  { id: 'v3-22', tierId: 'VIP 3', sku: 'GE-322', name: 'Rose-Gold Vitality Ring Trio', category: 'Luxury', description: 'Three sizing-verified smart health rings for teams.', basePrice: 596.80, defaultQty: 1, image: V3_IMG.ring },
  { id: 'v3-23', tierId: 'VIP 3', sku: 'GE-323', name: 'Clean-Room HEPA Tower Pack', category: 'Facility', description: 'Six-unit whisper purifier allocation for floor suites.', basePrice: 612.45, defaultQty: 1, image: V3_IMG.air },
  { id: 'v3-24', tierId: 'VIP 3', sku: 'GE-324', name: 'Slow-Brew Lounge Server Pack', category: 'Pro Coffee', description: 'Walnut-grip glass brewer fleet for tasting bars.', basePrice: 526.35, defaultQty: 1, image: V3_IMG.pourover },

  { id: 'v3-25', tierId: 'VIP 3', sku: 'GE-325', name: 'Single-Dose Roastery Mill Pack', category: 'Pro Coffee', description: 'Four micro-tuned commercial burr mills in matte steel.', basePrice: 694.70, defaultQty: 1, image: V3_IMG.grinder },
  { id: 'v3-26', tierId: 'VIP 3', sku: 'GE-326', name: 'Ultra-Pro Agency Notebook', category: 'Computing', description: 'Top-spec workstation laptop with dock & protective sleeve.', basePrice: 789.80, defaultQty: 1, image: V3_IMG.laptop },
  { id: 'v3-27', tierId: 'VIP 3', sku: 'GE-327', name: 'Platinum Chrono Collector Box', category: 'Luxury', description: 'Four flagship titanium watches with quick-swap straps.', basePrice: 682.10, defaultQty: 1, image: V3_IMG.watch },
  { id: 'v3-28', tierId: 'VIP 3', sku: 'GE-328', name: 'Flight-Ready ANC Studio Crate', category: 'Audio', description: 'Four adaptive noise-cancelling reference headsets.', basePrice: 706.55, defaultQty: 1, image: V3_IMG.headphones },
  { id: 'v3-29', tierId: 'VIP 3', sku: 'GE-329', name: 'Dual-Room Cinema Beamer Pack', category: 'Cinema', description: 'Two flagship laser-clean capsule projectors with stands.', basePrice: 742.30, defaultQty: 1, image: V3_IMG.projector },
  { id: 'v3-30', tierId: 'VIP 3', sku: 'GE-330', name: 'Executive Smart Ring Quad Set', category: 'Luxury', description: 'Four brushed titanium sleep & HRV wellness bands.', basePrice: 728.95, defaultQty: 1, image: V3_IMG.ring },
  { id: 'v3-31', tierId: 'VIP 3', sku: 'GE-331', name: 'Executive Floor Air Fleet (x8)', category: 'Facility', description: 'Eight whisper-quiet H13 desk purifiers for offices.', basePrice: 756.20, defaultQty: 1, image: V3_IMG.air },
  { id: 'v3-32', tierId: 'VIP 3', sku: 'GE-332', name: 'Master Barista Hospitality Lot', category: 'Pro Coffee', description: 'Full-event fluted pour-over brewer collection (16 sets).', basePrice: 649.40, defaultQty: 1, image: V3_IMG.pourover },
];

export const SEED_VIP_PRODUCTS: SeedVipProduct[] = [
  ...VIP1_ITEMS,
  ...VIP2_ITEMS,
  ...VIP3_ITEMS,
];
