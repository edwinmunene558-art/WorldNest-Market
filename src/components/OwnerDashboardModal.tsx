import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Box,
  Eye,
  EyeOff,
  ExternalLink,
  Heart,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  CONTACT_EMAIL,
  CurrencyCode,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  PRODUCTS,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
  formatCurrency,
  formatRawCurrency,
} from '../data/catalog';
import { CustomerOrderRecord } from './CartDrawer';

export interface ServerActivityEvent {
  id: string;
  type:
    | 'page_view'
    | 'product_view'
    | 'search'
    | 'category_filter'
    | 'currency_change'
    | 'wishlist_toggle'
    | 'cart_add'
    | 'checkout_complete'
    | 'contact_click';
  summary: string;
  detail: string;
  currency?: string;
  amountLabel?: string;
  timestamp: string;
}

interface ActivityCounts {
  totalEvents: number;
  productViews: number;
  cartAdds: number;
  wishlistSaves: number;
  checkouts: number;
  contactClicks: number;
}

type DashboardSection =
  | 'overview'
  | 'activity'
  | 'orders'
  | 'catalogue'
  | 'channels';

interface OwnerDashboardModalProps {
  isOpen: boolean;
  orders: CustomerOrderRecord[];
  wishlistIds: number[];
  cartCount: number;
  currency: CurrencyCode;
  onClose: () => void;
  onNavigateStorefront: (
    target: 'shop' | 'categories' | 'wishlist' | 'account' | 'bag'
  ) => void;
  onShowToast: (message: string) => void;
}

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({
  isOpen,
  orders,
  wishlistIds,
  cartCount,
  currency,
  onClose,
  onNavigateStorefront,
  onShowToast,
}) => {
  // Token kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'ready'>('loading');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [activityFilter, setActivityFilter] = useState<string>('all');
  const [events, setEvents] = useState<ServerActivityEvent[]>([]);
  const [counts, setCounts] = useState<ActivityCounts>({
    totalEvents: 0,
    productViews: 0,
    cartAdds: 0,
    wishlistSaves: 0,
    checkouts: 0,
    contactClicks: 0,
  });
  const [loadingActivity, setLoadingActivity] = useState(false);

  const checkStatus = useCallback(async () => {
    setAuthMode('loading');
    try {
      const res = await fetch('/api/owner/status');
      const data = (await res.json()) as { configured?: boolean };
      setAuthMode(data.configured ? 'ready' : 'unclaimed');
    } catch {
      setAuthMode('ready');
    }
  }, []);

  const fetchActivity = useCallback(async (token: string) => {
    setLoadingActivity(true);
    try {
      const res = await fetch('/api/owner/activity', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        setOwnerToken(null);
        setAuthError('Owner session expired. Please sign in again.');
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        counts?: ActivityCounts;
        events?: ServerActivityEvent[];
      };
      if (data.counts) setCounts(data.counts);
      if (Array.isArray(data.events)) setEvents(data.events);
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setMenuOpen(false);
    if (!ownerToken) {
      checkStatus();
    } else {
      fetchActivity(ownerToken);
    }
  }, [isOpen, ownerToken, checkStatus, fetchActivity]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, menuOpen, onClose]);

  if (!isOpen) return null;

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.trim().length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/owner/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not save owner password.');
        return;
      }
      setOwnerToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      onShowToast('Owner Dashboard unlocked.');
      await fetchActivity(data.token);
    } catch {
      setAuthError('Network error connecting to owner auth server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passwordInput) {
      setAuthError('Enter your owner password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid owner password.');
        return;
      }
      setOwnerToken(data.token);
      setPasswordInput('');
      onShowToast('Owner Dashboard unlocked.');
      await fetchActivity(data.token);
    } catch {
      setAuthError('Network error connecting to owner auth server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (ownerToken) {
      try {
        await fetch('/api/owner/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
      } catch {
        // Ignore
      }
    }
    setOwnerToken(null);
    setMenuOpen(false);
    onShowToast('Signed out of Owner Dashboard.');
  };

  const filteredEvents =
    activityFilter === 'all'
      ? events
      : events.filter((ev) => ev.type === activityFilter);

  const selectDashboardSection = (section: DashboardSection) => {
    setActiveSection(section);
    setMenuOpen(false);
  };

  const triggerStorefrontJump = (
    target: 'shop' | 'categories' | 'wishlist' | 'account' | 'bag'
  ) => {
    setMenuOpen(false);
    onClose();
    onNavigateStorefront(target);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Dashboard"
    >
      <div
        className="fixed inset-0 bg-[#0C1422]/70 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Top Header with 3-Line Menu Trigger */}
        <div className="relative flex items-center justify-between border-b border-[#E5E8F0] bg-[#101827] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            {ownerToken && (
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Open all menu"
                aria-expanded={menuOpen}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A9A1FF]">
                WorldNest Market
              </p>
              <h2 className="text-base font-bold tracking-tight sm:text-lg">
                Owner Activity Dashboard
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {ownerToken && (
              <>
                <button
                  type="button"
                  onClick={() => fetchActivity(ownerToken)}
                  aria-label="Refresh activity feed"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingActivity ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Lock</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close owner dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Line "All Menu" Dropdown / Navigation Panel */}
          {ownerToken && menuOpen && (
            <div className="absolute left-5 top-[72px] z-30 w-72 rounded-xl border border-[#E5E8F0] bg-white p-3 text-[#101827] shadow-2xl">
              <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5C677D]">
                Dashboard Sections
              </p>
              <div className="mt-1 space-y-1">
                <button
                  type="button"
                  onClick={() => selectDashboardSection('overview')}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    activeSection === 'overview'
                      ? 'bg-[#5B4CE8] text-white'
                      : 'hover:bg-[#F7F8FB]'
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  Overview & Metrics
                </button>
                <button
                  type="button"
                  onClick={() => selectDashboardSection('activity')}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    activeSection === 'activity'
                      ? 'bg-[#5B4CE8] text-white'
                      : 'hover:bg-[#F7F8FB]'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  Live Website Activity ({events.length})
                </button>
                <button
                  type="button"
                  onClick={() => selectDashboardSection('orders')}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    activeSection === 'orders'
                      ? 'bg-[#5B4CE8] text-white'
                      : 'hover:bg-[#F7F8FB]'
                  }`}
                >
                  <Package className="h-4 w-4" />
                  Orders & Fulfilment ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => selectDashboardSection('catalogue')}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    activeSection === 'catalogue'
                      ? 'bg-[#5B4CE8] text-white'
                      : 'hover:bg-[#F7F8FB]'
                  }`}
                >
                  <Box className="h-4 w-4" />
                  Catalogue & Inventory ({PRODUCTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => selectDashboardSection('channels')}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    activeSection === 'channels'
                      ? 'bg-[#5B4CE8] text-white'
                      : 'hover:bg-[#F7F8FB]'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  Direct Owner Channels
                </button>
              </div>

              <div className="my-2.5 border-t border-[#E5E8F0]" />

              <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5C677D]">
                Go To Storefront Menu
              </p>
              <div className="mt-1 space-y-1">
                <button
                  type="button"
                  onClick={() => triggerStorefrontJump('shop')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#101827] hover:bg-[#F7F8FB]"
                >
                  <Store className="h-4 w-4 text-[#5B4CE8]" />
                  Shop Collection
                </button>
                <button
                  type="button"
                  onClick={() => triggerStorefrontJump('categories')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#101827] hover:bg-[#F7F8FB]"
                >
                  <Box className="h-4 w-4 text-[#5B4CE8]" />
                  Categories
                </button>
                <button
                  type="button"
                  onClick={() => triggerStorefrontJump('wishlist')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#101827] hover:bg-[#F7F8FB]"
                >
                  <Heart className="h-4 w-4 text-[#5B4CE8]" />
                  Wishlist ({wishlistIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => triggerStorefrontJump('account')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#101827] hover:bg-[#F7F8FB]"
                >
                  <UserIcon className="h-4 w-4 text-[#5B4CE8]" />
                  Customer Account & Tracking
                </button>
                <button
                  type="button"
                  onClick={() => triggerStorefrontJump('bag')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#101827] hover:bg-[#F7F8FB]"
                >
                  <ShoppingBag className="h-4 w-4 text-[#5B4CE8]" />
                  Shopping Bag ({cartCount})
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-[#F7F8FB] p-6">
          {!ownerToken ? (
            <div className="mx-auto max-w-md rounded-2xl border border-[#E5E8F0] bg-white p-6 shadow-sm sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#5B4CE8]/10 text-[#5B4CE8]">
                <Lock className="h-5 w-5" />
              </div>

              {authMode === 'loading' ? (
                <p className="mt-4 text-center text-sm text-[#5C677D]">
                  Checking owner verification status...
                </p>
              ) : authMode === 'unclaimed' ? (
                <form onSubmit={handleSetupSubmit} className="mt-4 space-y-4">
                  <div className="text-center">
                    <h3 className="text-lg font-bold text-[#101827]">
                      Set Owner Dashboard Password
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                      Set your hidden owner passcode now (or configure{' '}
                      <code className="rounded bg-[#F1F3F7] px-1 py-0.5 text-[11px]">
                        OWNER_DASHBOARD_PASSWORD
                      </code>{' '}
                      in Secrets) to lock website activity tracking.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101827]">
                      Owner Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter owner password"
                        className="h-11 w-full rounded-lg border border-[#E5E8F0] px-3.5 pr-10 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C677D] hover:text-[#101827]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101827]">
                      Confirm Password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter owner password"
                      className="mt-1 h-11 w-full rounded-lg border border-[#E5E8F0] px-3.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="h-11 w-full rounded-lg bg-[#5B4CE8] text-sm font-semibold text-white hover:bg-[#4A3BD6] disabled:opacity-60"
                  >
                    {authSubmitting ? 'Saving...' : 'Save & Open Dashboard'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4">
                  <div className="text-center">
                    <h3 className="text-lg font-bold text-[#101827]">
                      Owner Verification
                    </h3>
                    <p className="mt-1 text-xs text-[#5C677D]">
                      Enter your hidden owner password to view live website activity.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101827]">
                      Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="••••••••••••"
                        className="h-11 w-full rounded-lg border border-[#E5E8F0] px-3.5 pr-10 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C677D] hover:text-[#101827]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="h-11 w-full rounded-lg bg-[#101827] text-sm font-semibold text-white hover:bg-[#5B4CE8] disabled:opacity-60"
                  >
                    {authSubmitting ? 'Verifying...' : 'Unlock Dashboard'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Quick Section Pills inside Dashboard */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['overview', 'Overview'],
                    ['activity', 'Website Activity'],
                    ['orders', 'Orders'],
                    ['catalogue', 'Catalogue'],
                    ['channels', 'Owner Channels'],
                  ] as [DashboardSection, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveSection(key)}
                    className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      activeSection === key
                        ? 'bg-[#101827] text-white'
                        : 'border border-[#E5E8F0] bg-white text-[#5C677D] hover:text-[#101827]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* OVERVIEW */}
              {activeSection === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      ['Total Events', counts.totalEvents],
                      ['Product Views', counts.productViews],
                      ['Bag Adds', counts.cartAdds],
                      ['Wishlist Saves', counts.wishlistSaves],
                      ['Checkouts', counts.checkouts],
                      ['Direct Contact', counts.contactClicks],
                    ].map(([label, val]) => (
                      <div
                        key={String(label)}
                        className="rounded-xl border border-[#E5E8F0] bg-white p-4"
                      >
                        <p className="text-xs text-[#5C677D]">{label}</p>
                        <p className="mt-1.5 text-2xl font-extrabold text-[#101827] tabular-nums">
                          {val}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-[#E5E8F0] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#101827]">
                          Latest Storefront Activity
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveSection('activity')}
                          className="text-xs font-semibold text-[#5B4CE8] hover:underline"
                        >
                          View all
                        </button>
                      </div>
                      <div className="mt-3 divide-y divide-[#E5E8F0]">
                        {events.slice(0, 6).map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-start justify-between gap-3 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#101827]">{ev.summary}</p>
                              {ev.detail && (
                                <p className="mt-0.5 text-[#5C677D]">{ev.detail}</p>
                              )}
                            </div>
                            <span className="shrink-0 text-[11px] text-[#5C677D] tabular-nums">
                              {new Date(ev.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))}
                        {events.length === 0 && (
                          <p className="py-6 text-center text-xs text-[#5C677D]">
                            Storefront actions will appear here live as visitors browse.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E5E8F0] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#101827]">
                          Recent Orders ({orders.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveSection('orders')}
                          className="text-xs font-semibold text-[#5B4CE8] hover:underline"
                        >
                          Manage orders
                        </button>
                      </div>
                      <div className="mt-3 divide-y divide-[#E5E8F0]">
                        {orders.slice(0, 5).map((ord) => (
                          <div
                            key={ord.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-bold text-[#101827] tabular-nums">
                                {ord.orderNumber} · {ord.customerName}
                              </p>
                              <p className="text-[#5C677D]">
                                {ord.shippingCountry} · {ord.status}
                              </p>
                            </div>
                            <span className="font-bold text-[#101827] tabular-nums">
                              {formatRawCurrency(ord.total, ord.currency)}
                            </span>
                          </div>
                        ))}
                        {orders.length === 0 && (
                          <p className="py-6 text-center text-xs text-[#5C677D]">
                            No orders placed yet in this session.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ACTIVITY LOG */}
              {activeSection === 'activity' && (
                <div className="rounded-xl border border-[#E5E8F0] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8F0] pb-4">
                    <div>
                      <h3 className="text-base font-bold text-[#101827]">
                        All Website Activity
                      </h3>
                      <p className="text-xs text-[#5C677D]">
                        Chronological feed of views, searches, wishlist saves, bag
                        updates, checkouts, and owner enquiries.
                      </p>
                    </div>
                    <select
                      value={activityFilter}
                      onChange={(e) => setActivityFilter(e.target.value)}
                      aria-label="Filter website activity"
                      className="h-9 rounded-lg border border-[#E5E8F0] bg-[#F7F8FB] px-3 text-xs font-semibold text-[#101827]"
                    >
                      <option value="all">All events</option>
                      <option value="product_view">Product views</option>
                      <option value="cart_add">Cart additions</option>
                      <option value="wishlist_toggle">Wishlist toggles</option>
                      <option value="checkout_complete">Checkouts</option>
                      <option value="contact_click">WhatsApp / IG / Email</option>
                      <option value="currency_change">Currency changes</option>
                      <option value="category_filter">Category filters</option>
                    </select>
                  </div>

                  <div className="mt-3 divide-y divide-[#E5E8F0]">
                    {filteredEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold uppercase tracking-wider text-[#5B4CE8]">
                              {ev.type.replace('_', ' ')}
                            </span>
                            <span aria-hidden="true" className="text-[#CBD5E1]">
                              ·
                            </span>
                            <span className="font-bold text-[#101827]">{ev.summary}</span>
                          </div>
                          {ev.detail && (
                            <p className="mt-0.5 text-[#5C677D]">{ev.detail}</p>
                          )}
                        </div>
                        <div className="text-right tabular-nums">
                          {ev.amountLabel && (
                            <p className="font-bold text-[#101827]">{ev.amountLabel}</p>
                          )}
                          <p className="text-[11px] text-[#5C677D]">
                            {new Date(ev.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    {filteredEvents.length === 0 && (
                      <p className="py-10 text-center text-xs text-[#5C677D]">
                        No activity events recorded for this filter yet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ORDERS */}
              {activeSection === 'orders' && (
                <div className="rounded-xl border border-[#E5E8F0] bg-white p-5">
                  <h3 className="text-base font-bold text-[#101827]">
                    Orders & Fulfilment ({orders.length})
                  </h3>
                  <div className="mt-4 divide-y divide-[#E5E8F0]">
                    {orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#101827] tabular-nums">
                            {ord.orderNumber} · {ord.customerName} ({ord.customerEmail})
                          </p>
                          <p className="mt-0.5 text-[#5C677D]">
                            {ord.shippingStreet}, {ord.shippingCity},{' '}
                            {ord.shippingCountry} · Tracking {ord.trackingCode}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="text-sm font-extrabold text-[#101827]">
                            {formatRawCurrency(ord.total, ord.currency)}
                          </p>
                          <p className="font-semibold text-[#0C7D70]">{ord.status}</p>
                        </div>
                      </div>
                    ))}
                    {orders.length === 0 && (
                      <p className="py-10 text-center text-xs text-[#5C677D]">
                        No orders yet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* CATALOGUE */}
              {activeSection === 'catalogue' && (
                <div className="overflow-x-auto rounded-xl border border-[#E5E8F0] bg-white p-5">
                  <h3 className="text-base font-bold text-[#101827]">
                    Catalogue Inventory ({PRODUCTS.length} products)
                  </h3>
                  <table className="mt-4 w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E8F0] text-[#5C677D]">
                        <th className="py-2 pr-4 font-semibold">SKU</th>
                        <th className="py-2 pr-4 font-semibold">Product</th>
                        <th className="py-2 pr-4 font-semibold">Category</th>
                        <th className="py-2 pr-4 font-semibold">Stock</th>
                        <th className="py-2 text-right font-semibold">
                          Price ({currency})
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E8F0]">
                      {PRODUCTS.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-4 font-medium text-[#5C677D] tabular-nums">
                            {p.sku}
                          </td>
                          <td className="py-2.5 pr-4 font-bold text-[#101827]">
                            {p.name}
                          </td>
                          <td className="py-2.5 pr-4 text-[#5C677D]">{p.category}</td>
                          <td className="py-2.5 pr-4 tabular-nums">
                            <span
                              className={
                                p.stockCount <= 8
                                  ? 'font-semibold text-amber-700'
                                  : 'font-semibold text-[#0C7D70]'
                              }
                            >
                              {p.stockCount} units
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-bold text-[#101827] tabular-nums">
                            {formatCurrency(p.price, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* DIRECT CHANNELS */}
              {activeSection === 'channels' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="rounded-xl border border-[#E5E8F0] bg-white p-5 transition-colors hover:border-[#5B4CE8]"
                  >
                    <Mail className="h-5 w-5 text-[#5B4CE8]" />
                    <p className="mt-3 text-sm font-bold text-[#101827]">Owner Gmail</p>
                    <p className="mt-1 text-xs text-[#5C677D]">{CONTACT_EMAIL}</p>
                  </a>

                  <a
                    href={buildWhatsAppUrl(
                      'Hello WorldNest Market, testing direct customer WhatsApp support.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-[#E5E8F0] bg-white p-5 transition-colors hover:border-[#0F9F8F]"
                  >
                    <MessageCircle className="h-5 w-5 text-[#0F9F8F]" />
                    <p className="mt-3 text-sm font-bold text-[#101827]">
                      WhatsApp Business
                    </p>
                    <p className="mt-1 text-xs text-[#5C677D] tabular-nums">
                      {WHATSAPP_DISPLAY}
                    </p>
                  </a>

                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-[#E5E8F0] bg-white p-5 transition-colors hover:border-[#5B4CE8]"
                  >
                    <ExternalLink className="h-5 w-5 text-[#5B4CE8]" />
                    <p className="mt-3 text-sm font-bold text-[#101827]">
                      Instagram Storefront
                    </p>
                    <p className="mt-1 text-xs text-[#5C677D]">{INSTAGRAM_HANDLE}</p>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
