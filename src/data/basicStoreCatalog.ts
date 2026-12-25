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

import {
  BasicStoreCategory,
  BasicStoreProduct,
  BasicStoreSettings,
} from '../types';

export type { BasicStoreCategory, BasicStoreProduct, BasicStoreSettings };

export const INITIAL_BASIC_STORE_SETTINGS: BasicStoreSettings = {
  enabled: true,
  storeName: 'Essentials Store 🎁',
  badgeLabel: 'BASIC',
  subtitle: 'Open to everyone · 0.00 USDT balance required',
  iconDataUrl: null,
  promoTitle: 'Order 3 Products at Once — Unlock 1 Free Bonus Gift!',
  giftThreshold: 3,
  trc20Address: '',
  trc20QrDataUrl: null,
  paymentProcedure:
    '1. Confirm your order total and gift status.\n2. Copy the TRC-20 network address shown above or scan the QR code.\n3. Ensure you select the TRON (TRC-20) network when sending USDT.\n4. Enter your transaction reference (TXID) below and confirm your order.',
};

export const BASIC_STORE_CATEGORIES: BasicStoreCategory[] = [
  'All',
  'Tech & Audio',
  'Workspace',
  'Home Needs',
  'Lighting',
  'Kitchen',
  'Digital Utilities',
];

interface EditionSpec {
  label: string;
  spec: string;
  priceFactor: number;
}

