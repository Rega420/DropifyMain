import type { BasicStoreCategory } from '../types.ts';

type StoreCat = Exclude<BasicStoreCategory, 'All'>;

export interface SeedStoreProduct {
  id: string;
  sku: string;
  name: string;
  category: StoreCat;
  price: number;
  image: string;
  description: string;
  sortOrder: number;
}

interface ImagePoolSpec {
  key: string;
  image: string;
  category: StoreCat;
  skuPrefix: string;
  baseMin: number;
  baseMax: number;
  heroName: string;
  heroDesc: string;
  adjectives: string[];
  features: string[];
  nouns: string[];
  perks: string[];
}

// 24 distinct studio product photos ordered so Page 1 (0..11) and Page 2 (12..23)
// showcase 24 completely different items with zero repeated images.
const IMAGE_POOLS: ImagePoolSpec[] = [
  {
    key: 'earbuds',
    image: '/src/assets/images/prod_earbuds_anc_1798157295736.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'EB',
    baseMin: 21,
    baseMax: 118,
    heroName: 'Smoked-Glass 45dB ANC Earbuds',
    heroDesc: 'Translucent pocket case with Bluetooth 5.4 multipoint, spatial audio, and 38-hour total playtime.',
    adjectives: ['Obsidian', 'Smoked-Quartz', 'Featherlight', 'Velvet-Matte', 'Arctic-Pearl', 'Carbon-Core', 'Titanium-Trim', 'Aero-Fit', 'Midnight-Teal'],
    features: ['45dB Hybrid ANC', '6-Mic Call-Clear', 'Low-Latency Game', 'LDAC Hi-Res', 'IPX5 Sweatproof'],
    nouns: ['Earbuds', 'Pod Set', 'Audio Buds', 'In-Ears', 'Sound Pods'],
    perks: ['wireless Qi case & fast 10-min boost.', 'dual-device switch for phone & laptop.', 'transparency mode tuned for city commutes.', 'ergonomic silicone tips for all-day comfort.', 'punchy dynamic bass with crisp vocal tuning.'],
  },
  {
    key: 'keyboard',
    image: '/src/assets/images/prod_mech_keyboard_1798157295283.jpg',
    category: 'Workspace',
    skuPrefix: 'KB',
    baseMin: 54,
    baseMax: 196,
    heroName: 'Seafoam 75% Gasket Rotary Keyboard',
    heroDesc: 'Hot-swappable wireless mechanical deck with brushed aluminum volume knob and triple-mode BT/2.4G/USB-C.',
    adjectives: ['Alabaster', 'Seafoam', 'Slate-Alloy', 'Frost-Bite', 'Stealth-Grey', 'Monolith', 'Cloud-Cream', 'Graphite', 'Matcha-Tone'],
    features: ['Gasket-Mount 75%', 'Linear Cream-Switch', 'Tactile Silent-Key', 'CNC Aluminum Knob', 'Tri-Mode Wireless'],
    nouns: ['Mech Board', 'Desk Keyboard', 'Key Deck', 'Typing Rig', 'Compact Board'],
    perks: ['hot-swap PCB with south-facing white glow.', 'PBT dye-sub keycaps that never shine over time.', '4000mAh cell built for weeks of cable-free coding.', 'acoustic silicone dampening for thocky sound.', 'Mac/Windows quick toggle on the rear spine.'],
  },
  {
    key: 'magsafe',
    image: '/src/assets/images/prod_magsafe_bank_1798157296196.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'PB',
    baseMin: 24,
    baseMax: 94,
    heroName: 'Slim Titanium 10K Magnetic Power Bank',
    heroDesc: 'Ultra-thin anodized battery snap with digital percentage bar, 15W Qi2 wireless pad, and 27W USB-C pass-through.',
    adjectives: ['Anodized', 'Pocket-Slim', 'Graphite', 'Satin-Silver', 'Aero-Alloy', 'Snap-Fit', 'Brushed-Steel', 'Nomad', 'Zero-Bulk'],
    features: ['5000mAh Everyday', '10000mAh Qi2', '15000mAh PD 30W', '20K Travel-Safe', 'LED Readout Strip'],
    nouns: ['MagPack', 'Snap Battery', 'Power Cell', 'Pocket Pack', 'Charge Brick'],
    perks: ['braided 60W USB-C cable included in box.', 'pass-through charging tops phone & pack together.', 'thermal control chip protects battery longevity.', 'airline-carry-on certified slim bevel shell.', 'strong N52 magnets hold steady on bumpy rides.'],
  },
  {
    key: 'lightbar',
    image: '/src/assets/images/prod_rgb_lightbar_1798157295869.jpg',
    category: 'Lighting',
    skuPrefix: 'LB',
    baseMin: 29,
    baseMax: 112,
    heroName: 'Coral-Cyan Dual Ambient Light Towers',
    heroDesc: 'App-free gradient floor & desk light bars with 16M smooth hues, music sync, and brushed aluminum bases.',
    adjectives: ['Sunset-Glow', 'Prism-Shift', 'Aura-Twin', 'Cyber-Hue', 'Velvet-Neon', 'Chroma', 'Studio-Edge', 'Horizon', 'Lumen-Sync'],
    features: ['Music-Reactive', 'Dual-Zone RGBIC', '2700K–6500K Blend', 'Desk-Pair', 'Tall-Corner'],
    nouns: ['Light Bars', 'Glow Towers', 'Wash Columns', 'Mood Tubes', 'Accent Pillars'],
    perks: ['touch remote dial for instant bedroom vibes.', 'zero-flicker diffuser looks crisp on webcam.', 'USB-C powered with weighted non-slip base.', 'saved sunset & focus presets at one tap.', 'ideal backdrop glow for streaming and reels.'],
  },
  {
    key: 'projector',
    image: '/src/assets/images/prod_mini_projector_1798157296654.jpg',
    category: 'Home Needs',
    skuPrefix: 'PJ',
    baseMin: 79,
    baseMax: 299,
    heroName: 'Capsule 1080P Auto-Focus Mini Projector',
    heroDesc: 'Palm-sized matte charcoal cinema tube with auto keystone, Wi-Fi 6 casting, and room-filling 360° speaker.',
    adjectives: ['Cinema-Can', 'Charcoal', 'Pocket-Tube', 'Starlight', 'Aero-Beam', 'Bedroom-Pro', 'Camp-Ready', 'Horizon', 'Slate-Lens'],
    features: ['Auto-Keystone', '4K-Decode 1080P', 'Wi-Fi 6 Mirror', 'Battery-Built 3H', '180° Ceiling-Tilt'],
    nouns: ['Mini Projector', 'Cine Tube', 'Smart Beamer', 'Pocket Screen', 'Throw Cube'],
    perks: ['projects up to 120 inches on blank walls.', 'sealed optical engine keeps dust off the lens.', 'HDMI & USB-C input for consoles and laptops.', 'whisper-quiet cooling fan under 24 dB.', 'built-in Bluetooth audio output for headphones.'],
  },
  {
    key: 'mouse',
    image: '/src/assets/images/prod_gaming_mouse_1798157297376.jpg',
    category: 'Workspace',
    skuPrefix: 'MS',
    baseMin: 26,
    baseMax: 129,
    heroName: 'Pearl-Teal 49g Wireless Esports Mouse',
    heroDesc: 'Ultralight sculpted shell with 26K optical sensor, silent PTFE skates, and soft-glow anodized scroll wheel.',
    adjectives: ['Pearl-White', 'Feather-49g', 'Teal-Trim', 'Vapor-Shell', 'Aero-Grip', 'Precision', 'Hyper-Glide', 'Cloud-Lite', 'Phantom'],
    features: ['4K-Polling', '26K Optical', 'Silent-Click', 'Tri-Mode BT/2.4G', 'Honeycomb-Core'],
    nouns: ['Glide Mouse', 'Creator Mouse', 'Esports Mouse', 'Air Mouse', 'Control Mouse'],
    perks: ['90-hour rechargeable cell via front USB-C port.', 'crisp tactile side buttons for editing shortcuts.', 'low-friction rounded virgin PTFE feet.', 'zero-drag paracord charging cable included.', 'ergonomic contour fits small & medium hands.'],
  },
  {
    key: 'smartring',
    image: '/src/assets/images/prod_smart_ring_1798157297687.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'SR',
    baseMin: 68,
    baseMax: 245,
    heroName: 'Brushed Titanium Sleep & HRV Smart Ring',
    heroDesc: 'Screen-free titanium health band tracking sleep stages, recovery, steps, and temperature with 7-day battery.',
    adjectives: ['Brushed-Ti', 'Champagne-Ti', 'Stealth-Matte', 'Rose-Gold', 'Polished-Ice', 'Minimal-Band', 'Aero-Ti', 'Obsidian', 'Platinum-Cue'],
    features: ['HRV & Recovery', 'Sleep-Stage', '5ATM Swim-Safe', '7-Day Charge', 'Skin-Temp'],
    nouns: ['Health Ring', 'Wellness Band', 'Smart Ring', 'Pulse Ring', 'Vitality Ring'],
    perks: ['no monthly subscription required for core stats.', 'includes magnetic travel charging puck.', 'hypoallergenic inner resin liner feels weightless.', 'auto-detects walks, runs, yoga, and cycling.', 'discreet jewel-grade look for work or gym.'],
  },
  {
    key: 'mic',
    image: '/src/assets/images/prod_creator_mic_1798157298479.jpg',
    category: 'Workspace',
    skuPrefix: 'MC',
    baseMin: 39,
    baseMax: 168,
    heroName: 'Gold-Dial USB-C Podcast Boom Mic',
    heroDesc: 'Cardioid studio condenser with suspended shock mount, tap-to-mute top sensor, and live headphone monitoring.',
    adjectives: ['Broadcast', 'Studio-Matte', 'Creator', 'Velvet-Voice', 'Gold-Accent', 'Stream-Pro', 'Obsidian', 'Desktop', 'Clarity'],
    features: ['Cardioid 24-Bit', 'Shock-Suspended', 'Gain-Knob Live', 'Zero-Latency Jack', 'Low-Profile Arm'],
    nouns: ['Condenser Mic', 'Podcast Mic', 'Voice Capsule', 'Boom Mic', 'USB-C Mic'],
    perks: ['plug-and-play on macOS, Windows, and tablets.', 'internal pop shield softens harsh plosives.', 'heavy desk clamp frees prime keyboard space.', 'warm broadcast presence for calls & voiceovers.', 'braided right-angle USB-C lead hides cleanly.'],
  },
  {
    key: 'gancharger',
    image: '/src/assets/images/prod_gan_charger_1798157326127.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'GN',
    baseMin: 22,
    baseMax: 98,
    heroName: '100W Ceramic-Teal 4-Port GaN Station',
    heroDesc: 'Fast multi-device power hub charging laptop, tablet, phone, and buds simultaneously without overheating.',
    adjectives: ['Ceramic-White', 'GaN-Compact', 'Teal-Trim', 'Fold-Prong', 'Travel-Cube', 'Turbo-PD', 'Cool-Core', 'Pocket-Watt', 'Studio-Power'],
    features: ['65W 3-Port', '100W 4-Port', '140W PD-3.1', 'Smart-Alloc', 'Global-Plug'],
    nouns: ['GaN Charger', 'Power Hub', 'Charge Block', 'Desk Brick', 'Wall Adapter'],
    perks: ['intelligent watt sharing avoids slow trickle rates.', 'surge & temp guard keeps overnight charging safe.', 'fits inside palm-sized cable pouches effortlessly.', 'powers ultralight laptops at full speed over USB-C.', 'matte anti-scratch shell stays clean on desks.'],
  },
  {
    key: 'gimbal',
    image: '/src/assets/images/prod_phone_gimbal_1798157329421.jpg',
    category: 'Workspace',
    skuPrefix: 'GM',
    baseMin: 56,
    baseMax: 185,
    heroName: 'Fold-Flat 3-Axis Creator Phone Gimbal',
    heroDesc: 'Silky handheld stabilizer with AI face tracking, built-in mini tripod, and one-tap vertical reel flip.',
    adjectives: ['Horizon-Lock', 'Creator-Grey', 'Alloy-Arm', 'Pocket-Fold', 'Vlog-Ready', 'Motion-Smooth', 'Cine-Grip', 'Ultra-Steady', 'Swift-Pan'],
    features: ['3-Axis Anti-Shake', 'Face-Track Auto', 'Tripod-Base', 'Reel-Flip Key', '10H Endurance'],
    nouns: ['Phone Gimbal', 'Stabilizer', 'Vlog Rig', 'Steady Handle', 'Cam Carrier'],
    perks: ['magnetic quick clamp snaps phones on in 2 seconds.', 'smooth zoom wheel mimics real cinema lenses.', 'gesture shutter snaps selfies hands-free.', 'charges your phone in emergencies via reverse USB.', 'folds small enough for jacket pockets or slings.'],
  },
  {
    key: 'mirror',
    image: '/src/assets/images/prod_led_mirror_1798157328922.jpg',
    category: 'Home Needs',
    skuPrefix: 'MR',
    baseMin: 27,
    baseMax: 92,
    heroName: 'Champagne Halo Touch LED Vanity Mirror',
    heroDesc: 'CRI-97 cordless glowing vanity mirror with 3 daylight-to-evening tones and smooth stepless touch dimming.',
    adjectives: ['Champagne', 'Pearl-Glow', 'Nordic-Halo', 'Daylight-True', 'Cloud-Base', 'Rose-Trim', 'Silk-Frame', 'Minimal-Glow', 'Radiant'],
    features: ['CRI-97 Ring', '3-Tone Kelvin', 'USB-C Cordless', '360° Swivel', 'Memory-Dimmer'],
    nouns: ['Vanity Mirror', 'Halo Mirror', 'Glow Glass', 'Desk Mirror', 'Beauty Light'],
    perks: ['weighted tray base holds rings, clips, and lip balm.', 'soft frosted diffuser eliminates harsh eye glare.', 'distortion-free optical glass with subtle 5x zoom.', 'lasts up to 12 days per USB-C charge cycle.', 'instant studio fill light for morning routines.'],
  },
  {
    key: 'smartmug',
    image: '/src/assets/images/prod_smart_mug_1798157329097.jpg',
    category: 'Kitchen',
    skuPrefix: 'MG',
    baseMin: 28,
    baseMax: 96,
    heroName: 'Sage Self-Warming Smart Ceramic Mug',
    heroDesc: 'Matte glazed thermal mug keeping coffee, matcha, or chai at your exact sip temperature on a slim coaster.',
    adjectives: ['Sage-Matte', 'Matcha-Clay', 'Oat-Cream', 'Slate-Brew', 'Dusk-Teal', 'Nordic-Glaze', 'Steam-Lock', 'Velvet-Cup', 'Warm-Edge'],
    features: ['55°C Hold-Temp', 'Auto-Sleep Pad', '350ml Ceramic', 'LED Dot Glow', 'Spill-Safe Base'],
    nouns: ['Smart Mug', 'Warming Cup', 'Brew Mug', 'Desk Mug', 'Thermal Cup'],
    perks: ['keeps drinks hot for hours during deep work.', 'gravity sensor shuts pad off when mug lifts.', 'wide easy-clean rim suits lattes and herbal teas.', 'doubles as a sleek 15W coaster for earbuds.', 'cool-touch ergonomic handle stays comfortable.'],
  },
  {
    key: 'ssd',
    image: '/src/assets/images/prod_portable_ssd_1798157329203.jpg',
    category: 'Digital Utilities',
    skuPrefix: 'SD',
    baseMin: 38,
    baseMax: 229,
    heroName: 'Deep-Teal 2000MB/s Pocket NVMe SSD',
    heroDesc: 'Pocket-sized anodized aluminum drive built for 4K video edits, fast photo backups, and encrypted vaults.',
    adjectives: ['Deep-Teal', 'Anodized', 'Vault-Grade', 'Pocket-Pro', 'Speed-Line', 'Alloy-Armor', 'Cyber-Slim', 'Creator-Fast', 'Stealth'],
    features: ['512GB 10Gbps', '1TB USB-3.2', '2TB 2000MB/s', '4TB Studio', 'AES-256 Lock'],
    nouns: ['NVMe Drive', 'Pocket SSD', 'Creator Vault', 'Flash Drive', 'Media Disk'],
    perks: ['direct ProRes mobile recording over USB-C.', 'IP65 splash & 2m drop-resistant alloy frame.', 'heat-sink ribs prevent throttling on big renders.', 'includes braided USB-C to C + A adapter tip.', 'silent zero-moving-parts reliability on trips.'],
  },
  {
    key: 'airpurifier',
    image: '/src/assets/images/prod_desk_air_1798157331157.jpg',
    category: 'Home Needs',
    skuPrefix: 'AP',
    baseMin: 34,
    baseMax: 138,
    heroName: 'Cloud-White Whisper HEPA Desk Purifier',
    heroDesc: 'Compact vertical air cleaner with H13 true HEPA filter, aromatherapy tray, and calming soft teal night glow.',
    adjectives: ['Cloud-White', 'Whisper-Air', 'Pure-Halo', 'Nordic-Mist', 'Breeze-Core', 'Calm-Louver', 'Clean-Room', 'Fresh-Node', 'Feather-Air'],
    features: ['H13 True-HEPA', '20dB Sleep', 'Teal Night-Ring', '360° Intake', 'Aroma-Ready'],
    nouns: ['Air Purifier', 'Clean Tower', 'Desk Cleaner', 'HEPA Pod', 'Air Fresher'],
    perks: ['captures dust, pollen, pet dander, and odors.', 'subtle glowing status ring dims for bedrooms.', 'compact footprint fits nightstands and shelves.', 'twist-off bottom swaps filters in 10 seconds.', 'low-watt USB-C power works off laptop hubs.'],
  },
  {
    key: 'headphones',
    image: '/src/assets/images/prod_headphones_1798122714049.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'HP',
    baseMin: 46,
    baseMax: 215,
    heroName: 'Studio Cloud-Foam Wireless ANC Cans',
    heroDesc: 'Over-ear acoustic flagship with memory-foam cushions, adaptive noise cancelling, and 60-hour marathon battery.',
    adjectives: ['Studio-Tuned', 'Cloud-Foam', 'Acoustic-Pro', 'Obsidian', 'Velvet-Cup', 'Flight-Ready', 'Heritage', 'Sleek-Band', 'Spatial'],
    features: ['60H Battery', 'Adaptive ANC', 'Hi-Res Wired', 'Fold-Flat', 'Transparency'],
    nouns: ['Headphones', 'Over-Ears', 'Studio Cans', 'Audio Headset', 'Monitor Cans'],
    perks: ['zero-clamp headband crafted for 6-hour flights.', 'multi-point link switches smoothly phone to PC.', 'USB-C quick charge delivers 5 hours in 5 mins.', 'hard-shell travel pouch keeps gear protected.', 'rich balanced stage with tight controlled bass.'],
  },
  {
    key: 'smartwatch',
    image: '/src/assets/images/prod_smart_watch_1798122713222.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'SW',
    baseMin: 39,
    baseMax: 192,
    heroName: 'AMOLED Always-On Titanium Smart Watch',
    heroDesc: 'Edge-to-edge crisp display with dual-band GPS runs, quick-reply notifications, and 10-day battery life.',
    adjectives: ['AMOLED-Bright', 'Ultra-Thin', 'Chrono-Bezel', 'Trail-Tough', 'Sport-Loop', 'Obsidian', 'Glacier-Steel', 'Active-Fit', 'Minimal'],
    features: ['Dual-Band GPS', '10-Day Cell', '5ATM Water', 'Bluetooth Call', 'Sleep & SpO2'],
    nouns: ['Smart Watch', 'Fitness Watch', 'Time Tracker', 'Daily Watch', 'Sport Chrono'],
    perks: ['quick-swap 22mm bands go gym to evening out.', 'raise-to-wake sapphire-tough curved glass.', 'guided breathing & hydration reminders built in.', 'music control & camera shutter on your wrist.', 'syncs smoothly across iOS and Android devices.'],
  },
  {
    key: 'speaker',
    image: '/src/assets/images/prod_speaker_1798122717845.jpg',
    category: 'Tech & Audio',
    skuPrefix: 'SP',
    baseMin: 25,
    baseMax: 135,
    heroName: '360° Woven-Fabric Portable Sound Drum',
    heroDesc: 'Warm room-filling stereo acoustics wrapped in water-resistant acoustic knit with 18-hour battery.',
    adjectives: ['Acoustic-Knit', 'Warm-Bass', 'Patio-Proof', 'Nordic-Weave', 'Pocket-Boom', 'Stereo-Core', 'Urban-Clip', 'Tactile', 'Studio-Mini'],
    features: ['360° Sound', 'IPX7 Sealed', 'Stereo-Pair', '18H Playtime', 'Hands-Free Mic'],
    nouns: ['Speaker', 'Sound Drum', 'Audio Orb', 'Mini Bar', 'Desk Speaker'],
    perks: ['link two units wirelessly for true wide stereo.', 'balanced mid-tones shine on podcasts & playlists.', 'weighted silicone base prevents desk rattle.', 'tactile raised volume buttons work in the dark.', 'loop strap clips neatly onto backpacks & bikes.'],
  },
  {
    key: 'laptop',
    image: '/src/assets/images/prod_laptop_pro_1798122714852.jpg',
    category: 'Digital Utilities',
    skuPrefix: 'DU',
    baseMin: 4.5,
    baseMax: 36,
    heroName: 'Creator OS & Notion-Ready Life Bundle',
    heroDesc: 'Complete digital productivity hub with sprint planners, budget sheets, invoice kits, and dark-mode widgets.',
    adjectives: ['Minimalist', 'Creator', 'Deep-Work', 'Remote-Pro', 'Gen-Z', 'Side-Hustle', 'Executive', 'Student', 'Clean-UI'],
    features: ['Life-OS Pack', 'Finance Suite', 'Client CRM', 'Content Hub', 'Goal Engine'],
    nouns: ['Template Kit', 'Digital Suite', 'Workflow Pack', 'Starter Bundle', 'OS Toolkit'],
    perks: ['instant cloud download with lifetime updates.', 'works seamlessly on laptop, iPad, and mobile.', 'step-by-step quickstart video walkthrough included.', 'light & dark minimal aesthetic ready out of box.', 'editable formulas with zero coding required.'],
  },
  {
    key: 'backpack',
    image: '/src/assets/images/prod_backpack_1798122750861.jpg',
    category: 'Home Needs',
    skuPrefix: 'BP',
    baseMin: 27,
    baseMax: 108,
    heroName: 'WeatherSeal 16" Tech Commuter Pack',
    heroDesc: 'Minimal water-repellent everyday pack with suspended laptop cradle, hidden passport vault, and cable bay.',
    adjectives: ['WeatherSeal', 'Urban-Matte', 'Cordura-Weave', 'Cabin-Ready', 'Stealth-Slim', 'Daytrip', 'Nomad-Lite', 'Structured', 'Soft-Touch'],
    features: ['16" Vault Bay', 'Luggage Strap', 'Hidden Pocket', 'USB-Pass Port', 'Air-Mesh Back'],
    nouns: ['Tech Backpack', 'Daypack', 'Commuter Bag', 'Creator Pack', 'City Carryall'],
    perks: ['stands upright on cafe floors without slumping.', 'quick-access fleece pocket guards sunglasses.', 'magnetic key tether saves digging at doors.', 'breathable contoured straps reduce shoulder load.', 'dual side sleeves grip water bottles & tripods.'],
  },
  {
    key: 'sensor',
    image: '/src/assets/images/prod_sensor_kit_1798122750785.jpg',
    category: 'Home Needs',
    skuPrefix: 'SN',
    baseMin: 18,
    baseMax: 84,
    heroName: 'Matter-Ready Home Climate Sensor Pod',
    heroDesc: 'Magnetic wireless smart-home hub monitoring CO2, temp, humidity, and motion alerts with zero hub clutter.',
    adjectives: ['Matter-Ready', 'Thread-Mesh', 'Compact', 'AirGuard', 'Nordic-White', 'Smart-Home', 'Eco-Sense', 'Multi-Room', 'Ultra-Thin'],
    features: ['CO2 + Humidity', 'Motion Alert', 'Magnetic Mount', '2-Year Cell', 'Door Contact'],
    nouns: ['Sensor Kit', 'Home Node', 'Climate Pod', 'Smart Trigger', 'Alert Pack'],
    perks: ['peel-and-stick installation takes under a minute.', 'encrypted local alerts with zero privacy creep.', 'triggers lamps, fans, or AC routines automatically.', 'clean minimalist shell disappears on pale walls.', 'works with modern voice & home automation apps.'],
  },
  {
    key: 'desklamp',
    image: '/src/assets/images/prod_desk_lamp_1798122712845.jpg',
    category: 'Lighting',
    skuPrefix: 'DL',
    baseMin: 22,
    baseMax: 99,
    heroName: 'Architect CRI-98 Matte Desk Lamp',
    heroDesc: 'Counter-balanced articulated arm with flicker-free eye-care optics, capacitive dimmer, and warm amber mode.',
    adjectives: ['Architect', 'Matte-Cream', 'Circadian', 'Frost-Glow', 'Zero-Glare', 'Articulated', 'Studio-Arc', 'Nordic', 'Sleek-Arm'],
    features: ['CRI-98 Optics', 'Touch-Slider', 'Auto-Schedule', 'USB-C Base', 'Bi-Color LED'],
    nouns: ['Desk Lamp', 'Task Light', 'Reading Arm', 'Studio Lamp', 'Focus Glow'],
    perks: ['smooth tilt hinge holds exact sketch angles.', 'low-blue bedtime preset protects evening sleep.', 'tiny base footprint saves space beside monitors.', 'preset memory recalls your favorite brightness.', '50,000-hour cool-touch LED array built to last.'],
  },
  {
    key: 'pourover',
    image: '/src/assets/images/prod_pour_over_1798122751567.jpg',
    category: 'Kitchen',
    skuPrefix: 'PO',
    baseMin: 19,
    baseMax: 82,
    heroName: 'Borosilicate Barista Pour-Over Carafe',
    heroDesc: 'Thermal hand-blown coffee & tea brewer with spiral ceramic dripper, cool-touch collar, and stainless scoop.',
    adjectives: ['Borosilicate', 'Slow-Brew', 'Thermal-Glass', 'Craft-Ceramic', 'Fluted-Clear', 'Morning-Ritual', 'Minimalist', 'Walnut-Grip', 'Field-Brew'],
    features: ['600ml Server', 'Spiral Dripper', 'PID-Spout', 'Heat-Collar', 'Filter-Set'],
    nouns: ['Pour-Over Set', 'Brew Carafe', 'Coffee Server', 'Drip Kit', 'Tea Vessel'],
    perks: ['precision narrow lip guarantees zero drips.', 'dishwasher-safe thick lab-grade clear glass.', 'even flow ribs unlock sweet clean aroma notes.', 'doubles gracefully for iced pour-over & loose tea.', 'compact silhouette fits cozy apartment counters.'],
  },
  {
    key: 'grinder',
    image: '/src/assets/images/prod_espresso_grinder_1798122712666.jpg',
    category: 'Kitchen',
    skuPrefix: 'GR',
    baseMin: 36,
    baseMax: 164,
    heroName: '24-Step Silent Burr Espresso Grinder',
    heroDesc: 'Precision conical steel burr mill with anti-static chute, magnetic catch cup, and single-dose retention.',
    adjectives: ['Stepped-Burr', 'Single-Dose', 'Quiet-Drive', 'Matte-Steel', 'Micro-Tune', 'Barista-Spec', 'Cordless-USB', 'Counter-Slim', 'Chef-Line'],
    features: ['24-Click Dial', 'Conical Steel', 'Anti-Static', 'Magnetic Cup', 'Low-Retention'],
    nouns: ['Bean Grinder', 'Burr Mill', 'Coffee Mill', 'Spice Grinder', 'Espresso Mill'],
    perks: ['dials cleanly from fine espresso to cold brew.', 'quiet insulated motor spares early-morning roommates.', 'one-twist disassembly makes weekly brushing quick.', 'freshly ground clarity in under 18 seconds flat.', 'weighted base prevents countertop walk during grind.'],
  },
  {
    key: 'clock',
    image: '/src/assets/images/prod_table_clock_1798122750640.jpg',
    category: 'Lighting',
    skuPrefix: 'CK',
    baseMin: 14,
    baseMax: 68,
    heroName: 'Silent-Sweep Ceramic Nightstand Clock',
    heroDesc: 'Phone-free minimalist bedside timepiece with warm tap-to-light dial, gentle chime, and zero audible ticking.',
    adjectives: ['Silent-Sweep', 'Ceramic-Matte', 'Warm-Amber', 'Nordic-Round', 'Deep-Focus', 'Brushed-Edge', 'Soft-Glow', 'Minimalist', 'Bedside'],
    features: ['Tap-Glow Dial', 'Zero-Tick', 'Gentle Chime', 'USB-C Night', 'Pomodoro-Mark'],
    nouns: ['Table Clock', 'Desk Timer', 'Shelf Clock', 'Sleep Clock', 'Analog Dial'],
    perks: ['helps reclaim phone-free mornings & restful sleep.', 'high-contrast hands stay legible in dim light.', 'soft silicone feet protect oak & glass surfaces.', 'snooze dome button feels satisfying in half-sleep.', 'clean focal accent elevates minimalist bedrooms.'],
  },
];

