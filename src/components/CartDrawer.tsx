import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Trash2,
  Truck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  CURRENCIES,
  CurrencyCode,
  FREE_SHIPPING_THRESHOLD_USD,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  PRODUCTS,
  SHIPPING_COUNTRIES,
  ShippingMethod,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
  calculateShippingUsd,
  convertFromUsd,
  formatCurrency,
  formatRawCurrency,
} from '../data/catalog';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ProductIllustration } from './ProductIllustration';

export interface CartItem {
  id: number;
  qty: number;
}

export interface CustomerProfileData {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  preferredCurrency: CurrencyCode;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
}

export type OrderStatus =
  | 'confirmed'
  | 'packing'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered';

export interface CustomerOrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
  shippingMethod: ShippingMethod;
  currency: CurrencyCode;
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentMethod: 'card' | 'wallet' | 'cod';
  paymentLast4: string;
  status: OrderStatus;
  trackingCode: string;
  items: { productId: number; name: string; qty: number; unitPrice: number }[];
  createdAtLabel: string;
  isGuest?: boolean;
}

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  currency: CurrencyCode;
  profile: CustomerProfileData | null;
  isSignedIn: boolean;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onClose: () => void;
  onChangeQuantity: (id: number, delta: number) => void;
  onRemoveItem: (id: number) => void;
  onClearCart: () => void;
  onSignIn: () => Promise<void>;
  onOrderPlaced: (order: CustomerOrderRecord) => void;
  onOpenOrderTracking: (orderId: string) => void;
  onShowToast: (message: string) => void;
  onTrackContact?: (channel: string, detail: string) => void;
}