const EDITIONS_BY_CATEGORY: Record<Exclude<BasicStoreCategory, 'All'>, EditionSpec[]> = {
  'Tech & Audio': [
    { label: 'Aero Series', spec: 'Ultra-light composite shell with Bluetooth 5.4 multipoint.', priceFactor: 1.0 },
    { label: 'Spatial Ultra', spec: 'Head-tracked 3D soundstage with adaptive ANC.', priceFactor: 1.18 },
    { label: 'Studio Pro', spec: 'Reference-tuned drivers with low-latency wireless mode.', priceFactor: 1.24 },
    { label: 'Stealth Matte', spec: 'Anti-fingerprint ceramic coat and stealth LEDs.', priceFactor: 1.05 },
    { label: 'Titanium Line', spec: 'Brushed alloy hinges with extended battery cell.', priceFactor: 1.32 },
    { label: 'Creator Gen 4', spec: 'AI voice isolation mic tuned for calls and streams.', priceFactor: 1.14 },
    { label: 'Nomad Lite', spec: 'USB-C rapid boost charge with fold-flat travel case.', priceFactor: 0.92 },
    { label: 'Carbon Max', spec: 'Reinforced travel housing and deep-bass EQ preset.', priceFactor: 1.28 },
    { label: 'Pulse Edition', spec: 'Tactile rotary dial control with dual-device sync.', priceFactor: 1.08 },
    { label: 'Quantum V2', spec: 'Lossless codec ready with 40-hour standby endurance.', priceFactor: 1.38 },
  ],
  Workspace: [
    { label: 'Pro Dock', spec: 'Cable-free desk layout with magnetic accessory anchors.', priceFactor: 1.0 },
    { label: 'Creator Gen 4', spec: 'Optimized for dual-screen workflows and crisp audio.', priceFactor: 1.16 },
    { label: 'Ergonomic Plus', spec: 'Comfort-first geometry built for long deep-work blocks.', priceFactor: 1.1 },
    { label: 'Stealth Slate', spec: 'Low-glare matte charcoal finish for minimalist desks.', priceFactor: 1.06 },
    { label: 'Titanium Line', spec: 'CNC-milled aluminum accents with weighted stability.', priceFactor: 1.28 },
    { label: 'Hybrid Remote', spec: 'Instant plug-and-play setup for home or office days.', priceFactor: 1.04 },
    { label: 'Nomad Lite', spec: 'Compact footprint engineered to slip into carry-ons.', priceFactor: 0.9 },
    { label: 'Focus Studio', spec: 'Quiet-touch engineering with distraction-free indicators.', priceFactor: 1.12 },
    { label: 'Executive Mark II', spec: 'Premium brushed trim with reinforced travel sleeve.', priceFactor: 1.34 },
    { label: 'Carbon Max', spec: 'High-durability weave rated for daily studio commutes.', priceFactor: 1.22 },
  ],
  'Home Needs': [
    { label: 'Matter Ready', spec: 'Works seamlessly with modern smart-home routines.', priceFactor: 1.0 },
    { label: 'Thread Pro', spec: 'Low-energy mesh telemetry with instant alert sync.', priceFactor: 1.15 },
    { label: 'Nordic Matte', spec: 'Soft tactile neutral shell built for calm interiors.', priceFactor: 1.04 },
    { label: 'AirGuard V3', spec: 'High-accuracy micro-sensor calibration out of the box.', priceFactor: 1.18 },
    { label: 'Eco Pulse', spec: 'Long-life rechargeable cell with sleep optimization.', priceFactor: 0.96 },
    { label: 'WeatherSeal', spec: 'Moisture-resistant gasket housing for entryways.', priceFactor: 1.12 },
    { label: 'QuietHome', spec: 'Zero-hum electronics tuned for restful bedrooms.', priceFactor: 1.02 },
    { label: 'Nomad Carry', spec: 'Lightweight compact geometry for travel and errands.', priceFactor: 0.91 },
    { label: 'Apex Edition', spec: 'Dual-band wireless chip with encrypted local logging.', priceFactor: 1.26 },
    { label: 'Studio Reserve', spec: 'Collector-grade anodized trim with magnetic dock.', priceFactor: 1.31 },
  ],
  Lighting: [
    { label: 'CRI-98 Studio', spec: 'True-to-life color rendering with flicker-free driver.', priceFactor: 1.0 },
    { label: 'Circadian Auto', spec: 'Shifts smoothly from crisp daylight to warm amber.', priceFactor: 1.14 },
    { label: 'Halo Dimmer', spec: 'Stepless capacitive touch slider with preset memory.', priceFactor: 1.06 },
    { label: 'Matter Smart', spec: 'App-free schedule timers and low-power night mode.', priceFactor: 1.19 },
    { label: 'Solaris Bi-Color', spec: 'Dual-tone 2700K–6500K LED bar for desk accuracy.', priceFactor: 1.12 },
    { label: 'Frost Glass', spec: 'Soft anti-glare diffuser ideal for late-night reading.', priceFactor: 1.05 },
    { label: 'Architect Arc', spec: 'Precision counter-balanced joint for wide reach.', priceFactor: 1.26 },
    { label: 'USB-C Portable', spec: 'Cordless lithium base delivers up to 14 hours glow.', priceFactor: 0.94 },
    { label: 'Ambient Prism', spec: 'Indirect wall-wash backlight reduces screen fatigue.', priceFactor: 1.16 },
    { label: 'Titanium Line', spec: 'Machined aluminum spine with whisper-smooth tilt.', priceFactor: 1.32 },
  ],
  Kitchen: [
    { label: 'Barista Pro', spec: 'Precision calibration tuned for repeatable daily brews.', priceFactor: 1.0 },
    { label: 'ThermoLock', spec: 'Double-wall heat retention with cool-touch collar.', priceFactor: 1.12 },
    { label: 'Smart Temp', spec: 'Rapid PID stability with one-degree preset control.', priceFactor: 1.24 },
    { label: 'Stealth Matte', spec: 'Powder-coated steel body resists fingerprints & steam.', priceFactor: 1.06 },
    { label: 'USB-C Travel', spec: 'Cordless rechargeable motor built for office & trips.', priceFactor: 0.95 },
    { label: 'QuietMill V2', spec: 'Acoustic-damped gearbox keeps morning prep serene.', priceFactor: 1.15 },
    { label: 'Craft Ceramic', spec: 'Smooth non-reactive finish preserves pure aroma.', priceFactor: 1.08 },
    { label: 'Micro-Dose', spec: 'Zero-retention chute ensures fresh grounds every cup.', priceFactor: 1.21 },
    { label: 'Chef Reserve', spec: 'Heavy-gauge stainless build with magnetic catch cup.', priceFactor: 1.29 },
    { label: 'Minimalist Duo', spec: 'Compact countertop profile fits tight kitchen nooks.', priceFactor: 0.92 },
  ],
  'Digital Utilities': [
    { label: 'Starter Pack', spec: 'Instant digital download compatible with desktop & tablet.', priceFactor: 1.0 },
    { label: 'Creator Suite', spec: 'Includes editable source files and dark-mode layouts.', priceFactor: 1.22 },
    { label: 'Pro Bundle', spec: 'Automated dashboards with lifetime template updates.', priceFactor: 1.35 },
    { label: 'AI Workflow Kit', spec: 'Streamlined prompt cards and structured checklists.', priceFactor: 1.28 },
    { label: 'Minimalist UI', spec: 'Calm typography and distraction-free daily views.', priceFactor: 1.05 },
    { label: 'Team Edition', spec: 'Shareable layouts with clean role and milestone tabs.', priceFactor: 1.42 },
    { label: 'Mobile Ready', spec: 'Responsive sheets formatted for quick phone check-ins.', priceFactor: 0.92 },
    { label: '4K Master Pack', spec: 'Ultra-sharp lossless assets with balanced color grades.', priceFactor: 1.18 },
    { label: 'Deep-Work OS', spec: 'Built around sprint planning and weekly reflection logs.', priceFactor: 1.14 },
    { label: 'Executive Vault', spec: 'All-in-one archive with clean export presets.', priceFactor: 1.48 },
  ],
};