function extractWords(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
}

// Deterministic per-pool combo picker avoiding repeated words inside a single title
function pickCombo(pool: ImagePoolSpec, variantIdx: number) {
  const aLen = pool.adjectives.length; // 9
  const fLen = pool.features.length; // 5
  const nLen = pool.nouns.length; // 5
  const pLen = pool.perks.length; // 5

  // Cycle across coprime strides so adjacent items in the same pool never look similar
  let aIdx = (variantIdx * 4 + 1) % aLen;
  let fIdx = (variantIdx * 3 + Math.floor(variantIdx / aLen)) % fLen;
  let nIdx = (variantIdx * 2 + Math.floor(variantIdx / 3)) % nLen;
  const pIdx = (variantIdx + Math.floor(variantIdx / 5)) % pLen;

  const adjWords = new Set(extractWords(pool.adjectives[aIdx]!));
  for (let i = 0; i < fLen; i += 1) {
    const fw = extractWords(pool.features[fIdx]!);
    if (!fw.some((w) => adjWords.has(w))) break;
    fIdx = (fIdx + 1) % fLen;
  }

  const usedWords = new Set([...adjWords, ...extractWords(pool.features[fIdx]!)]);
  for (let i = 0; i < nLen; i += 1) {
    const nw = extractWords(pool.nouns[nIdx]!);
    if (!nw.some((w) => usedWords.has(w))) break;
    nIdx = (nIdx + 1) % nLen;
  }

  return {
    adj: pool.adjectives[aIdx]!,
    feat: pool.features[fIdx]!,
    noun: pool.nouns[nIdx]!,
    perk: pool.perks[pIdx]!,
  };
}

