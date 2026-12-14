import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  LogOut,
  MapPin,
  Package,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  CURRENCIES,
  CurrencyCode,
  PRODUCTS,
  Product,
  SHIPPING_COUNTRIES,
  formatCurrency,
  formatRawCurrency,
} from '../data/catalog';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { CustomerOrderRecord, CustomerProfileData, OrderStatus } from './CartDrawer';
import { ProductIllustration } from './ProductIllustration';

export type AccountTab = 'profile' | 'orders' | 'wishlist';

interface AccountModalProps {
  isOpen: boolean;
  initialTab?: AccountTab;
  selectedOrderId?: string | null;
  isSignedIn: boolean;
  profile: CustomerProfileData | null;
  orders: CustomerOrderRecord[];
  wishlistIds: number[];
  currency: CurrencyCode;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onProfileSaved: (updated: CustomerProfileData) => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onInspectProduct: (product: Product) => void;
  onMoveWishlistToBag: (productId: number) => void;
  onShowToast: (message: string) => void;
}

const ORDER_STAGES: { key: OrderStatus; label: string; detail: string }[] = [
  { key: 'confirmed', label: 'Order Confirmed', detail: 'Payment verified & queued' },
  { key: 'packing', label: 'Packing & Quality Check', detail: 'Inspected at dispatch hub' },
  { key: 'in_transit', label: 'International Transit', detail: 'En route via air carrier' },
  { key: 'out_for_delivery', label: 'Out for Delivery', detail: 'With local courier' },
  { key: 'delivered', label: 'Delivered', detail: 'Signed & completed' },
];

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  initialTab = 'profile',
  selectedOrderId = null,
  isSignedIn,
  profile,
  orders,
  wishlistIds,
  currency,
  onClose,
  onSignIn,
  onSignOut,
  onProfileSaved,
  onUpdateOrderStatus,
  onInspectProduct,
  onMoveWishlistToBag,
  onShowToast,
}) => {
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(selectedOrderId);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>(currency);
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (selectedOrderId) {
      setActiveOrderId(selectedOrderId);
      setTab('orders');
    } else if (orders.length > 0 && !activeOrderId) {
      setActiveOrderId(orders[0].id);
    }
  }, [selectedOrderId, orders]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setPreferredCurrency(profile.preferredCurrency || currency);
      setShippingStreet(profile.shippingStreet || '');
      setShippingCity(profile.shippingCity || '');
      setShippingPostalCode(profile.shippingPostalCode || '');
      setShippingCountry(profile.shippingCountry || 'United States');
    }
  }, [profile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeOrder =
    orders.find((o) => o.id === activeOrderId) || orders[0] || null;

  const savedProducts = wishlistIds
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = auth.currentUser?.uid;
    if (!uid || !profile) return;

    setSavingProfile(true);
    const updated: CustomerProfileData = {
      uid,
      displayName: displayName.trim().slice(0, 100) || profile.displayName,
      email: profile.email,
      phone: phone.trim().slice(0, 30),
      preferredCurrency,
      shippingStreet: shippingStreet.trim().slice(0, 200),
      shippingCity: shippingCity.trim().slice(0, 100),
      shippingPostalCode: shippingPostalCode.trim().slice(0, 30),
      shippingCountry: shippingCountry.trim().slice(0, 80),
    };

    const path = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName: updated.displayName,
        email: updated.email,
        phone: updated.phone,
        preferredCurrency: updated.preferredCurrency,
        shippingStreet: updated.shippingStreet,
        shippingCity: updated.shippingCity,
        shippingPostalCode: updated.shippingPostalCode,
        shippingCountry: updated.shippingCountry,
        updatedAt: serverTimestamp(),
      });
      onProfileSaved(updated);
      onShowToast('Customer profile updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAdvanceOrderTracking = async (order: CustomerOrderRecord) => {
    const idx = ORDER_STAGES.findIndex((s) => s.key === order.status);
    if (idx === -1 || idx >= ORDER_STAGES.length - 1) return;
    const nextStatus = ORDER_STAGES[idx + 1].key;

    if (!order.isGuest && auth.currentUser?.uid) {
      const path = `orders/${order.id}`;
      try {
        await updateDoc(doc(db, 'orders', order.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    onUpdateOrderStatus(order.id, nextStatus);
    onShowToast(`Tracking updated: ${ORDER_STAGES[idx + 1].label}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account"
    >
      <div
        className="fixed inset-0 bg-[#101827]/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B4CE8]/10 text-[#5B4CE8]">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#101827]">
                {isSignedIn && profile ? profile.displayName : 'Customer Account'}
              </h2>
              <p className="text-xs text-[#5C677D]">
                {isSignedIn && profile
                  ? profile.email
                  : 'Sign in for cross-device sync or track guest orders'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] hover:bg-[#F1F3F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E8F0] bg-[#F7F8FB] px-6 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                tab === 'profile'
                  ? 'bg-[#101827] text-white'
                  : 'text-[#5C677D] hover:bg-white hover:text-[#101827]'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" />
              Profile & Address
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                tab === 'orders'
                  ? 'bg-[#101827] text-white'
                  : 'text-[#5C677D] hover:bg-white hover:text-[#101827]'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Orders & Tracking ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                tab === 'wishlist'
                  ? 'bg-[#101827] text-white'
                  : 'text-[#5C677D] hover:bg-white hover:text-[#101827]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              Saved ({savedProducts.length})
            </button>
          </div>

          {isSignedIn && (
            <button
              type="button"
              onClick={() => onSignOut()}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E5E8F0] bg-white px-3 text-xs font-semibold text-[#5C677D] hover:text-[#101827]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* PROFILE TAB */}
          {tab === 'profile' && (
            <>
              {!isSignedIn || !profile ? (
                <div className="mx-auto max-w-md py-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5B4CE8]/10 text-[#5B4CE8]">
                    <UserIcon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#101827]">
                    Sign in to your WorldNest Account
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C677D]">
                    Save your shipping address for faster checkout, sync your wishlist
                    across devices, and review verified order history anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSignIn()}
                    className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#5B4CE8] px-6 text-sm font-semibold text-white hover:bg-[#4A3BD6]"
                  >
                    Continue with Google
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="mx-auto max-w-2xl space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#101827]">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#101827]">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        maxLength={30}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 555 014 8920"
                        className="mt-1.5 w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#101827]">
                      Preferred Storefront Currency
                    </label>
                    <select
                      value={preferredCurrency}
                      onChange={(e) =>
                        setPreferredCurrency(e.target.value as CurrencyCode)
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#E5E8F0] bg-white px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none sm:w-60"
                    >
                      {Object.values(CURRENCIES).map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="border-t border-[#E5E8F0] pt-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101827]">
                      <MapPin className="h-4 w-4 text-[#5B4CE8]" />
                      Default Shipping Address
                    </div>
                    <div className="mt-3 space-y-3">
                      <input
                        type="text"
                        maxLength={200}
                        value={shippingStreet}
                        onChange={(e) => setShippingStreet(e.target.value)}
                        placeholder="Street address"
                        className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                      />
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          maxLength={100}
                          value={shippingCity}
                          onChange={(e) => setShippingCity(e.target.value)}
                          placeholder="City"
                          className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={30}
                          value={shippingPostalCode}
                          onChange={(e) => setShippingPostalCode(e.target.value)}
                          placeholder="Postal code"
                          className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                        />
                        <select
                          value={shippingCountry}
                          onChange={(e) => setShippingCountry(e.target.value)}
                          className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                        >
                          {SHIPPING_COUNTRIES.map((country) => (
                            <option key={country} value={country}>
                              {country}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-[#E5E8F0] pt-4">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex h-10 items-center rounded-lg bg-[#5B4CE8] px-5 text-sm font-semibold text-white hover:bg-[#4A3BD6] disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save profile'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* ORDERS & TRACKING TAB */}
          {tab === 'orders' && (
            <>
              {orders.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F7] text-[#5C677D]">
                    <Package className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#101827]">
                    No orders recorded yet
                  </h3>
                  <p className="mt-1 text-xs text-[#5C677D]">
                    Complete Smart Checkout on any item to view your order receipt and
                    live international shipment tracker.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-12">
                  {/* Left: Order History List */}
                  <div className="space-y-2.5 md:col-span-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#5C677D]">
                      Order History
                    </p>
                    {orders.map((order) => {
                      const isSelected = activeOrder?.id === order.id;
                      const stage = ORDER_STAGES.find((s) => s.key === order.status);
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => setActiveOrderId(order.id)}
                          className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                            isSelected
                              ? 'border-[#5B4CE8] bg-[#5B4CE8]/5'
                              : 'border-[#E5E8F0] bg-white hover:border-[#101827]/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#101827] tabular-nums">
                              {order.orderNumber}
                            </span>
                            <span className="text-xs font-bold text-[#101827] tabular-nums">
                              {formatRawCurrency(order.total, order.currency)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#5C677D] tabular-nums">
                            {order.createdAtLabel} · {order.items.length}{' '}
                            {order.items.length === 1 ? 'item' : 'items'}
                          </p>
                          <p className="mt-1.5 text-[11px] font-semibold text-[#0C7D70]">
                            {stage?.label || order.status}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Order Tracking & Details */}
                  {activeOrder && (
                    <div className="space-y-5 rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-5 md:col-span-7">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E8F0] pb-4">
                        <div>
                          <p className="text-xs font-semibold text-[#5B4CE8] tabular-nums">
                            {activeOrder.orderNumber} · Tracking {activeOrder.trackingCode}
                          </p>
                          <h3 className="mt-1 text-base font-bold text-[#101827]">
                            Shipment Progress
                          </h3>
                        </div>
                        {activeOrder.status !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceOrderTracking(activeOrder)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E8F0] bg-white px-3 text-xs font-semibold text-[#101827] hover:border-[#5B4CE8] hover:text-[#5B4CE8]"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            Advance shipment stage
                          </button>
                        )}
                      </div>

                      {/* 5-Stage Timeline */}
                      <div className="space-y-3">
                        {ORDER_STAGES.map((stage, idx) => {
                          const currentIdx = ORDER_STAGES.findIndex(
                            (s) => s.key === activeOrder.status
                          );
                          const isCompleted = idx <= currentIdx;
                          const isCurrent = idx === currentIdx;
                          return (
                            <div key={stage.key} className="flex items-start gap-3">
                              <div
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                  isCompleted
                                    ? 'border-[#0F9F8F] bg-[#0F9F8F] text-white'
                                    : 'border-[#CBD5E1] bg-white text-transparent'
                                }`}
                              >
                                <Check className="h-3 w-3" />
                              </div>
                              <div>
                                <p
                                  className={`text-xs font-bold ${
                                    isCurrent
                                      ? 'text-[#5B4CE8]'
                                      : isCompleted
                                      ? 'text-[#101827]'
                                      : 'text-[#5C677D]'
                                  }`}
                                >
                                  {stage.label}
                                </p>
                                <p className="text-[11px] text-[#5C677D]">
                                  {stage.detail}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Itemized Breakdown */}
                      <div className="space-y-2 border-t border-[#E5E8F0] pt-4">
                        <p className="text-xs font-bold text-[#101827]">Items</p>
                        {activeOrder.items.map((item) => (
                          <div
                            key={item.productId}
                            className="flex justify-between text-xs text-[#5C677D]"
                          >
                            <span>
                              {item.name} × {item.qty}
                            </span>
                            <span className="font-semibold text-[#101827] tabular-nums">
                              {formatRawCurrency(
                                item.unitPrice * item.qty,
                                activeOrder.currency
                              )}
                            </span>
                          </div>
                        ))}
                        <div className="flex justify-between border-t border-[#E5E8F0] pt-2 text-xs font-bold text-[#101827]">
                          <span>Total ({activeOrder.currency})</span>
                          <span className="tabular-nums">
                            {formatRawCurrency(activeOrder.total, activeOrder.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* SAVED WISHLIST TAB */}
          {tab === 'wishlist' && (
            <>
              {savedProducts.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-[#101827]">
                    No saved products yet
                  </p>
                  <p className="mt-1 text-xs text-[#5C677D]">
                    Click the heart icon on any product to save it here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {savedProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3.5 rounded-xl border border-[#E5E8F0] bg-white p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectProduct(product);
                        }}
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F1F3F7] p-2"
                      >
                        <ProductIllustration productId={product.id} className="h-12 w-12" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#101827]">
                          {product.name}
                        </p>
                        <p className="text-xs font-semibold text-[#5C677D] tabular-nums">
                          {formatCurrency(product.price, currency)}
                        </p>
                        <button
                          type="button"
                          onClick={() => onMoveWishlistToBag(product.id)}
                          className="mt-2 rounded-md bg-[#101827] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#5B4CE8]"
                        >
                          Add to bag
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
