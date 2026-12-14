import React, { useEffect } from 'react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  CurrencyCode,
  PRODUCTS,
  Product,
  formatCurrency,
} from '../data/catalog';
import { ProductIllustration } from './ProductIllustration';

interface WishlistDrawerProps {
  isOpen: boolean;
  wishlistIds: number[];
  currency: CurrencyCode;
  isSignedIn: boolean;
  onClose: () => void;
  onRemoveFromWishlist: (productId: number) => void;
  onMoveToBag: (productId: number) => void;
  onInspectProduct: (product: Product) => void;
  onOpenAccount: () => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  wishlistIds,
  currency,
  isSignedIn,
  onClose,
  onRemoveFromWishlist,
  onMoveToBag,
  onInspectProduct,
  onOpenAccount,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const savedProducts = wishlistIds
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist"
    >
      <div
        className="fixed inset-0 bg-[#101827]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E8F0] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#101827]">
              Saved Wishlist
            </h2>
            <p className="mt-0.5 text-xs text-[#5C677D] tabular-nums">
              {savedProducts.length}{' '}
              {savedProducts.length === 1 ? 'saved item' : 'saved items'}
              {isSignedIn ? ' · Synced to your account' : ' · Saved on this device'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] hover:bg-[#F1F3F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {!isSignedIn && (
            <div className="mb-4 rounded-xl border border-[#5B4CE8]/20 bg-[#5B4CE8]/5 p-3.5 text-xs">
              <p className="font-semibold text-[#101827]">
                Want your saved items across devices?
              </p>
              <p className="mt-1 text-[#5C677D]">
                Sign in with your customer account to sync your wishlist and track orders.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="mt-2 font-semibold text-[#5B4CE8] hover:underline"
              >
                Sign in or view account →
              </button>
            </div>
          )}

          {savedProducts.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F7] text-[#5C677D]">
                <Heart className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#101827]">
                No saved products yet
              </p>
              <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-[#5C677D]">
                Tap the heart icon on any product card to save favourites for later.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E8F0]">
              {savedProducts.map((product) => (
                <div key={product.id} className="flex items-start gap-3.5 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspectProduct(product);
                    }}
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F1F3F7] p-2 transition-colors hover:bg-[#E7EBF2]"
                  >
                    <ProductIllustration productId={product.id} className="h-12 w-12" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectProduct(product);
                        }}
                        className="truncate text-left text-sm font-semibold text-[#101827] hover:text-[#5B4CE8]"
                      >
                        {product.name}
                      </button>
                      <span className="shrink-0 text-sm font-bold text-[#101827] tabular-nums">
                        {formatCurrency(product.price, currency)}
                      </span>
                    </div>

                    <p className="mt-0.5 text-xs text-[#5C677D]">
                      {product.category} ·{' '}
                      {product.stockCount <= 8
                        ? `Low stock (${product.stockCount} left)`
                        : 'In stock'}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onMoveToBag(product.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#101827] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#5B4CE8]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Add to bag
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveFromWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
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
      </div>
    </div>
  );
};