const CATEGORY_TEMPLATES: Array<{
  category: Exclude<BasicStoreCategory, 'All'>;
  items: Array<{ name: string; image: string; price: number; desc: string }>;
}> = [
  {
    category: 'Tech & Audio',
    items: [
      { name: 'Wireless ANC Over-Ear Headphones', image: headphonesImg, price: 58.0, desc: 'Plush memory-foam cups with crisp studio clarity.' },
      { name: '360° Portable Bluetooth Speaker', image: speakerImg, price: 34.0, desc: 'Warm omnidirectional acoustics in a pocket shell.' },
      { name: 'AMOLED Fitness Smart Watch', image: smartWatchImg, price: 44.5, desc: 'High-brightness display with sleep and heart insights.' },
      { name: 'Foldable Travel Noise-Cancel Cans', image: headphonesImg, price: 49.9, desc: 'Flight-ready audio isolation and long battery life.' },
      { name: 'IPX7 Waterproof Smart Speaker', image: speakerImg, price: 29.5, desc: 'Acoustic mesh shell ready for shower or patio.' },
      { name: 'Slim Daily Biometric Watch', image: smartWatchImg, price: 39.0, desc: 'Featherlight bezel with effortless gesture wake.' },
      { name: 'Low-Latency Esports Headset', image: headphonesImg, price: 54.2, desc: 'Directional sound cues and breathable mesh pads.' },
      { name: 'Acoustic Bookshelf Stereo Speaker', image: speakerImg, price: 42.8, desc: 'Balanced midrange tuned for bedrooms and studios.' },
      { name: 'Brushed Steel Chrono Smart Watch', image: smartWatchImg, price: 62.0, desc: 'Interchangeable straps with crisp call alerts.' },
      { name: 'Commuter Hybrid ANC Headphones', image: headphonesImg, price: 45.6, desc: 'Transparency mode keeps city streets audible.' },
      { name: 'Magnetic Clip Mini Speaker', image: speakerImg, price: 21.9, desc: 'Snap onto backpacks, racks, or metallic desks.' },
      { name: 'Sport Loop GPS Smart Watch', image: smartWatchImg, price: 47.3, desc: 'Quick-dry woven band built for outdoor runs.' },
      { name: 'Hi-Fi Reference Wireless Cans', image: headphonesImg, price: 68.5, desc: 'Detailed treble response for mastering and vinyl.' },
      { name: 'Compact Desktop Soundbar Speaker', image: speakerImg, price: 37.6, desc: 'Dual-driver clarity tucked beneath your monitor.' },
      { name: 'Ultra-Thin Matte Smart Watch', image: smartWatchImg, price: 41.8, desc: 'All-week battery standby with silent haptics.' },
      { name: 'Fast-Charge USB-C Headphones', image: headphonesImg, price: 51.4, desc: '10-minute top-up unlocks hours of wireless play.' },
      { name: 'Fabric Studio Voice Speaker', image: speakerImg, price: 32.5, desc: 'Neutral acoustic weave complements modern rooms.' },
      { name: 'Rugged Trail Outdoor Watch', image: smartWatchImg, price: 55.9, desc: 'Reinforced bezel engineered for rain and dust.' },
    ],
  },
  {
    category: 'Workspace',
    items: [
      { name: 'Aluminum Ultrabook Workstation', image: laptopProImg, price: 189.0, desc: 'Precision portable setup anchor for creators.' },
      { name: 'Tech-Organized Commuter Backpack', image: backpackImg, price: 28.4, desc: 'Dedicated bays for laptops, docks, and cables.' },
      { name: 'Pomodoro Silent Desk Clock', image: tableClockImg, price: 16.5, desc: 'Minimalist analog sweep keeps sprints on track.' },
      { name: 'Shock-Safe Laptop Sleeve Kit', image: laptopProImg, price: 42.0, desc: 'Padded microfiber armor for 13–15" notebooks.' },
      { name: 'Deep-Work ANC Studio Headset', image: headphonesImg, price: 59.5, desc: 'Tune out open-office chatter in seconds.' },
      { name: 'Monitor Bar Glare-Free Lamp', image: deskLampImg, price: 29.0, desc: 'Asymmetric optics keep screens reflection-free.' },
      { name: 'Conference Beamform Speaker', image: speakerImg, price: 36.8, desc: 'Crisp 360° mic array for hybrid team meetings.' },
      { name: 'Smart Desk Climate Sensor', image: sensorKitImg, price: 25.4, desc: 'Track CO2, temp, and humidity at your seat.' },
      { name: 'Modular Tech Briefcase Pack', image: backpackImg, price: 37.9, desc: 'Expandable zippered compartments for daily gear.' },
      { name: 'Timebox Dual-Dial Desk Clock', image: tableClockImg, price: 18.2, desc: 'High-contrast markers built for quick glances.' },
      { name: 'Ergonomic Riser Ultrabook Stand', image: laptopProImg, price: 54.0, desc: 'Elevates displays for comfortable neck alignment.' },
      { name: 'Neutral Monitor Audio Headset', image: headphonesImg, price: 64.0, desc: 'Flat acoustic signature for video timelines.' },
      { name: 'Drafting Swing-Arm Desk Lamp', image: deskLampImg, price: 27.6, desc: 'Wide-span reach lights notebooks and sketches.' },
      { name: 'Near-Field Stereo Desk Speaker', image: speakerImg, price: 41.2, desc: 'Clean stereo imaging beside ultrawide displays.' },
      { name: 'Occupancy Presence Desk Sensor', image: sensorKitImg, price: 21.8, desc: 'Trigger lighting and reminders automatically.' },
      { name: 'Slim Urban Work Backpack', image: backpackImg, price: 32.5, desc: 'Water-shedding shell styled for studio commutes.' },
      { name: 'Machined Alloy Desk Timepiece', image: tableClockImg, price: 22.9, desc: 'Weighted silent sweep accent for clean desks.' },
      { name: 'Dual-Display Travel Deck Kit', image: laptopProImg, price: 98.0, desc: 'Expand portable screen space anywhere you work.' },
    ],
  },
  {
    category: 'Home Needs',
    items: [
      { name: 'Minimalist Ceramic Table Clock', image: tableClockImg, price: 14.5, desc: 'Silent bedside timepiece with warm matte glaze.' },
      { name: 'Smart Home Climate Sensor Kit', image: sensorKitImg, price: 24.9, desc: 'Live room temperature and humidity automation.' },
      { name: 'Everyday Tech Utility Backpack', image: backpackImg, price: 29.0, desc: 'Weather-sealed daily organizer pack.' },
      { name: 'Matte Edge Shelf Clock', image: tableClockImg, price: 16.2, desc: 'Compact silhouette styled for living room shelves.' },
      { name: 'Doorway Motion Alert Sensor', image: sensorKitImg, price: 19.8, desc: 'Peel-and-stick indoor presence detector pack.' },
      { name: 'Cabin-Ready Travel Daypack', image: backpackImg, price: 34.5, desc: 'Balanced harness built for effortless weekend trips.' },
      { name: 'Soft-Glow Nightstand Clock', image: tableClockImg, price: 12.9, desc: 'Warm low-glare dial with gentle wake chime.' },
      { name: 'Indoor Air Quality Mini Node', image: sensorKitImg, price: 27.4, desc: 'Instant comfort alerts for home wellness.' },
      { name: 'Packable Ultralight Sling Bag', image: backpackImg, price: 18.6, desc: 'Folds flat inside luggage until you need it.' },
      { name: 'Studio High-Contrast Wall Clock', image: tableClockImg, price: 21.0, desc: 'Crisp minimalist indices with brushed bezel.' },
      { name: 'Multi-Room Mesh Sensor Kit', image: sensorKitImg, price: 32.0, desc: 'Paired sensor pods with magnetic wall bases.' },
      { name: 'Cross-Body Weatherproof Pack', image: backpackImg, price: 23.7, desc: 'Quick-access pockets for keys, phone, and buds.' },
      { name: 'Nordic Wood-Trim Desk Clock', image: tableClockImg, price: 19.4, desc: 'Natural neutral accent for calm modern rooms.' },
      { name: 'Magnetic Entry Contact Sensor', image: sensorKitImg, price: 22.5, desc: 'Ultra-thin wireless trigger for doors and windows.' },
      { name: 'Cushioned Device Carry Pack', image: backpackImg, price: 31.8, desc: 'Padded sleeves protect tablets and chargers.' },
      { name: 'Whisper-Tick Study Timer Clock', image: tableClockImg, price: 15.9, desc: 'Zero distraction precision movement for reading.' },
      { name: 'Smart Humidity Control Monitor', image: sensorKitImg, price: 17.3, desc: 'Instant digital comfort dial with history trend.' },
      { name: 'Woven Matte Canvas Backpack', image: backpackImg, price: 26.4, desc: 'Reinforced straps with tidy inner mesh organizers.' },
    ],
  },
  {
    category: 'Lighting',
    items: [
      { name: 'Architect LED Desk Lamp', image: deskLampImg, price: 26.5, desc: 'Balanced articulated arm with smooth dimmer.' },
      { name: 'Warm Bedside Reading Lamp', image: deskLampImg, price: 22.0, desc: 'Flicker-free soft beam built for evening wind-down.' },
      { name: 'Touch-Bar Study Task Lamp', image: deskLampImg, price: 28.9, desc: 'Three calibrated color presets with memory chip.' },
      { name: 'Drafting Wide-Span Lamp', image: deskLampImg, price: 33.4, desc: 'Even illumination across dual-monitor workstations.' },
      { name: 'USB-C Clip Reading Light', image: deskLampImg, price: 15.6, desc: 'Flexible gooseneck attaches to shelves or frames.' },
      { name: 'Eye-Care Asymmetric Desk Bar', image: deskLampImg, price: 36.0, desc: 'Eliminates monitor glare during late coding sprints.' },
      { name: 'Sculpted Matte Accent Lamp', image: deskLampImg, price: 29.8, desc: 'Minimalist halo glow lifts dark room corners.' },
      { name: 'Cordless Portable Table Light', image: deskLampImg, price: 24.5, desc: 'Rechargeable ambient lamp moves room to room.' },
      { name: 'Precision Hobby Light Bar', image: deskLampImg, price: 39.2, desc: 'Focused shadow-free beam for detailed craft tables.' },
      { name: 'Amber Halo Nightstand Light', image: deskLampImg, price: 20.4, desc: 'Zero-blue warm mode supports restful sleep cycles.' },
      { name: 'Fold-Flat Nomad Travel Lamp', image: deskLampImg, price: 18.9, desc: 'Ultra-slim hinge slips neatly beside a laptop.' },
      { name: 'Dual-Joint Alloy Studio Lamp', image: deskLampImg, price: 31.7, desc: 'Smooth pivot tension with heavy low-profile base.' },
      { name: 'Back-Wall Ambient Halo Light', image: deskLampImg, price: 27.3, desc: 'Bias glow lowers eye contrast during night viewing.' },
      { name: 'Classic Dome Focus Lamp', image: deskLampImg, price: 25.1, desc: 'Targeted shade keeps warm light right on your page.' },
      { name: 'Auto-Schedule Smart Desk Lamp', image: deskLampImg, price: 34.8, desc: 'Adaptive dimming curve follows your workday.' },
      { name: 'Cool-Touch Soft-Glow Lamp', image: deskLampImg, price: 19.5, desc: 'Gentle diffuser safe for bedside and kids rooms.' },
      { name: 'Ceramic Base Minimalist Lamp', image: deskLampImg, price: 30.2, desc: 'Textured neutral finish blends into Scandinavian decor.' },
      { name: 'Directional Studio Spot Lamp', image: deskLampImg, price: 23.6, desc: 'Precision swivel head highlights desks and shelves.' },
    ],
  },
  {
    category: 'Kitchen',
    items: [
      { name: 'Gooseneck Pour-Over Kettle', image: pourOverImg, price: 28.5, desc: 'Precision flow spout for balanced daily brews.' },
      { name: 'Compact Burr Espresso Grinder', image: espressoGrinderImg, price: 46.0, desc: 'Stepped ceramic burrs for espresso and drip.' },
      { name: 'Thermal Glass Pour-Over Carafe', image: pourOverImg, price: 24.0, desc: 'Heat-retaining borosilicate brewer with silicone collar.' },
      { name: 'Steel Spice & Coffee Mill', image: espressoGrinderImg, price: 38.9, desc: 'Quiet pulse drive with fine stainless blades.' },
      { name: 'Matte Pour-Over Dripper Set', image: pourOverImg, price: 21.5, desc: 'Minimalist ceramic cone with calibrated scoop.' },
      { name: 'Single-Dose Countertop Grinder', image: espressoGrinderImg, price: 52.0, desc: 'Low-retention hopper preserves fresh roast notes.' },
      { name: 'Barista Kettle & Carafe Duo', image: pourOverImg, price: 36.4, desc: 'Paired matte pouring set built for slow mornings.' },
      { name: 'USB-C Portable Coffee Grinder', image: espressoGrinderImg, price: 33.2, desc: 'Wireless conical mill for travel and office desks.' },
      { name: 'Ceramic Filter Brew Server', image: pourOverImg, price: 25.8, desc: 'Even extraction cone with warm walnut grip.' },
      { name: '24-Step Precision Coffee Mill', image: espressoGrinderImg, price: 44.6, desc: 'Consistent particle grind from moka to French press.' },
      { name: 'Balanced Tea & Brew Kettle', image: pourOverImg, price: 19.9, desc: 'Ergonomic handle with drip-free pouring lip.' },
      { name: 'Whisper-Quiet Bean Grinder', image: espressoGrinderImg, price: 41.5, desc: 'Insulated chassis keeps early-morning kitchens calm.' },
      { name: 'Borosilicate Slow-Brew Carafe', image: pourOverImg, price: 22.4, desc: 'Dishwasher-safe 600ml glass serving pitcher.' },
      { name: 'Precision Dry Spice Grinder', image: espressoGrinderImg, price: 29.7, desc: 'One-touch safety lid with stainless milling chamber.' },
      { name: 'Insulated Field Pour-Over Kit', image: pourOverImg, price: 31.2, desc: 'Compact travel brewer for studio or outdoor trips.' },
      { name: 'Vertical Footprint Burr Mill', image: espressoGrinderImg, price: 49.0, desc: 'Slim modern silhouette reclaims counter space.' },
      { name: 'Fluted Glass Serving Carafe', image: pourOverImg, price: 18.5, desc: 'Crystal-clear ridges frame warm teas and coffee.' },
      { name: 'Dual-Speed Electric Burr Mill', image: espressoGrinderImg, price: 39.8, desc: 'Clean two-button dialing for everyday consistency.' },
    ],
  },
  {
    category: 'Digital Utilities',
    items: [
      { name: 'Digital Planner & Habit Suite', image: laptopProImg, price: 9.5, desc: 'Tablet-ready daily schedules and goal trackers.' },
      { name: 'Deep-Focus Soundscapes Pack', image: headphonesImg, price: 7.9, desc: 'Curated rain, lo-fi, and ambient focus loops.' },
      { name: 'Smart Budget Spreadsheet Kit', image: laptopProImg, price: 11.2, desc: 'Visual monthly cashflow and savings templates.' },
      { name: 'Smart Home Setup Blueprint', image: sensorKitImg, price: 6.5, desc: 'Step-by-step automation playbook for every room.' },
      { name: 'Minimal 4K Wallpaper Library', image: smartWatchImg, price: 5.0, desc: 'Calm teal and monochrome desktop & watch faces.' },
      { name: 'Creator Invoice Template Pack', image: laptopProImg, price: 12.0, desc: 'Editable quotes, receipts, and client logs.' },
      { name: 'Coffee Ratio Digital Cheat Sheet', image: pourOverImg, price: 4.9, desc: 'Quick extraction guide for pour-over & espresso.' },
      { name: 'Smart Travel Packing Toolkit', image: backpackImg, price: 5.8, desc: 'Reusable checklists for tech and carry-on trips.' },
      { name: 'Sprint Timer Preset Library', image: tableClockImg, price: 6.2, desc: 'Structured deep-work cadence profiles.' },
      { name: 'Desk Ergonomics Visual Guide', image: deskLampImg, price: 7.4, desc: 'Monitor height, light Kelvin, and posture charts.' },
      { name: 'Podcast Audio Starter Kit', image: speakerImg, price: 14.0, desc: 'Intro bumpers, EQ chains, and mastering presets.' },
      { name: 'Meal Prep Digital Cards', image: espressoGrinderImg, price: 6.8, desc: 'Fast weekly menu and grocery list templates.' },
      { name: 'Freelancer Project OS Sheet', image: laptopProImg, price: 10.5, desc: 'Track deadlines, milestones, and deliverables.' },
      { name: 'Wireless Audio EQ Guide', image: headphonesImg, price: 4.5, desc: 'Clean tuning curves for ANC headphones & buds.' },
      { name: 'Home Maintenance Log Suite', image: sensorKitImg, price: 8.2, desc: 'Never miss filters, warranties, or tune-ups.' },
      { name: 'Morning Routine Habit Kit', image: smartWatchImg, price: 5.4, desc: '30-day minimalist streak sheets and reminders.' },
      { name: 'Exam Study Flashcard Engine', image: tableClockImg, price: 7.0, desc: 'Reusable spaced-repetition decks for quick recall.' },
      { name: 'Social Media Banner Kit', image: speakerImg, price: 13.5, desc: 'Crisp editable promo layouts for modern brands.' },
    ],
  },
];