type DrawerStep = 'bag' | 'checkout' | 'receipt';

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  cart,
  currency,
  profile,
  isSignedIn,
  onChangeCurrency,
  onClose,
  onChangeQuantity,
  onRemoveItem,
  onClearCart,
  onSignIn,
  onOrderPlaced,
  onOpenOrderTracking,
  onShowToast,
  onTrackContact,
}) => {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wallet' | 'cod'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CustomerOrderRecord | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.displayName || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setShippingPhone((prev) => prev || profile.phone || '');
      setShippingStreet((prev) => prev || profile.shippingStreet || '');
      setShippingCity((prev) => prev || profile.shippingCity || '');
      setShippingPostalCode((prev) => prev || profile.shippingPostalCode || '');
      if (profile.shippingCountry) {
        setShippingCountry(profile.shippingCountry);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const lineItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = PRODUCTS.find((p) => p.id === item.id);
          if (!product) return null;
          return {
            product,
            qty: item.qty,
            subtotalUsd: product.price * item.qty,
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
    [cart]
  );

  if (!isOpen) return null;

  const subtotalUsd = lineItems.reduce((sum, entry) => sum + entry.subtotalUsd, 0);
  const totalCount = lineItems.reduce((sum, entry) => sum + entry.qty, 0);
  const standardShippingUsd = calculateShippingUsd(
    subtotalUsd,
    shippingCountry,
    'standard'
  );
  const expressShippingUsd = calculateShippingUsd(
    subtotalUsd,
    shippingCountry,
    'express'
  );
  const shippingUsd =
    shippingMethod === 'standard' ? standardShippingUsd : expressShippingUsd;

  const convertedSubtotal = convertFromUsd(subtotalUsd, currency);
  const convertedShipping = convertFromUsd(shippingUsd, currency);
  const convertedTotal =
    Math.round((convertedSubtotal + convertedShipping) * 100) / 100;

  const freeShippingRemainingUsd = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_USD - subtotalUsd
  );
  const freeShippingPct = Math.min(
    100,
    Math.round((subtotalUsd / FREE_SHIPPING_THRESHOLD_USD) * 100)
  );

  const handleFormatCardNumber = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    const grouped = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(grouped);
  };

  const handleFormatExpiry = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lineItems.length === 0) {
      onShowToast('Your shopping bag is empty.');
      return;
    }

    if (paymentMethod === 'card') {
      const cleanCard = cardNumber.replace(/\s+/g, '');
      if (cleanCard.length < 12 || cardExpiry.length < 4 || cardCvc.length < 3) {
        onShowToast('Please enter valid test card details.');
        return;
      }
    }

    setPlacingOrder(true);
    const year = new Date().getFullYear();
    const randomNum = String(Math.floor(1000 + Math.random() * 9000));
    const orderNumber = `WN-${year}-${randomNum}`;
    const trackingCode = `WNTRK${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    const cleanLast4 =
      paymentMethod === 'card'
        ? cardNumber.replace(/\D/g, '').slice(-4) || '4242'
        : paymentMethod === 'wallet'
        ? 'WLET'
        : 'COD';

    const orderItems = lineItems.map((entry) => ({
      productId: entry.product.id,
      name: entry.product.name,
      qty: entry.qty,
      unitPrice: convertFromUsd(entry.product.price, currency),
    }));

    const uid = auth.currentUser?.uid;
    const orderId = `ord_${Date.now()}_${randomNum}`;

    const newRecord: CustomerOrderRecord = {
      id: orderId,
      orderNumber,
      userId: uid || 'guest',
      customerName: customerName.trim().slice(0, 100),
      customerEmail: customerEmail.trim().slice(0, 150),
      shippingStreet: shippingStreet.trim().slice(0, 200),
      shippingCity: shippingCity.trim().slice(0, 100),
      shippingPostalCode: shippingPostalCode.trim().slice(0, 30),
      shippingCountry: shippingCountry.trim().slice(0, 80),
      shippingPhone: shippingPhone.trim().slice(0, 30),
      shippingMethod,
      currency,
      subtotal: convertedSubtotal,
      shippingCost: convertedShipping,
      total: convertedTotal,
      paymentMethod,
      paymentLast4: cleanLast4,
      status: 'confirmed',
      trackingCode,
      items: orderItems,
      createdAtLabel: new Date().toISOString().slice(0, 10),
      isGuest: !uid,
    };

    try {
      if (uid && isSignedIn) {
        const path = `orders/${orderId}`;
        try {
          await setDoc(doc(db, 'orders', orderId), {
            orderNumber: newRecord.orderNumber,
            userId: uid,
            customerName: newRecord.customerName,
            customerEmail: newRecord.customerEmail,
            shippingStreet: newRecord.shippingStreet,
            shippingCity: newRecord.shippingCity,
            shippingPostalCode: newRecord.shippingPostalCode,
            shippingCountry: newRecord.shippingCountry,
            shippingPhone: newRecord.shippingPhone,
            shippingMethod: newRecord.shippingMethod,
            currency: newRecord.currency,
            subtotal: newRecord.subtotal,
            shippingCost: newRecord.shippingCost,
            total: newRecord.total,
            paymentMethod: newRecord.paymentMethod,
            paymentLast4: newRecord.paymentLast4,
            status: 'confirmed',
            trackingCode: newRecord.trackingCode,
            items: newRecord.items,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }

      setCompletedOrder(newRecord);
      onOrderPlaced(newRecord);
      onClearCart();
      setStep('receipt');
      onShowToast(`Order ${orderNumber} confirmed.`);
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleCloseDrawer = () => {
    if (step === 'receipt') {
      setStep('bag');
      setCompletedOrder(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
    >
      <div
        className="fixed inset-0 bg-[#101827]/60 backdrop-blur-[2px]"
        onClick={handleCloseDrawer}
      />

      <div className="relative z-10 flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E5E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to shopping bag"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] hover:bg-[#F1F3F7]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#101827]">
                {step === 'bag' && 'Your Shopping Bag'}
                {step === 'checkout' && 'Smart Checkout'}
                {step === 'receipt' && 'Order Confirmed'}
              </h2>
              {step !== 'receipt' && (
                <p className="text-xs text-[#5C677D] tabular-nums">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} · {currency}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close drawer"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] hover:bg-[#F1F3F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* STEP 1: BAG REVIEW */}
        {step === 'bag' && (
          <>
            {lineItems.length > 0 && (
              <div className="border-b border-[#E5E8F0] bg-[#F7F8FB] px-6 py-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#101827]">
                    {freeShippingRemainingUsd === 0
                      ? 'You qualify for free Standard International shipping!'
                      : `Add ${formatCurrency(
                          freeShippingRemainingUsd,
                          currency
                        )} more for free Standard shipping`}
                  </span>
                  <span className="font-semibold text-[#5B4CE8] tabular-nums">
                    {freeShippingPct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E8F0]">
                  <div
                    className="h-full rounded-full bg-[#0F9F8F] transition-all duration-300"
                    style={{ width: `${freeShippingPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {lineItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F7] text-[#5C677D]">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#101827]">
                    Your shopping bag is empty
                  </p>
                  <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-[#5C677D]">
                    Discover useful everyday essentials and add items to calculate live
                    international shipping.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E5E8F0]">
                  {lineItems.map(({ product, qty, subtotalUsd: lineUsd }) => (
                    <div key={product.id} className="flex items-start gap-3.5 py-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F1F3F7] p-2">
                        <ProductIllustration productId={product.id} className="h-12 w-12" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-[#101827]">
                            {product.name}
                          </h3>
                          <span className="shrink-0 text-sm font-bold text-[#101827] tabular-nums">
                            {formatCurrency(lineUsd, currency)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5C677D] tabular-nums">
                          {formatCurrency(product.price, currency)} each
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#E5E8F0] bg-white">
                            <button
                              type="button"
                              onClick={() => onChangeQuantity(product.id, -1)}
                              aria-label={`Decrease quantity of ${product.name}`}
                              className="flex h-8 w-8 items-center justify-center text-[#101827] hover:bg-[#F1F3F7]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-semibold text-[#101827] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onChangeQuantity(product.id, 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                              className="flex h-8 w-8 items-center justify-center text-[#101827] hover:bg-[#F1F3F7]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#5C677D] hover:text-[#101827]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#E5E8F0] bg-[#F7F8FB] px-6 py-5">
              <div className="flex items-center justify-between text-sm text-[#5C677D]">
                <span>Subtotal ({currency})</span>
                <span className="text-base font-bold text-[#101827] tabular-nums">
                  {formatRawCurrency(convertedSubtotal, currency)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#5C677D]">
                Shipping options and currency selection confirmed at next step.
              </p>
              <button
                type="button"
                disabled={lineItems.length === 0}
                onClick={() => setStep('checkout')}
                className="mt-4 w-full rounded-lg bg-[#5B4CE8] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A3BD6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Proceed to Smart Checkout
              </button>

              {lineItems.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#E5E8F0] bg-white p-3">
                  <p className="text-[11px] font-semibold text-[#101827]">
                    Prefer to ask the owner how to buy & pay?
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <a
                      href={buildWhatsAppUrl(
                        `Hello WorldNest Market! I'd like to buy:\n${lineItems
                          .map(
                            (e) =>
                              `- ${e.product.name} x${e.qty} (${formatCurrency(
                                e.subtotalUsd,
                                currency
                              )})`
                          )
                          .join('\n')}\nSubtotal: ${formatRawCurrency(
                          convertedSubtotal,
                          currency
                        )}. Please share payment & delivery info.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onTrackContact?.(
                          'WhatsApp',
                          `Bag enquiry (${lineItems.length} items, ${formatRawCurrency(
                            convertedSubtotal,
                            currency
                          )})`
                        )
                      }
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F9F8F] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0C8275]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp ({WHATSAPP_DISPLAY})
                    </a>
                    <a
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onTrackContact?.(
                          'Instagram',
                          `Bag DM (${INSTAGRAM_HANDLE}, ${lineItems.length} items)`
                        )
                      }
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E5E8F0] bg-[#F7F8FB] px-3 text-xs font-semibold text-[#101827] transition-colors hover:border-[#5B4CE8] hover:text-[#5B4CE8]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Instagram DM
                    </a>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* STEP 2: SMART CHECKOUT */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitCheckout} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Account / Guest Banner */}
              <div className="rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-4">
                {isSignedIn && profile ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="h-4 w-4 text-[#0F9F8F]" />
                      <div>
                        <p className="text-xs font-bold text-[#101827]">
                          Signed in as {profile.displayName}
                        </p>
                        <p className="text-[11px] text-[#5C677D]">
                          Order will sync to your WorldNest Account & Tracking.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#101827]">
                        Checking out as Guest
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5C677D]">
                        Sign in with Google to save shipping details & sync order history.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSignIn()}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-[#E5E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#101827] hover:border-[#5B4CE8] hover:text-[#5B4CE8]"
                    >
                      Sign in
                    </button>
                  </div>
                )}
              </div>

              {/* Currency Selector */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E8F0] px-4 py-3">
                <span className="text-xs font-semibold text-[#101827]">
                  Billing Currency
                </span>
                <select
                  value={currency}
                  onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                  aria-label="Billing currency"
                  className="rounded-md border border-[#E5E8F0] bg-[#F7F8FB] px-2.5 py-1.5 text-xs font-semibold text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                >
                  {Object.values(CURRENCIES).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact & Shipping Address */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C677D]">
                  1. Shipping Address
                </p>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                  />
                  <input
                    type="tel"
                    maxLength={30}
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={shippingStreet}
                  onChange={(e) => setShippingStreet(e.target.value)}
                  placeholder="Street address & apartment"
                  className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="City"
                    className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={shippingPostalCode}
                    onChange={(e) => setShippingPostalCode(e.target.value)}
                    placeholder="Postal / ZIP code"
                    className="w-full rounded-lg border border-[#E5E8F0] px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                  />
                </div>
                <select
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                  aria-label="Destination country"
                  className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3.5 py-2.5 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                >
                  {SHIPPING_COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              {/* Shipping Method Calculation */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C677D]">
                  2. Shipping Method
                </p>

                <label
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-colors ${
                    shippingMethod === 'standard'
                      ? 'border-[#5B4CE8] bg-[#5B4CE8]/5'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === 'standard'}
                      onChange={() => setShippingMethod('standard')}
                      className="accent-[#5B4CE8]"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#101827]">
                        Standard International
                      </p>
                      <p className="text-[11px] text-[#5C677D]">
                        7–12 business days · Tracked
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#101827] tabular-nums">
                    {standardShippingUsd === 0
                      ? 'Free'
                      : formatCurrency(standardShippingUsd, currency)}
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-colors ${
                    shippingMethod === 'express'
                      ? 'border-[#5B4CE8] bg-[#5B4CE8]/5'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === 'express'}
                      onChange={() => setShippingMethod('express')}
                      className="accent-[#5B4CE8]"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#101827]">
                        Express Air Courier
                      </p>
                      <p className="text-[11px] text-[#5C677D]">
                        3–5 business days · Priority customs
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#101827] tabular-nums">
                    {formatCurrency(expressShippingUsd, currency)}
                  </span>
                </label>
              </div>

              {/* Payment Method */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5C677D]">
                    3. Payment Method
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0C7D70]">
                    <Lock className="h-3 w-3" />
                    256-bit Encrypted
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[#5B4CE8] bg-[#5B4CE8]/8 text-[#5B4CE8]'
                        : 'border-[#E5E8F0] text-[#5C677D] hover:text-[#101827]'
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                      paymentMethod === 'wallet'
                        ? 'border-[#5B4CE8] bg-[#5B4CE8]/8 text-[#5B4CE8]'
                        : 'border-[#E5E8F0] text-[#5C677D] hover:text-[#101827]'
                    }`}
                  >
                    <Wallet className="h-4 w-4" />
                    Digital Pay
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#5B4CE8] bg-[#5B4CE8]/8 text-[#5B4CE8]'
                        : 'border-[#E5E8F0] text-[#5C677D] hover:text-[#101827]'
                    }`}
                  >
                    <Truck className="h-4 w-4" />
                    On Delivery
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="space-y-2 rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-3.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => handleFormatCardNumber(e.target.value)}
                      placeholder="Card number (e.g. 4242 4242 4242 4242)"
                      className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3 py-2 text-sm text-[#101827] tabular-nums focus:border-[#5B4CE8] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardExpiry}
                        onChange={(e) => handleFormatExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3 py-2 text-sm text-[#101827] tabular-nums focus:border-[#5B4CE8] focus:outline-none"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) =>
                          setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="CVC"
                        className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3 py-2 text-sm text-[#101827] tabular-nums focus:border-[#5B4CE8] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'wallet' && (
                  <p className="rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-3.5 text-xs leading-relaxed text-[#5C677D]">
                    Express Digital Wallet tokenised authorisation will be simulated when
                    you place your order.
                  </p>
                )}

                {paymentMethod === 'cod' && (
                  <p className="rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-3.5 text-xs leading-relaxed text-[#5C677D]">
                    Pay the courier via cash or mobile terminal upon delivery in{' '}
                    <strong className="text-[#101827]">{shippingCountry}</strong>.
                  </p>
                )}

                <p className="flex items-center gap-1.5 text-[11px] text-[#5C677D]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0F9F8F]" />
                  Simulated payment gateway for order placement — no real charge is made.
                </p>
              </div>
            </div>

            {/* Checkout Summary Footer */}
            <div className="border-t border-[#E5E8F0] bg-[#F7F8FB] px-6 py-4">
              <div className="space-y-1 text-xs text-[#5C677D]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#101827] tabular-nums">
                    {formatRawCurrency(convertedSubtotal, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Shipping ({shippingMethod === 'standard' ? 'Standard' : 'Express'})
                  </span>
                  <span className="font-semibold text-[#101827] tabular-nums">
                    {convertedShipping === 0
                      ? 'Free'
                      : formatRawCurrency(convertedShipping, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E8F0] pt-2 text-base font-extrabold text-[#101827]">
                  <span>Total ({currency})</span>
                  <span className="tabular-nums">
                    {formatRawCurrency(convertedTotal, currency)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder}
                className="mt-3.5 w-full rounded-lg bg-[#5B4CE8] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A3BD6] disabled:opacity-60"
              >
                {placingOrder
                  ? 'Confirming Order...'
                  : `Place Order · ${formatRawCurrency(convertedTotal, currency)}`}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: ORDER CONFIRMATION RECEIPT */}
        {step === 'receipt' && completedOrder && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6">
            <div className="space-y-5">
              <div className="rounded-xl border border-[#0F9F8F]/25 bg-[#0F9F8F]/8 p-4">
                <div className="flex items-center gap-2.5 text-[#0C7D70]">
                  <PackageCheck className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold">
                      Order {completedOrder.orderNumber} Confirmed
                    </p>
                    <p className="text-xs text-[#5C677D] tabular-nums">
                      Tracking: {completedOrder.trackingCode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#E5E8F0] pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C677D]">
                  Items Ordered
                </p>
                <div className="divide-y divide-[#E5E8F0]">
                  {completedOrder.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="text-[#101827]">
                        {item.name}{' '}
                        <span className="text-[#5C677D] tabular-nums">× {item.qty}</span>
                      </span>
                      <span className="font-semibold text-[#101827] tabular-nums">
                        {formatRawCurrency(
                          item.unitPrice * item.qty,
                          completedOrder.currency
                        )}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1 border-t border-[#E5E8F0] pt-2.5 text-xs text-[#5C677D]">
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {completedOrder.shippingCost === 0
                        ? 'Free'
                        : formatRawCurrency(
                            completedOrder.shippingCost,
                            completedOrder.currency
                          )}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#101827]">
                    <span>Total Paid ({completedOrder.currency})</span>
                    <span className="tabular-nums">
                      {formatRawCurrency(completedOrder.total, completedOrder.currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1 rounded-xl bg-[#F7F8FB] p-4 text-xs text-[#5C677D]">
                <p className="font-bold text-[#101827]">Delivery Destination</p>
                <p>{completedOrder.customerName}</p>
                <p>
                  {completedOrder.shippingStreet}, {completedOrder.shippingCity}{' '}
                  {completedOrder.shippingPostalCode}
                </p>
                <p>{completedOrder.shippingCountry}</p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-[#E5E8F0] pt-4">
              <button
                type="button"
                onClick={() => {
                  const id = completedOrder.id;
                  handleCloseDrawer();
                  onOpenOrderTracking(id);
                }}
                className="w-full rounded-lg bg-[#5B4CE8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#4A3BD6]"
              >
                Track Order Status
              </button>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full rounded-lg border border-[#E5E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#101827] hover:bg-[#F7F8FB]"
              >
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