// Curated distinct edition labels used only as natural product spec qualifiers
const SIZE_TAGS = [
  'Gen 2', 'Lite', 'Pro', 'Plus', 'Max', 'Air', 'Core', 'S2', 'V3',
  'Mini', 'Evo', 'One', 'Neo', 'Flex', 'Zen', 'Pulse', 'Edge', 'Go',
  'Flow', 'Peak', 'Prime', 'Slim', 'Sync', 'Tune', 'Wave', 'Arc', 'Dot',
  'Pure', 'Aura', 'Nova', 'Glow', 'Beam', 'Axis', 'Mode', 'Dock', 'Line',
  'Snap', 'Flip', 'Loop', 'Nest', 'Grid', 'Pair', 'Pack', 'Base',
];

export function buildUniqueStoreCatalog(totalCount = 1080): SeedStoreProduct[] {
  const products: SeedStoreProduct[] = [];
  const usedNames = new Set<string>();
  const usedPriceCents = new Set<number>();

  // Reserve exact unique integer cent values by spacing each item strictly monotonically within a realistic band
  const itemsPerPool = Math.floor(totalCount / IMAGE_POOLS.length); // 45 per pool * 24 = 1080

  const allocateUniquePrice = (rawTarget: number, salt: number): number => {
    let cents = Math.round(Math.max(3.15, rawTarget) * 100);
    // Slight realistic retail nudge (avoiding identical prices anywhere in the entire catalog)
    let step = 0;
    while (usedPriceCents.has(cents)) {
      step += 1;
      const offset = step % 2 === 1 ? Math.ceil(step / 2) * 3 : -Math.ceil(step / 2) * 2;
      cents = Math.max(315, Math.round(rawTarget * 100) + offset + (salt % 7));
      if (cents < 315) cents = 315 + step * 5;
    }
    usedPriceCents.add(cents);
    return Number((cents / 100).toFixed(2));
  };

  let seq = 1;
  // Outer loop over slot index so every contiguous slice of 24 items uses ALL 24 distinct images once!
  for (let slot = 0; slot < itemsPerPool; slot += 1) {
    for (let pIdx = 0; pIdx < IMAGE_POOLS.length; pIdx += 1) {
      const pool = IMAGE_POOLS[pIdx]!;
      const id = `bs-${String(seq).padStart(4, '0')}`;
      const sku = `${pool.skuPrefix}-${String(100 + slot * 17 + pIdx).padStart(4, '0')}`;

      let name = '';
      let description = '';
      if (slot === 0) {
        name = pool.heroName;
        description = pool.heroDesc;
      } else {
        const { adj, feat, noun, perk } = pickCombo(pool, slot);
        const baseTitle = `${adj} ${feat} ${noun}`;
        const baseLower = baseTitle.toLowerCase();
        let tagIdx = (slot - 1 + pIdx * 3) % SIZE_TAGS.length;
        let tag = SIZE_TAGS[tagIdx]!;
        for (let tries = 0; tries < SIZE_TAGS.length; tries += 1) {
          const tLower = tag.toLowerCase();
          if (!baseLower.includes(tLower)) break;
          tagIdx = (tagIdx + 1) % SIZE_TAGS.length;
          tag = SIZE_TAGS[tagIdx]!;
        }
        let candidate = `${baseTitle} ${tag}`;
        let guard = 1;
        while (usedNames.has(candidate.toLowerCase())) {
          guard += 1;
          candidate = `${baseTitle} ${tag} ${guard}`;
        }
        name = candidate;
        description = `${feat} build in a ${adj.toLowerCase()} finish — ${perk}`;
      }

      if (usedNames.has(name.toLowerCase())) {
        name = `${name} #${seq}`;
      }
      usedNames.add(name.toLowerCase());

      // Spread prices across each pool's full realistic band with a coprime permutation
      // so consecutive pages mix entry, mid-tier, and flagship price points naturally.
      const priceSlot = slot === 0 ? Math.floor((pIdx * 13) % Math.max(1, itemsPerPool - 1)) : (slot * 17 + pIdx * 7) % itemsPerPool;
      const ratio = priceSlot / Math.max(1, itemsPerPool - 1);
      const wave = (((seq * 37) % 19) - 9) * 0.43;
      const targetPrice = pool.baseMin + (pool.baseMax - pool.baseMin) * ratio + wave;
      const price = allocateUniquePrice(targetPrice, seq);

      products.push({
        id,
        sku,
        name,
        category: pool.category,
        price,
        image: pool.image,
        description,
        sortOrder: seq,
      });

      seq += 1;
    }
  }

  return products;
}
