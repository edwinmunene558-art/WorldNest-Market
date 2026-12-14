export type CategoryName =
  | 'Home & Kitchen'
  | 'Phone & Tech'
  | 'Fashion & Accessories'
  | 'Beauty'
  | 'Pets'
  | 'Fitness'
  | 'Home Decor'
  | 'Baby'
  | 'Car'
  | 'Travel';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rate: number;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', rate: 1, label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.92, label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', rate: 0.79, label: 'GBP (£)' },
  CAD: { code: 'CAD', symbol: 'CA$', rate: 1.38, label: 'CAD (CA$)' },
};

export function convertFromUsd(usdAmount: number, currency: CurrencyCode): number {
  const rate = CURRENCIES[currency].rate;
  return Math.round(usdAmount * rate * 100) / 100;
}

export function formatCurrency(usdAmount: number, currency: CurrencyCode): string {
  const { symbol } = CURRENCIES[currency];
  const converted = convertFromUsd(usdAmount, currency);
  return `${symbol}${converted.toFixed(2)}`;
}

export function formatRawCurrency(amount: number, currency: CurrencyCode): string {
  const { symbol } = CURRENCIES[currency];
  return `${symbol}${amount.toFixed(2)}`;
}

export const FREE_SHIPPING_THRESHOLD_USD = 60;

export type ShippingMethod = 'standard' | 'express';

export function calculateShippingUsd(
  subtotalUsd: number,
  country: string,
  method: ShippingMethod
): number {
  if (subtotalUsd <= 0) return 0;
  const normalized = country.trim().toLowerCase();
  let baseStandard = 8.99;

  if (
    normalized.includes('united states') ||
    normalized === 'usa' ||
    normalized === 'us' ||
    normalized.includes('canada')
  ) {
    baseStandard = 5.99;
  } else if (
    normalized.includes('united kingdom') ||
    normalized === 'uk' ||
    normalized.includes('germany') ||
    normalized.includes('france') ||
    normalized.includes('spain') ||
    normalized.includes('italy') ||
    normalized.includes('netherlands')
  ) {
    baseStandard = 7.5;
  }

  if (method === 'standard') {
    return subtotalUsd >= FREE_SHIPPING_THRESHOLD_USD ? 0 : baseStandard;
  }

  return Math.round((baseStandard + 11.5) * 100) / 100;
}

export interface ProductSpecs {
  dimensions: string;
  material: string;
  weight: string;
  origin: string;
}

export interface ProductReviewSeed {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: CategoryName;
  price: number; // Base USD price
  tagline: string;
  description: string;
  highlight: string;
  spotlightImage: string;
  stockCount: number;
  rating: number;
  reviewCount: number;
  specs: ProductSpecs;
  recommendedIds: number[];
  seedReviews: ProductReviewSeed[];
}

export interface SpotlightCollection {
  id: string;
  title: string;
  category: CategoryName;
  caption: string;
  image: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const BRAND_IDENTITY = {
  name: 'WorldNest Market',
  tagline: 'Discover More. Live Better.',
  mission:
    'Make useful, quality everyday products accessible through a simple and trustworthy online shopping experience.',
  positioning:
    'Affordable premium lifestyle shopping for customers worldwide.',
};

export const CATEGORIES: CategoryName[] = [
  'Home & Kitchen',
  'Phone & Tech',
  'Fashion & Accessories',
  'Beauty',
  'Pets',
  'Fitness',
  'Home Decor',
  'Baby',
  'Car',
  'Travel',
];

export const SHIPPING_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Canada',
  'Germany',
  'France',
  'Australia',
  'Kenya',
  'Netherlands',
  'Japan',
  'Singapore',
  'Other International',
];

export const HERO_IMAGE =
  '/src/assets/images/hero_worldnest_essentials_1797277369104.jpg';

