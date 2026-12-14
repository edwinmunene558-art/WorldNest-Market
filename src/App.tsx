import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Globe,
  Heart,
  Lock,
  Mail,
  MessageCircle,
  Search,
  ShoppingBag,
  Star,
  User as UserIcon,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AccountModal, AccountTab } from './components/AccountModal';
import {
  CartDrawer,
  CartItem,
  CustomerOrderRecord,
  CustomerProfileData,
  OrderStatus,
} from './components/CartDrawer';
import { InfoModal, PolicyType } from './components/InfoModal';
import { OwnerDashboardModal, ServerActivityEvent } from './components/OwnerDashboardModal';
import { ProductIllustration } from './components/ProductIllustration';
import { ProductModal } from './components/ProductModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import {
  BRAND_IDENTITY,
  CATEGORIES,
  CURRENCIES,
  CategoryName,
  CONTACT_EMAIL,
  CurrencyCode,
  FAQS,
  HERO_IMAGE,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  PRODUCTS,
  Product,
  SPOTLIGHT_COLLECTIONS,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
  formatCurrency,
  formatRawCurrency,
} from './data/catalog';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
} from './firebase';

type SortOption = 'featured' | 'low' | 'high' | 'az';

const CART_STORAGE_KEY = 'worldnest_cart';
const WISHLIST_STORAGE_KEY = 'worldnest_wishlist';
const CURRENCY_STORAGE_KEY = 'worldnest_currency';
const GUEST_ORDERS_STORAGE_KEY = 'worldnest_guest_orders';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialCurrency(): CurrencyCode {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved === 'USD' || saved === 'EUR' || saved === 'GBP' || saved === 'CAD') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'USD';
}