function roundStorePrice(val: number): number {
  const base = Math.max(2.9, val);
  const whole = Math.floor(base);
  const tails = [0.0, 0.49, 0.9, 0.95];
  const tail = tails[Math.floor((base * 10) % tails.length)];
  return Number((whole + tail).toFixed(2));
}

// 6 categories × 18 base tech items × 10 curated editions = 1,080 unique products
// Interleaved across editions & categories so page 1 showcases diverse products immediately.
export const BASIC_STORE_PRODUCTS: BasicStoreProduct[] = (() => {
  const list: BasicStoreProduct[] = [];
  let seq = 1;
  const editionCount = 10;
  const itemCount = 18;

  for (let edIdx = 0; edIdx < editionCount; edIdx += 1) {
    for (let itemIdx = 0; itemIdx < itemCount; itemIdx += 1) {
      for (const group of CATEGORY_TEMPLATES) {
        const base = group.items[itemIdx];
        const ed = EDITIONS_BY_CATEGORY[group.category][edIdx];
        if (!base || !ed) continue;

        const code = String(seq).padStart(4, '0');
        const subtleDelta = 1 + ((itemIdx + edIdx) % 3) * 0.03;
        const price = roundStorePrice(base.price * ed.priceFactor * subtleDelta);

        list.push({
          id: `bs-${code}`,
          sku: `ES-${code}`,
          name: `${base.name} — ${ed.label}`,
          category: group.category,
          price,
          image: base.image,
          description: `${base.desc} ${ed.spec}`,
        });
        seq += 1;
      }
    }
  }
  return list;
})();