export const SPOTLIGHT_COLLECTIONS: SpotlightCollection[] = [
  {
    id: 'kitchen',
    title: 'Home & Kitchen',
    category: 'Home & Kitchen',
    caption: 'Daily prep & pantry storage',
    image: '/src/assets/images/spotlight_home_kitchen_1797277366300.jpg',
  },
  {
    id: 'tech',
    title: 'Phone & Tech',
    category: 'Phone & Tech',
    caption: 'Desk stands & braided power',
    image: '/src/assets/images/spotlight_tech_car_1797277368842.jpg',
  },
  {
    id: 'fashion',
    title: 'Fashion & Beauty',
    category: 'Fashion & Accessories',
    caption: 'Everyday carry & care',
    image: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
  },
  {
    id: 'decor',
    title: 'Home Decor',
    category: 'Home Decor',
    caption: 'Sculptural room lighting',
    image: '/src/assets/images/spotlight_decor_lighting_1797277369190.jpg',
  },
  {
    id: 'fitness',
    title: 'Fitness & Pets',
    category: 'Fitness',
    caption: 'Movement & companion care',
    image: '/src/assets/images/spotlight_fitness_pets_1797277366961.jpg',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 1,
    sku: 'WN-101',
    name: 'Vegetable Chopper',
    category: 'Home & Kitchen',
    price: 18.99,
    tagline: 'Kitchen favourite',
    description:
      'A practical food preparation tool engineered for uniform dicing, slicing, and fast weekday meal prep.',
    highlight: 'Interchangeable stainless steel dicing grids with non-slip catch container',
    spotlightImage: '/src/assets/images/spotlight_home_kitchen_1797277366300.jpg',
    stockCount: 28,
    rating: 4.8,
    reviewCount: 42,
    specs: {
      dimensions: '27 × 11 × 11 cm',
      material: 'BPA-free ABS & 420 stainless steel',
      weight: '540 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [2, 3, 18],
    seedReviews: [
      {
        id: 'r1-1',
        authorName: 'Claire M.',
        rating: 5,
        title: 'Cuts dinner prep time in half',
        comment:
          'Blades are sharp and the catch tray keeps my counter clean. Very easy to rinse right after chopping onions and peppers.',
        date: '2026-11-18',
        verifiedPurchase: true,
      },
      {
        id: 'r1-2',
        authorName: 'Daniel K.',
        rating: 5,
        title: 'Solid build for the price',
        comment:
          'Feels sturdy when pressing down on firmer vegetables like carrots and sweet potatoes.',
        date: '2026-10-29',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 2,
    sku: 'WN-102',
    name: 'Kitchen Storage Set',
    category: 'Home & Kitchen',
    price: 24.5,
    tagline: 'Organise',
    description:
      'Keep kitchen spaces tidy with modular airtight canisters crafted for dry grains, coffee, pasta, and pantry staples.',
    highlight: 'Stackable airtight canisters sized for dry pantry staples',
    spotlightImage: '/src/assets/images/spotlight_home_kitchen_1797277366300.jpg',
    stockCount: 19,
    rating: 4.9,
    reviewCount: 31,
    specs: {
      dimensions: 'Set of 4 (0.8L to 2.0L)',
      material: 'Borosilicate glass & natural beechwood lid',
      weight: '1.35 kg',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [1, 3, 17],
    seedReviews: [
      {
        id: 'r2-1',
        authorName: 'Hannah W.',
        rating: 5,
        title: 'Clean pantry aesthetic',
        comment:
          'The silicone seal inside the wood lids actually stays snug. Looks wonderful lined up on an open shelf.',
        date: '2026-11-24',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 3,
    sku: 'WN-103',
    name: 'Oil Dispenser',
    category: 'Home & Kitchen',
    price: 12.99,
    tagline: 'Daily essential',
    description:
      'A refined countertop pouring bottle featuring a precision gravity-flow spout that prevents drips and preserves olive oil freshness.',
    highlight: 'Drip-free spout bottle suited for olive oil and dressings',
    spotlightImage: '/src/assets/images/spotlight_home_kitchen_1797277366300.jpg',
    stockCount: 34,
    rating: 4.7,
    reviewCount: 27,
    specs: {
      dimensions: '500 ml · 22 × 7.5 cm',
      material: 'Matte glazed ceramic & stainless steel spout',
      weight: '380 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [2, 1, 17],
    seedReviews: [
      {
        id: 'r3-1',
        authorName: 'Tomas R.',
        rating: 5,
        title: 'Zero oily rings on the counter',
        comment:
          'Pours cleanly and blocks kitchen light from degrading good olive oil.',
        date: '2026-11-05',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 4,
    sku: 'WN-104',
    name: 'Adjustable Phone Stand',
    category: 'Phone & Tech',
    price: 11.99,
    tagline: 'Technology',
    description:
      'Ergonomic hands-free smartphone viewing stand with dual-axis hinge tension for video calls, recipes, and desk work.',
    highlight: 'Foldable angle-lock desk stand with silicone grip pads',
    spotlightImage: '/src/assets/images/spotlight_tech_car_1797277368842.jpg',
    stockCount: 41,
    rating: 4.8,
    reviewCount: 53,
    specs: {
      dimensions: '11 × 7.2 × 2.4 cm (folded)',
      material: 'Bead-blasted anodized aluminum',
      weight: '190 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [5, 6, 20],
    seedReviews: [
      {
        id: 'r4-1',
        authorName: 'Priya S.',
        rating: 5,
        title: 'Hinges stay firm',
        comment:
          'Holds my phone steadily even when tapping the screen during calls. Folds flat into a laptop sleeve.',
        date: '2026-12-01',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 5,
    sku: 'WN-105',
    name: 'Charging Cable Set',
    category: 'Phone & Tech',
    price: 9.99,
    tagline: 'Tech essential',
    description:
      'Tangle-resistant double-braided USB-C power leads engineered for fast charging at your desk, bedside, or in transit.',
    highlight: 'Braided multi-length cords built for everyday desk and travel',
    spotlightImage: '/src/assets/images/spotlight_tech_car_1797277368842.jpg',
    stockCount: 52,
    rating: 4.6,
    reviewCount: 38,
    specs: {
      dimensions: '1m + 2m dual pack',
      material: 'Woven nylon & reinforced aluminum housings',
      weight: '95 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [4, 6, 19],
    seedReviews: [
      {
        id: 'r5-1',
        authorName: 'Liam B.',
        rating: 5,
        title: 'Reliable daily cables',
        comment:
          'The 2-meter cord reaches comfortably behind the sofa, and the woven jacket feels durable.',
        date: '2026-11-14',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 6,
    sku: 'WN-106',
    name: 'Protective Phone Case',
    category: 'Phone & Tech',
    price: 14.99,
    tagline: 'Popular',
    description:
      'Slim matte protective phone accessory with microfibre lining and raised bezel geometry for screen and camera safety.',
    highlight: 'Slim shock-absorbing shell with raised camera edge',
    spotlightImage: '/src/assets/images/spotlight_tech_car_1797277368842.jpg',
    stockCount: 6,
    rating: 4.7,
    reviewCount: 24,
    specs: {
      dimensions: '1.8 mm profile thickness',
      material: 'Liquid silicone & polycarbonate frame',
      weight: '34 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [4, 5, 20],
    seedReviews: [
      {
        id: 'r6-1',
        authorName: 'Nadia L.',
        rating: 5,
        title: 'Grippy without catching lint',
        comment: 'Snug fit around buttons and feels great in hand.',
        date: '2026-11-09',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 7,
    sku: 'WN-107',
    name: 'Crossbody Bag',
    category: 'Fashion & Accessories',
    price: 29.99,
    tagline: 'Fashion',
    description:
      'Structured everyday carry bag with clean magnetic clasp closure, interior card sleeve, and adjustable shoulder strap.',
    highlight: 'Structured compact silhouette with adjustable shoulder strap',
    spotlightImage: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
    stockCount: 15,
    rating: 4.9,
    reviewCount: 36,
    specs: {
      dimensions: '22 × 16 × 7 cm',
      material: 'Pebbled vegan leather & brushed brass hardware',
      weight: '420 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [8, 9, 19],
    seedReviews: [
      {
        id: 'r7-1',
        authorName: 'Elena G.',
        rating: 5,
        title: 'Looks elevated with every outfit',
        comment:
          'Fits phone, passport, sunglasses, and wallet cleanly without bulging.',
        date: '2026-12-03',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 8,
    sku: 'WN-108',
    name: 'Classic Sunglasses',
    category: 'Fashion & Accessories',
    price: 19.99,
    tagline: 'Style',
    description:
      'Timeless keyhole-bridge frames fitted with glare-reducing UV400 lenses for daily commutes and sunny travel.',
    highlight: 'Lightweight daily frame with tinted UV-shielding lenses',
    spotlightImage: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
    stockCount: 22,
    rating: 4.7,
    reviewCount: 19,
    specs: {
      dimensions: '142 mm frame width · 49 mm lens',
      material: 'Hand-polished acetate & spring hinges',
      weight: '28 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [7, 9, 19],
    seedReviews: [
      {
        id: 'r8-1',
        authorName: 'Marcus V.',
        rating: 5,
        title: 'Lightweight and balanced',
        comment: 'Does not pinch behind the ears and comes with a clean soft pouch.',
        date: '2026-11-11',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 9,
    sku: 'WN-109',
    name: 'Fashion Watch',
    category: 'Fashion & Accessories',
    price: 34.99,
    tagline: 'Premium style',
    description:
      'Minimalist 38mm timepiece with crisp indices, scratch-resistant mineral glass, and a quick-release supple strap.',
    highlight: 'Minimalist dial paired with a supple everyday strap',
    spotlightImage: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
    stockCount: 8,
    rating: 4.9,
    reviewCount: 29,
    specs: {
      dimensions: '38 mm case · 7.5 mm thin',
      material: '316L stainless steel & stitched strap',
      weight: '46 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [7, 8, 10],
    seedReviews: [
      {
        id: 'r9-1',
        authorName: 'Owen T.',
        rating: 5,
        title: 'Understated everyday watch',
        comment:
          'Clean face is effortless to read at a glance and sits flat under shirt cuffs.',
        date: '2026-11-27',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 10,
    sku: 'WN-110',
    name: 'Facial Roller',
    category: 'Beauty',
    price: 13.99,
    tagline: 'Self care',
    description:
      'Cooling dual-ended natural stone facial roller crafted to pair with serums and soothing morning skincare rituals.',
    highlight: 'Dual-head smooth stone roller for cooling skincare routines',
    spotlightImage: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
    stockCount: 30,
    rating: 4.8,
    reviewCount: 33,
    specs: {
      dimensions: '14.5 × 5.5 cm',
      material: 'Natural polished quartz & silent alloy brackets',
      weight: '75 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [11, 7, 17],
    seedReviews: [
      {
        id: 'r10-1',
        authorName: 'Sofia A.',
        rating: 5,
        title: 'Silent and soothing',
        comment: 'No squeaking while rolling, and stays naturally cool out of the fridge.',
        date: '2026-11-22',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 11,
    sku: 'WN-111',
    name: 'Makeup Organiser',
    category: 'Beauty',
    price: 21.99,
    tagline: 'Beauty',
    description:
      'Tiered countertop cosmetic tray with dedicated compartments for skincare bottles, brushes, compacts, and daily essentials.',
    highlight: 'Divided vanity compartments for brushes, serums, and compacts',
    spotlightImage: '/src/assets/images/spotlight_fashion_beauty_1797277367028.jpg',
    stockCount: 17,
    rating: 4.8,
    reviewCount: 22,
    specs: {
      dimensions: '26 × 17 × 11 cm',
      material: 'Frosted recycled polymer & removable dividers',
      weight: '480 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [10, 17, 2],
    seedReviews: [
      {
        id: 'r11-1',
        authorName: 'Maya C.',
        rating: 5,
        title: 'Keeps my dresser uncluttered',
        comment: 'Deep enough for tall serum bottles without tipping over.',
        date: '2026-10-30',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 12,
    sku: 'WN-112',
    name: 'Pet Grooming Brush',
    category: 'Pets',
    price: 15.99,
    tagline: 'Pet care',
    description:
      'Ergonomic beechwood grooming brush with gentle rounded pins to lift loose fur and distribute natural coat oils.',
    highlight: 'Gentle rounded bristles designed for comfortable coat care',
    spotlightImage: '/src/assets/images/spotlight_fitness_pets_1797277366961.jpg',
    stockCount: 25,
    rating: 4.9,
    reviewCount: 41,
    specs: {
      dimensions: '21 × 6.5 cm',
      material: 'Natural beechwood & soft-tip pins',
      weight: '115 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [13, 15, 19],
    seedReviews: [
      {
        id: 'r12-1',
        authorName: 'Rachel P.',
        rating: 5,
        title: 'Our golden retriever loves it',
        comment: 'Soft enough around ears and legs while still pulling out loose coat.',
        date: '2026-11-30',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 13,
    sku: 'WN-113',
    name: 'Interactive Pet Toy',
    category: 'Pets',
    price: 12.5,
    tagline: 'Pet fun',
    description:
      'Durable textured enrichment ball that conceals small treats for mentally stimulating solo and interactive play.',
    highlight: 'Durable textured chew and treat-puzzle design for daily play',
    spotlightImage: '/src/assets/images/spotlight_fitness_pets_1797277366961.jpg',
    stockCount: 31,
    rating: 4.7,
    reviewCount: 28,
    specs: {
      dimensions: '8.5 cm diameter',
      material: 'Food-safe natural rubber',
      weight: '165 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [12, 14, 15],
    seedReviews: [
      {
        id: 'r13-1',
        authorName: 'Ben H.',
        rating: 5,
        title: 'Keeps our terrier busy for 30 minutes',
        comment: 'Tough rubber and easy to wash out in warm water.',
        date: '2026-11-12',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 14,
    sku: 'WN-114',
    name: 'Resistance Bands',
    category: 'Fitness',
    price: 17.99,
    tagline: 'Fitness',
    description:
      'Three progressive woven-fabric tension loops engineered to stay flat without rolling or pinching during strength training.',
    highlight: 'Three progressive tension loops for strength and mobility work',
    spotlightImage: '/src/assets/images/spotlight_fitness_pets_1797277366961.jpg',
    stockCount: 29,
    rating: 4.8,
    reviewCount: 37,
    specs: {
      dimensions: 'Light · Medium · Heavy (38 cm loop)',
      material: 'Cotton-blend elastic weave with inner grip weave',
      weight: '340 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [15, 19, 12],
    seedReviews: [
      {
        id: 'r14-1',
        authorName: 'Jordan F.',
        rating: 5,
        title: 'Never snaps or rolls up',
        comment: 'Much nicer than thin latex bands. Packs effortlessly into carry-on bags.',
        date: '2026-12-02',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 15,
    sku: 'WN-115',
    name: 'Yoga Mat',
    category: 'Fitness',
    price: 26.99,
    tagline: 'Workout',
    description:
      'High-density 6mm cushioned exercise mat with textured dual-sided grip and a woven cotton carry strap.',
    highlight: 'Cushioned non-slip surface with carry strap included',
    spotlightImage: '/src/assets/images/spotlight_fitness_pets_1797277366961.jpg',
    stockCount: 14,
    rating: 4.9,
    reviewCount: 44,
    specs: {
      dimensions: '183 × 61 × 0.6 cm',
      material: 'Closed-cell eco TPE & cotton sling',
      weight: '920 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [14, 16, 17],
    seedReviews: [
      {
        id: 'r15-1',
        authorName: 'Amara N.',
        rating: 5,
        title: 'Supportive on hardwood floors',
        comment: 'Great traction right out of the box and zero chemical smell.',
        date: '2026-11-20',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 16,
    sku: 'WN-116',
    name: 'RGB LED Room Light',
    category: 'Home Decor',
    price: 22.99,
    tagline: 'Lighting',
    description:
      'Minimalist vertical ambient light bar offering warm architectural tones and soft colour gradients for desks or corners.',
    highlight: 'Warm-to-ambient colour gradient bar for shelves and desks',
    spotlightImage: '/src/assets/images/spotlight_decor_lighting_1797277369190.jpg',
    stockCount: 20,
    rating: 4.7,
    reviewCount: 26,
    specs: {
      dimensions: '38 cm tall · weighted base',
      material: 'Matte polycarbonate diffuser & aluminum column',
      weight: '410 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [17, 4, 15],
    seedReviews: [
      {
        id: 'r16-1',
        authorName: 'Lucas D.',
        rating: 5,
        title: 'Clean warm evening glow',
        comment: 'Looks subtle even when switched off during the day.',
        date: '2026-11-08',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 17,
    sku: 'WN-117',
    name: 'Decorative Table Lamp',
    category: 'Home Decor',
    price: 31.99,
    tagline: 'Home style',
    description:
      'Sculptural frosted-glass table lamp with dimmable warm LED glow designed for bedside consoles and reading nooks.',
    highlight: 'Soft diffused globe shade for bedside tables and consoles',
    spotlightImage: '/src/assets/images/spotlight_decor_lighting_1797277369190.jpg',
    stockCount: 5,
    rating: 4.9,
    reviewCount: 35,
    specs: {
      dimensions: '26 × 19 cm',
      material: 'Acid-etched frosted glass & brushed steel base',
      weight: '1.1 kg',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [16, 2, 11],
    seedReviews: [
      {
        id: 'r17-1',
        authorName: 'Evelyn K.',
        rating: 5,
        title: 'Instant calm in the bedroom',
        comment:
          'Diffuses light evenly without harsh bulb glare. Feels like a boutique hotel piece.',
        date: '2026-12-05',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 18,
    sku: 'WN-118',
    name: 'Baby Feeding Set',
    category: 'Baby',
    price: 19.99,
    tagline: 'Baby care',
    description:
      'Complete mealtime starter kit featuring a strong suction base bowl, soft catch bib, and gentle-gum silicone spoon.',
    highlight: 'Soft food-grade silicone suction bowl, bib, and rounded spoon',
    spotlightImage: '/src/assets/images/spotlight_home_kitchen_1797277366300.jpg',
    stockCount: 21,
    rating: 4.9,
    reviewCount: 30,
    specs: {
      dimensions: '3-piece mealtime set',
      material: '100% LFGB food-grade silicone (dishwasher safe)',
      weight: '310 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [1, 2, 19],
    seedReviews: [
      {
        id: 'r18-1',
        authorName: 'Grace O.',
        rating: 5,
        title: 'Suction actually holds onto the highchair',
        comment: 'Easy to sanitize and zero staining from tomato or carrot purees.',
        date: '2026-11-26',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 19,
    sku: 'WN-119',
    name: 'Travel Packing Cubes',
    category: 'Travel',
    price: 18.5,
    tagline: 'Travel',
    description:
      'Set of breathable ripstop compression pouches built to neatly separate garments, footwear, and accessories inside luggage.',
    highlight: 'Breathable mesh compression pouches for carry-on suitcases',
    spotlightImage: '/src/assets/images/hero_worldnest_essentials_1797277369104.jpg',
    stockCount: 26,
    rating: 4.8,
    reviewCount: 47,
    specs: {
      dimensions: '4-piece modular set (S / M / L / Laundry)',
      material: 'Water-repellent ripstop nylon & YKK zippers',
      weight: '280 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [7, 5, 14],
    seedReviews: [
      {
        id: 'r19-1',
        authorName: 'Victor M.',
        rating: 5,
        title: 'Fits a whole week in one carry-on',
        comment: 'Smooth zippers and the compression seam genuinely saves suitcase space.',
        date: '2026-12-04',
        verifiedPurchase: true,
      },
    ],
  },
  {
    id: 20,
    sku: 'WN-120',
    name: 'Car Phone Holder',
    category: 'Car',
    price: 16.99,
    tagline: 'Car accessory',
    description:
      'One-hand gravity-lock vehicle mount with reinforced vent hook and 360-degree swivel ball joint for safe navigation.',
    highlight: 'One-hand release vent and dashboard clamp for navigation',
    spotlightImage: '/src/assets/images/spotlight_tech_car_1797277368842.jpg',
    stockCount: 23,
    rating: 4.7,
    reviewCount: 25,
    specs: {
      dimensions: 'Fits phones 58–92 mm wide',
      material: 'Reinforced polycarbonate & silicone jaws',
      weight: '125 g',
      origin: 'Curated International Dispatch',
    },
    recommendedIds: [4, 5, 6],
    seedReviews: [
      {
        id: 'r20-1',
        authorName: 'Kevin S.',
        rating: 5,
        title: 'Does not rattle on bumpy roads',
        comment: 'Locks firmly onto the air vent blade and holds even with a thick case.',
        date: '2026-11-16',
        verifiedPurchase: true,
      },
    ],
  },
];

export const FAQS: FaqItem[] = [
  {
    question: 'Do you ship worldwide?',
    answer:
      'Yes. WorldNest Market serves international customers with calculated Standard International and Express Air Courier shipping options at checkout.',
  },
  {
    question: 'How does currency conversion work?',
    answer:
      'Use the currency selector in the catalogue toolbar or checkout to view live converted totals across USD, EUR, GBP, and CAD.',
  },
  {
    question: 'Can I save products and track orders?',
    answer:
      'Yes. Use the heart button on any item to build your Wishlist, and sign in with Google in Account to sync saved items, shipping addresses, and live order tracking.',
  },
  {
    question: 'Do you support guest checkout?',
    answer:
      'Yes. You can check out smoothly as a Guest or sign in with your WorldNest customer account to automatically record your order history.',
  },
  {
    question: 'How is shipping cost calculated?',
    answer:
      'Standard International shipping is free on orders over $60 USD equivalent. Below that threshold, shipping adjusts transparently by destination and delivery speed.',
  },
  {
    question: 'Can I return products?',
    answer:
      'We provide clear 30-day return guidance on unused items in original packaging. Open the Returns Policy in the footer for full details.',
  },
];

export const CONTACT_EMAIL = 'yrncrafis@gmail.com';
export const WHATSAPP_DISPLAY = '+254 108 561563';
export const WHATSAPP_NUMBER_CLEAN = '254108561563';
export const INSTAGRAM_URL =
  'https://www.instagram.com/yrn_crafis8?lqvp=b3ljN21nc3ZmZWNk';
export const INSTAGRAM_HANDLE = '@yrn_crafis8';

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER_CLEAN}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