export default function App() {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'All' | CategoryName>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [currency, setCurrency] = useState<CurrencyCode>(loadInitialCurrency);

  const [cart, setCart] = useState<CartItem[]>(() => {
    const loaded = loadJsonStorage<CartItem[]>(CART_STORAGE_KEY, []);
    return Array.isArray(loaded)
      ? loaded.filter(
          (item) =>
            typeof item?.id === 'number' && typeof item?.qty === 'number' && item.qty > 0
        )
      : [];
  });

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    const loaded = loadJsonStorage<number[]>(WISHLIST_STORAGE_KEY, []);
    return Array.isArray(loaded)
      ? loaded.filter((id) => typeof id === 'number')
      : [];
  });

  const [guestOrders, setGuestOrders] = useState<CustomerOrderRecord[]>(() => {
    const loaded = loadJsonStorage<CustomerOrderRecord[]>(GUEST_ORDERS_STORAGE_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
  });

  const [cloudOrders, setCloudOrders] = useState<CustomerOrderRecord[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isOwnerOpen, setIsOwnerOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyType>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [addedFeedbackId, setAddedFeedbackId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const trackActivity = useCallback(
    (
      type: ServerActivityEvent['type'],
      summary: string,
      detail = '',
      extra?: { currency?: string; amountLabel?: string }
    ) => {
      fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          summary,
          detail,
          currency: extra?.currency,
          amountLabel: extra?.amountLabel,
        }),
      }).catch(() => {
        // Never block storefront UX on background telemetry
      });
    },
    []
  );

  useEffect(() => {
    trackActivity('page_view', 'Visitor opened WorldNest Market', 'Storefront session started');
    if (window.location.hash === '#owner') {
      setIsOwnerOpen(true);
    }
    const onHashChange = () => {
      if (window.location.hash === '#owner') {
        setIsOwnerOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [trackActivity]);

  // Sync guest cart, wishlist, currency, and guest orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // Ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify(guestOrders));
    } catch {
      // Ignore storage errors
    }
  }, [guestOrders]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Firebase Auth Readiness & Cloud Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(null);
        setCloudOrders([]);
        return;
      }

      const uid = user.uid;
      const userPath = `users/${uid}`;

      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          const loadedProfile: CustomerProfileData = {
            uid,
            displayName: String(data.displayName || user.displayName || 'Customer'),
            email: String(data.email || user.email || ''),
            phone: String(data.phone || ''),
            preferredCurrency:
              data.preferredCurrency === 'EUR' ||
              data.preferredCurrency === 'GBP' ||
              data.preferredCurrency === 'CAD'
                ? data.preferredCurrency
                : 'USD',
            shippingStreet: String(data.shippingStreet || ''),
            shippingCity: String(data.shippingCity || ''),
            shippingPostalCode: String(data.shippingPostalCode || ''),
            shippingCountry: String(data.shippingCountry || 'United States'),
          };
          setProfile(loadedProfile);
          setCurrency(loadedProfile.preferredCurrency);
        } else {
          const defaultProfile: CustomerProfileData = {
            uid,
            displayName: (user.displayName || 'WorldNest Shopper').slice(0, 100),
            email: (user.email || 'customer@worldnestmarket.com').slice(0, 150),
            phone: '',
            preferredCurrency: currency,
            shippingStreet: '',
            shippingCity: '',
            shippingPostalCode: '',
            shippingCountry: 'United States',
          };
          await setDoc(userRef, {
            ...defaultProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(defaultProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }

      // Sync Wishlist Subcollection
      const wishlistPath = `users/${uid}/wishlist`;
      try {
        const wQuery = query(collection(db, 'users', uid, 'wishlist'), limit(50));
        const wSnap = await getDocs(wQuery);
        const cloudIds = wSnap.docs
          .map((d) => Number(d.data().productId))
          .filter((id) => !Number.isNaN(id));

        const localIds = loadJsonStorage<number[]>(WISHLIST_STORAGE_KEY, []);
        const merged = Array.from(new Set([...cloudIds, ...localIds]));

        // Push any locally saved items not yet in Firestore
        for (const id of localIds) {
          if (!cloudIds.includes(id) && id >= 1 && id <= 100) {
            await setDoc(doc(db, 'users', uid, 'wishlist', String(id)), {
              userId: uid,
              productId: id,
              addedAt: serverTimestamp(),
            });
          }
        }
        setWishlistIds(merged);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, wishlistPath);
      }

      // Load Customer Orders
      const ordersPath = 'orders';
      try {
        const oQuery = query(
          collection(db, 'orders'),
          where('userId', '==', uid),
          limit(25)
        );
        const oSnap = await getDocs(oQuery);
        const rows: (CustomerOrderRecord & { sortMs: number })[] = oSnap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
          return {
            id: d.id,
            orderNumber: String(data.orderNumber || ''),
            userId: String(data.userId || uid),
            customerName: String(data.customerName || ''),
            customerEmail: String(data.customerEmail || ''),
            shippingStreet: String(data.shippingStreet || ''),
            shippingCity: String(data.shippingCity || ''),
            shippingPostalCode: String(data.shippingPostalCode || ''),
            shippingCountry: String(data.shippingCountry || ''),
            shippingPhone: String(data.shippingPhone || ''),
            shippingMethod: data.shippingMethod === 'express' ? 'express' : 'standard',
            currency:
              data.currency === 'EUR' ||
              data.currency === 'GBP' ||
              data.currency === 'CAD'
                ? data.currency
                : 'USD',
            subtotal: Number(data.subtotal || 0),
            shippingCost: Number(data.shippingCost || 0),
            total: Number(data.total || 0),
            paymentMethod:
              data.paymentMethod === 'wallet' || data.paymentMethod === 'cod'
                ? data.paymentMethod
                : 'card',
            paymentLast4: String(data.paymentLast4 || ''),
            status: (data.status as OrderStatus) || 'confirmed',
            trackingCode: String(data.trackingCode || ''),
            items: Array.isArray(data.items) ? data.items : [],
            createdAtLabel: created.toISOString().slice(0, 10),
            sortMs: created.getTime(),
            isGuest: false,
          };
        });
        rows.sort((a, b) => b.sortMs - a.sortMs);
        setCloudOrders(rows);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, ordersPath);
      }
    });

    return unsubscribe;
  }, []);

  const isSignedIn = Boolean(authReady && firebaseUser);

  const combinedOrders = useMemo(
    () => [...cloudOrders, ...guestOrders],
    [cloudOrders, guestOrders]
  );

  const totalBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      const matchesSearch =
        q === '' ||
        `${p.name} ${p.category} ${p.description} ${p.tagline}`
          .toLowerCase()
          .includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'low') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'high') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [activeCategory, searchQuery, sortBy]);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      setToastMessage('Signed in to your WorldNest Account.');
    } catch {
      setToastMessage('Sign-in popup was cancelled.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setToastMessage('Signed out of your account.');
  }, []);

  const handleToggleWishlist = async (productId: number) => {
    const isAlreadySaved = wishlistIds.includes(productId);
    const nextIds = isAlreadySaved
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId];

    setWishlistIds(nextIds);
    setToastMessage(
      isAlreadySaved ? 'Removed from your wishlist.' : 'Saved to your wishlist.'
    );

    const targetProduct = PRODUCTS.find((p) => p.id === productId);
    trackActivity(
      'wishlist_toggle',
      isAlreadySaved
        ? `Removed ${targetProduct?.name || 'item'} from wishlist`
        : `Saved ${targetProduct?.name || 'item'} to wishlist`,
      `Category: ${targetProduct?.category || 'General'}`
    );

    const uid = auth.currentUser?.uid;
    if (uid && isSignedIn) {
      const itemPath = `users/${uid}/wishlist/${productId}`;
      try {
        if (isAlreadySaved) {
          await deleteDoc(doc(db, 'users', uid, 'wishlist', String(productId)));
        } else {
          await setDoc(doc(db, 'users', uid, 'wishlist', String(productId)), {
            userId: uid,
            productId,
            addedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          isAlreadySaved ? OperationType.DELETE : OperationType.CREATE,
          itemPath
        );
      }
    }
  };

  const handleAddToCart = (productId: number, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === productId);
      if (existing) {
        return prev.map((item) =>
          item.id === productId ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [...prev, { id: productId, qty }];
    });

    const prod = PRODUCTS.find((p) => p.id === productId);
    if (prod) {
      trackActivity(
        'cart_add',
        `Added ${qty}× ${prod.name} to bag`,
        `Category: ${prod.category}`,
        {
          currency,
          amountLabel: formatCurrency(prod.price * qty, currency),
        }
      );
    }

    setAddedFeedbackId(productId);
    setTimeout(() => {
      setAddedFeedbackId((curr) => (curr === productId ? null : curr));
    }, 900);

    setToastMessage('Product added to your bag.');
  };

  const handleChangeQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCurrencyChange = async (nextCurrency: CurrencyCode) => {
    setCurrency(nextCurrency);
    setToastMessage(`Prices converted to ${CURRENCIES[nextCurrency].code}.`);
    trackActivity(
      'currency_change',
      `Switched storefront currency to ${nextCurrency}`,
      'All prices recalculated',
      { currency: nextCurrency }
    );

    const uid = auth.currentUser?.uid;
    if (uid && profile && isSignedIn) {
      const userPath = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          preferredCurrency: nextCurrency,
          updatedAt: serverTimestamp(),
        });
        setProfile({ ...profile, preferredCurrency: nextCurrency });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
  };

  const handleOrderPlaced = (newOrder: CustomerOrderRecord) => {
    if (newOrder.isGuest) {
      setGuestOrders((prev) => [newOrder, ...prev]);
    } else {
      setCloudOrders((prev) => [newOrder, ...prev]);
    }
    trackActivity(
      'checkout_complete',
      `Order ${newOrder.orderNumber} placed (${newOrder.items.length} items)`,
      `${newOrder.shippingCountry} · ${newOrder.paymentMethod.toUpperCase()}`,
      {
        currency: newOrder.currency,
        amountLabel: formatRawCurrency(newOrder.total, newOrder.currency),
      }
    );
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    setCloudOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
    setGuestOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
  };

  const handleSelectCategoryAndScroll = (category: 'All' | CategoryName) => {
    setActiveCategory(category);
    trackActivity('category_filter', `Filtered category: ${category}`, 'Catalogue navigation');
    const shopEl = document.getElementById('shop');
    if (shopEl) {
      shopEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    trackActivity(
      'product_view',
      `Viewed ${product.name}`,
      `${product.category} · SKU ${product.sku}`,
      {
        currency,
        amountLabel: formatCurrency(product.price, currency),
      }
    );
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubscribed(true);
    setToastMessage('Subscribed to WorldNest Market updates.');
    setNewsletterEmail('');
  };

  const firstName =
    profile?.displayName?.split(' ')[0] ||
    firebaseUser?.displayName?.split(' ')[0] ||
    null;

  return (
    <div className="min-h-screen bg-[#F7F8FB] text-[#101827]">
      {/* Slim Dismissible Announcement Bar */}
      {bannerVisible && (
        <div className="bg-[#101827] px-4 py-2 text-white">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 text-xs">
            <span className="w-6 shrink-0" aria-hidden="true" />
            <p className="truncate text-center font-medium tracking-wide text-white/90">
              {BRAND_IDENTITY.tagline} · Free Standard international shipping over{' '}
              {formatCurrency(60, currency)}
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Three-Zone Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#"
            className="shrink-0 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-[#101827] sm:text-xl"
          >
            WorldNest <span className="text-[#5B4CE8]">Market</span>
          </a>

          {/* Zone 2: 4 Concise Single-line Navigation Items */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 text-sm font-medium text-[#5C677D] sm:gap-6"
          >
            <a
              href="#shop"
              className="hidden shrink-0 whitespace-nowrap transition-colors hover:text-[#101827] hover:underline hover:underline-offset-4 md:inline-block"
            >
              Shop
            </a>
            <a
              href="#categories"
              className="hidden shrink-0 whitespace-nowrap transition-colors hover:text-[#101827] hover:underline hover:underline-offset-4 md:inline-block"
            >
              Categories
            </a>
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[#101827]"
              aria-label={`Open wishlist (${wishlistIds.length} saved)`}
            >
              <Heart
                className={`h-4 w-4 ${
                  wishlistIds.length > 0
                    ? 'fill-[#5B4CE8] text-[#5B4CE8]'
                    : 'text-[#5C677D]'
                }`}
              />
              <span className="hidden sm:inline">Wishlist</span>
              <span className="text-xs font-bold text-[#101827] tabular-nums">
                ({wishlistIds.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountTab(isSignedIn ? 'profile' : 'orders');
                setIsAccountOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[#101827]"
              aria-label="Open customer account and order tracking"
            >
              <UserIcon className="h-4 w-4 text-[#5C677D]" />
              <span className="hidden sm:inline">
                {firstName ? firstName : 'Account'}
              </span>
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E8F0] bg-white px-3.5 text-sm font-semibold text-[#101827] transition-colors hover:border-[#101827] hover:bg-[#F7F8FB] sm:px-4"
            >
              <ShoppingBag className="h-4 w-4 text-[#5B4CE8]" />
              <span className="hidden sm:inline">Shopping Bag</span>
              <span className="inline-flex min-w-[22px] items-center justify-center rounded-md bg-[#5B4CE8] px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
                {totalBagCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Split Section */}
        <section className="border-b border-[#E5E8F0] bg-white">
          <div className="mx-auto max-w-[1200px] px-5 py-12 lg:py-16">
            <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B4CE8]">
                  Affordable premium lifestyle shopping
                </p>

                <h1 className="mt-4 max-w-xl text-balance text-[clamp(2.45rem,4.4vw,3.85rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#101827]">
                  Discover More.{' '}
                  <span className="text-[#5B4CE8]">Live Better.</span>
                </h1>

                <p className="mt-5 max-w-lg text-base leading-relaxed text-[#5C677D] sm:text-[17px]">
                  {BRAND_IDENTITY.mission}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="#shop"
                    className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#5B4CE8] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#4A3BD6]"
                  >
                    Explore products
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountTab('orders');
                      setIsAccountOpen(true);
                    }}
                    className="inline-flex h-12 shrink-0 items-center whitespace-nowrap rounded-lg border border-[#E5E8F0] bg-white px-6 text-sm font-semibold text-[#101827] transition-colors hover:border-[#101827]"
                  >
                    Track orders
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] overflow-hidden rounded-2xl bg-[#F1F3F7]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE}
                      alt="Curated everyday essentials including ceramic oil dispenser, crossbody bag, phone stand, wristwatch, and travel pouch"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="aspect-[4/3] h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
                      <ProductIllustration productId={7} className="h-28 w-28" />
                      <p className="mt-3 text-sm font-semibold text-[#101827]">
                        {BRAND_IDENTITY.tagline}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-width 4-column Trust & Value Strip */}
            <div className="mt-12 grid grid-cols-2 divide-y divide-[#E5E8F0] border-t border-[#E5E8F0] pt-8 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="py-3 sm:pr-6">
                <p className="text-sm font-bold text-[#101827]">Multi-Currency</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                  Live pricing in USD, EUR, GBP, and CAD across every item.
                </p>
              </div>
              <div className="py-3 sm:px-6">
                <p className="text-sm font-bold text-[#101827]">Smart Checkout</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                  Guest or account checkout with dynamic shipping calculation.
                </p>
              </div>
              <div className="py-3 sm:px-6">
                <p className="text-sm font-bold text-[#101827]">Verified Reviews</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                  Detailed specifications, stock counts, and shopper ratings.
                </p>
              </div>
              <div className="py-3 sm:pl-6">
                <p className="text-sm font-bold text-[#101827]">Order Tracking</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                  Save favourites to your wishlist and track global delivery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Spotlight Collections + Shop by Category */}
        <section id="categories" className="mx-auto max-w-[1200px] px-5 pb-6 pt-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#101827] sm:text-3xl">
                Shop by category
              </h2>
              <p className="mt-1.5 text-sm text-[#5C677D]">
                {BRAND_IDENTITY.positioning}
              </p>
            </div>
            <p className="text-xs font-medium text-[#5C677D] tabular-nums">
              10 categories · 20 everyday items
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {SPOTLIGHT_COLLECTIONS.map((spotlight) => {
              const isSelected = activeCategory === spotlight.category;
              return (
                <button
                  key={spotlight.id}
                  type="button"
                  onClick={() => handleSelectCategoryAndScroll(spotlight.category)}
                  className={`group overflow-hidden rounded-xl border bg-white text-left transition-all duration-150 hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-[#5B4CE8] shadow-sm'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F3F7]">
                    <img
                      src={spotlight.image}
                      alt={spotlight.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="truncate text-sm font-bold text-[#101827]">
                      {spotlight.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#5C677D]">
                      {spotlight.caption}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Product Collection Catalog */}
        <section id="shop" className="mx-auto max-w-[1200px] px-5 py-10">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E8F0] pb-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#101827] sm:text-3xl">
                Our product collection
              </h2>
              <p className="mt-1.5 text-sm text-[#5C677D]">
                Click any product for specifications, stock status, and verified reviews.
              </p>
            </div>
            <p className="text-xs font-medium text-[#5C677D] tabular-nums">
              Showing {filteredProducts.length} of {PRODUCTS.length} products ·{' '}
              {currency}
            </p>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div
            role="tablist"
            aria-label="Filter products by category"
            className="mt-5 flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'All'}
              onClick={() => {
                setActiveCategory('All');
                trackActivity('category_filter', 'Filtered category: All Products');
              }}
              className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                activeCategory === 'All'
                  ? 'bg-[#101827] text-white'
                  : 'border border-[#E5E8F0] bg-white text-[#5C677D] hover:border-[#101827]/40 hover:text-[#101827]'
              }`}
            >
              All Products
            </button>
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(category);
                    trackActivity('category_filter', `Filtered category: ${category}`);
                  }}
                  className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#101827] text-white'
                      : 'border border-[#E5E8F0] bg-white text-[#5C677D] hover:border-[#101827]/40 hover:text-[#101827]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Search, Sort & Currency Converter Toolbar */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C677D]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-11 w-full rounded-lg border border-[#E5E8F0] bg-white pl-10 pr-4 text-sm text-[#101827] placeholder:text-[#5C677D] focus:border-[#5B4CE8] focus:outline-none"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-11 rounded-lg border border-[#E5E8F0] bg-white px-4 text-sm font-medium text-[#101827] focus:border-[#5B4CE8] focus:outline-none sm:w-44"
            >
              <option value="featured">Featured</option>
              <option value="low">Lowest price</option>
              <option value="high">Highest price</option>
              <option value="az">A to Z</option>
            </select>

            <div className="relative flex items-center sm:w-40">
              <Globe className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5B4CE8]" />
              <select
                value={currency}
                onChange={(e) =>
                  handleCurrencyChange(e.target.value as CurrencyCode)
                }
                aria-label="Select currency"
                className="h-11 w-full rounded-lg border border-[#E5E8F0] bg-white pl-9 pr-3 text-sm font-semibold text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Uniform 4-Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[#E5E8F0] bg-white px-6 py-14 text-center">
              <p className="text-base font-semibold text-[#101827]">
                No products match your current filter.
              </p>
              <p className="mt-1 text-sm text-[#5C677D]">
                Try clearing your search term or switching back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                  setSortBy('featured');
                }}
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#101827] px-5 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const isAdded = addedFeedbackId === product.id;
                const isSaved = wishlistIds.includes(product.id);
                return (
                  <article
                    key={product.id}
                    className="group relative flex flex-col overflow-hidden rounded-xl border border-[#E5E8F0] bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* Visual Stage + Wishlist Heart Button */}
                    <div className="relative aspect-[4/3] w-full bg-[#F1F3F7]">
                      <button
                        type="button"
                        onClick={() => handleOpenProduct(product)}
                        className="flex h-full w-full items-center justify-center p-6 transition-colors group-hover:bg-[#EAEFF6]"
                        aria-label={`View details for ${product.name}`}
                      >
                        <ProductIllustration
                          productId={product.id}
                          className="h-24 w-24 transition-transform duration-200 group-hover:scale-105 sm:h-28 sm:w-28"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleWishlist(product.id);
                        }}
                        aria-label={
                          isSaved
                            ? `Remove ${product.name} from wishlist`
                            : `Save ${product.name} to wishlist`
                        }
                        aria-pressed={isSaved}
                        className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                          isSaved
                            ? 'border-[#5B4CE8] bg-white text-[#5B4CE8] shadow-sm'
                            : 'border-[#E5E8F0] bg-white/95 text-[#5C677D] hover:border-[#101827] hover:text-[#101827]'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${isSaved ? 'fill-[#5B4CE8]' : ''}`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="truncate uppercase tracking-wider text-[#5B4CE8]">
                            {product.category}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[#5C677D] tabular-nums">
                            <Star className="h-3 w-3 fill-[#5B4CE8] text-[#5B4CE8]" />
                            {product.rating.toFixed(1)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenProduct(product)}
                          className="mt-1 block text-left"
                        >
                          <h3 className="text-[15px] font-bold leading-snug text-[#101827] group-hover:text-[#5B4CE8]">
                            {product.name}
                          </h3>
                        </button>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C677D]">
                          {product.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5E8F0] pt-3">
                        <div>
                          <span className="block text-base font-extrabold text-[#101827] tabular-nums">
                            {formatCurrency(product.price, currency)}
                          </span>
                          <span className="text-[10px] font-medium text-[#0C7D70] tabular-nums">
                            {product.stockCount <= 8
                              ? `Only ${product.stockCount} left`
                              : 'In stock'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product.id)}
                          className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                            isAdded
                              ? 'bg-[#0F9F8F] text-white'
                              : 'bg-[#101827] text-white hover:bg-[#5B4CE8]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Added
                            </>
                          ) : (
                            '+ Add'
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Story & How Shopping Works */}
        <section id="about" className="mx-auto max-w-[1200px] px-5 py-8">
          <div className="overflow-hidden rounded-2xl bg-[#101827] px-6 py-10 text-white sm:px-10 sm:py-12">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A9A1FF]">
                  {BRAND_IDENTITY.tagline}
                </p>
                <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                  Built for trustworthy everyday shopping
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
                  {BRAND_IDENTITY.mission} {BRAND_IDENTITY.positioning}
                </p>
                <a
                  href="#shop"
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#5B4CE8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4A3BD6]"
                >
                  Start shopping
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CBD5E1]">
                  How shopping works
                </p>
                <div className="mt-4 divide-y divide-white/15 border-t border-white/15">
                  <div className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
                    <span className="text-xs font-bold tracking-wider text-[#A9A1FF] tabular-nums sm:col-span-2">
                      01.
                    </span>
                    <h3 className="text-base font-semibold text-white sm:col-span-4">
                      Discover & Save
                    </h3>
                    <p className="text-sm leading-relaxed text-[#CBD5E1] sm:col-span-6">
                      Inspect specs, ratings, and stock counts in your local currency,
                      or save favourites to your Wishlist.
                    </p>
                  </div>

                  <div className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
                    <span className="text-xs font-bold tracking-wider text-[#A9A1FF] tabular-nums sm:col-span-2">
                      02.
                    </span>
                    <h3 className="text-base font-semibold text-white sm:col-span-4">
                      Smart Checkout
                    </h3>
                    <p className="text-sm leading-relaxed text-[#CBD5E1] sm:col-span-6">
                      Check out as a Guest or sign in with Google for calculated
                      international shipping and payment options.
                    </p>
                  </div>

                  <div className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
                    <span className="text-xs font-bold tracking-wider text-[#A9A1FF] tabular-nums sm:col-span-2">
                      03.
                    </span>
                    <h3 className="text-base font-semibold text-white sm:col-span-4">
                      Track Delivery
                    </h3>
                    <p className="text-sm leading-relaxed text-[#CBD5E1] sm:col-span-6">
                      Review order history and follow every fulfillment milestone in
                      your Account dashboard.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ & Newsletter */}
        <section id="faq" className="mx-auto max-w-[1200px] px-5 py-12">
          <h2 className="text-2xl font-bold tracking-tight text-[#101827] sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-1.5 text-sm text-[#5C677D]">
            Everything you need to know about currencies, shipping, accounts, and tracking.
          </p>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={faq.question}
                  className="rounded-xl border border-[#E5E8F0] bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#101827] transition-colors hover:text-[#5B4CE8]"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5C677D] transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#5B4CE8]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E5E8F0] px-5 py-3.5 text-sm leading-relaxed text-[#5C677D]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-col justify-between gap-6 rounded-2xl border border-[#E5E8F0] bg-white p-6 sm:p-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#101827] sm:text-2xl">
                Stay connected
              </h2>
              <p className="mt-1 text-sm text-[#5C677D]">
                Receive updates about new everyday essentials and seasonal drops.
              </p>
            </div>

            {newsletterSubscribed ? (
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#0F9F8F]/10 px-4 py-3 text-sm font-semibold text-[#0C7D70]">
                <Check className="h-4 w-4 shrink-0" />
                Subscribed — welcome to WorldNest Market.
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Your email address"
                  className="h-11 min-w-0 flex-1 rounded-lg border border-[#E5E8F0] bg-[#F7F8FB] px-4 text-sm text-[#101827] placeholder:text-[#5C677D] focus:border-[#5B4CE8] focus:bg-white focus:outline-none sm:w-64"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 whitespace-nowrap rounded-lg bg-[#101827] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5B4CE8]"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>

          {/* Direct Owner Support (WhatsApp, Instagram & Gmail) */}
          <div className="mt-6 grid gap-4 rounded-2xl border border-[#E5E8F0] bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B4CE8]">
                Direct Owner Assistance
              </p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#101827]">
                Ask how to buy & make payments
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5C677D]">
                Chat directly with the WorldNest Market owner on WhatsApp, Instagram, or
                Gmail for product details, payment methods, and delivery guidance.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
              <a
                href={buildWhatsAppUrl(
                  'Hello WorldNest Market! I would like more information on how to buy and make payment.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackActivity(
                    'contact_click',
                    'Clicked WhatsApp Owner Chat',
                    WHATSAPP_DISPLAY
                  )
                }
                className="flex flex-col justify-between rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-4 transition-colors hover:border-[#0F9F8F]"
              >
                <MessageCircle className="h-5 w-5 text-[#0F9F8F]" />
                <div className="mt-3">
                  <p className="text-xs font-bold text-[#101827]">WhatsApp</p>
                  <p className="mt-0.5 text-xs text-[#5C677D] tabular-nums">
                    {WHATSAPP_DISPLAY}
                  </p>
                </div>
              </a>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackActivity(
                    'contact_click',
                    'Clicked Instagram Owner Profile',
                    INSTAGRAM_HANDLE
                  )
                }
                className="flex flex-col justify-between rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-4 transition-colors hover:border-[#5B4CE8]"
              >
                <ExternalLink className="h-5 w-5 text-[#5B4CE8]" />
                <div className="mt-3">
                  <p className="text-xs font-bold text-[#101827]">Instagram</p>
                  <p className="mt-0.5 text-xs text-[#5C677D]">{INSTAGRAM_HANDLE}</p>
                </div>
              </a>

              <a
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                  'WorldNest Market Purchase Enquiry'
                )}`}
                onClick={() =>
                  trackActivity('contact_click', 'Clicked Owner Gmail', CONTACT_EMAIL)
                }
                className="flex flex-col justify-between rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-4 transition-colors hover:border-[#101827]"
              >
                <Mail className="h-5 w-5 text-[#101827]" />
                <div className="mt-3">
                  <p className="text-xs font-bold text-[#101827]">Email</p>
                  <p className="mt-0.5 truncate text-xs text-[#5C677D]">
                    {CONTACT_EMAIL}
                  </p>
                </div>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Clean 4-Column Footer */}
      <footer className="bg-[#0C1422] px-5 pb-8 pt-12 text-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight text-white">
              WorldNest Market
            </p>
            <p className="mt-1 text-xs font-semibold text-[#A9A1FF]">
              {BRAND_IDENTITY.tagline}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B0C6]">
              {BRAND_IDENTITY.positioning}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#A3B0C6]">
              <li>
                <a href="#shop" className="hover:text-white">
                  Shop products
                </a>
              </li>
              <li>
                <a href="#categories" className="hover:text-white">
                  Categories
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white">
                  About us
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsWishlistOpen(true)}
                  className="hover:text-white"
                >
                  Saved wishlist
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Customer service
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#A3B0C6]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setAccountTab('orders');
                    setIsAccountOpen(true);
                  }}
                  className="hover:text-white"
                >
                  Track orders
                </button>
              </li>
              <li>
                <a href="#faq" className="hover:text-white">
                  FAQs
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('shipping')}
                  className="hover:text-white"
                >
                  Shipping policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('returns')}
                  className="hover:text-white"
                >
                  Returns policy
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Contact
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-[#A3B0C6]">
              Reach the owner directly for orders & payment help:
            </p>
            <div className="mt-2.5 space-y-1.5 text-xs">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                onClick={() =>
                  trackActivity('contact_click', 'Footer Gmail click', CONTACT_EMAIL)
                }
                className="block font-medium text-white underline underline-offset-4 hover:text-[#A9A1FF]"
              >
                {CONTACT_EMAIL}
              </a>
              <a
                href={buildWhatsAppUrl(
                  'Hello WorldNest Market, I have an enquiry about buying an item.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackActivity('contact_click', 'Footer WhatsApp click', WHATSAPP_DISPLAY)
                }
                className="block font-medium text-[#5EEAD4] hover:underline tabular-nums"
              >
                WhatsApp: {WHATSAPP_DISPLAY}
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackActivity('contact_click', 'Footer Instagram click', INSTAGRAM_HANDLE)
                }
                className="block font-medium text-[#A3B0C6] hover:text-white"
              >
                Instagram: {INSTAGRAM_HANDLE}
              </a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#9BA9BD]">
          <span>
            © {new Date().getFullYear()} WorldNest Market. All rights reserved.
          </span>
          <button
            type="button"
            onClick={() => setIsOwnerOpen(true)}
            aria-label="Owner access"
            className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] transition-colors hover:text-white"
          >
            <Lock className="h-3 w-3" />
            Owner
          </button>
        </div>
      </footer>

      {/* Shopping Bag & Smart Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        currency={currency}
        profile={profile}
        isSignedIn={isSignedIn}
        onChangeCurrency={handleCurrencyChange}
        onClose={() => setIsCartOpen(false)}
        onChangeQuantity={handleChangeQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onSignIn={handleSignIn}
        onOrderPlaced={handleOrderPlaced}
        onOpenOrderTracking={(orderId) => {
          setTrackingOrderId(orderId);
          setAccountTab('orders');
          setIsAccountOpen(true);
        }}
        onShowToast={setToastMessage}
        onTrackContact={(channel, detail) =>
          trackActivity('contact_click', `${channel} enquiry`, detail)
        }
      />

      {/* Saved Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        wishlistIds={wishlistIds}
        currency={currency}
        isSignedIn={isSignedIn}
        onClose={() => setIsWishlistOpen(false)}
        onRemoveFromWishlist={handleToggleWishlist}
        onMoveToBag={(id) => {
          handleAddToCart(id, 1);
          setIsWishlistOpen(false);
          setIsCartOpen(true);
        }}
        onInspectProduct={(p) => handleOpenProduct(p)}
        onOpenAccount={() => {
          setAccountTab('profile');
          setIsAccountOpen(true);
        }}
      />

      {/* Customer Account, Order History & Tracking Modal */}
      <AccountModal
        isOpen={isAccountOpen}
        initialTab={accountTab}
        selectedOrderId={trackingOrderId}
        isSignedIn={isSignedIn}
        profile={profile}
        orders={combinedOrders}
        wishlistIds={wishlistIds}
        currency={currency}
        onClose={() => {
          setIsAccountOpen(false);
          setTrackingOrderId(null);
        }}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onProfileSaved={(updated) => {
          setProfile(updated);
          setCurrency(updated.preferredCurrency);
        }}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onInspectProduct={(p) => handleOpenProduct(p)}
        onMoveWishlistToBag={(id) => {
          handleAddToCart(id, 1);
          setIsAccountOpen(false);
          setIsCartOpen(true);
        }}
        onShowToast={setToastMessage}
      />

      {/* Professional Product Page (PDP) Modal */}
      <ProductModal
        product={selectedProduct}
        currency={currency}
        isWishlisted={
          selectedProduct ? wishlistIds.includes(selectedProduct.id) : false
        }
        isSignedIn={isSignedIn}
        userDisplayName={
          profile?.displayName || firebaseUser?.displayName || 'Customer'
        }
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        onSelectProduct={(next) => handleOpenProduct(next)}
        onRequireSignIn={() => {
          setSelectedProduct(null);
          setAccountTab('profile');
          setIsAccountOpen(true);
        }}
        onShowToast={setToastMessage}
        onTrackContact={(channel, detail) =>
          trackActivity('contact_click', `${channel} product enquiry`, detail)
        }
      />

      {/* Hidden Password-Protected Owner Dashboard */}
      <OwnerDashboardModal
        isOpen={isOwnerOpen}
        orders={combinedOrders}
        wishlistIds={wishlistIds}
        cartCount={totalBagCount}
        currency={currency}
        onClose={() => setIsOwnerOpen(false)}
        onNavigateStorefront={(target) => {
          if (target === 'shop') {
            document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
          } else if (target === 'categories') {
            document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
          } else if (target === 'wishlist') {
            setIsWishlistOpen(true);
          } else if (target === 'account') {
            setIsAccountOpen(true);
          } else if (target === 'bag') {
            setIsCartOpen(true);
          }
        }}
        onShowToast={setToastMessage}
      />

      {/* Shipping / Returns Policy Modal */}
      <InfoModal policy={activePolicy} onClose={() => setActivePolicy(null)} />

      {/* Live Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#101827] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
