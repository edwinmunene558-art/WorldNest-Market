import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Star,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  CurrencyCode,
  HERO_IMAGE,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  PRODUCTS,
  Product,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
  formatCurrency,
} from '../data/catalog';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ProductIllustration } from './ProductIllustration';

export interface LiveReview {
  id: string;
  productId: number;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  dateLabel: string;
}

interface ProductModalProps {
  product: Product | null;
  currency: CurrencyCode;
  isWishlisted: boolean;
  isSignedIn: boolean;
  userDisplayName: string;
  onClose: () => void;
  onAddToCart: (productId: number, qty: number) => void;
  onToggleWishlist: (productId: number) => void;
  onSelectProduct: (product: Product) => void;
  onRequireSignIn: () => void;
  onShowToast: (message: string) => void;
  onTrackContact?: (channel: string, detail: string) => void;
}

type GalleryTab = 'studio' | 'lifestyle' | 'detail';

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  currency,
  isWishlisted,
  isSignedIn,
  userDisplayName,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onSelectProduct,
  onRequireSignIn,
  onShowToast,
  onTrackContact,
}) => {
  const [qty, setQty] = useState(1);
  const [galleryTab, setGalleryTab] = useState<GalleryTab>('studio');
  const [justAdded, setJustAdded] = useState(false);
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setQty(1);
    setGalleryTab('studio');
    setJustAdded(false);
    setShowReviewForm(false);
    setReviewRating(5);
    setReviewTitle('');
    setReviewComment('');
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    const fetchReviews = async () => {
      setLoadingReviews(true);
      try {
        const q = query(
          collection(db, 'reviews'),
          where('productId', '==', product.id),
          limit(25)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const rows: (LiveReview & { sortMs: number })[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
          return {
            id: d.id,
            productId: Number(data.productId),
            userId: String(data.userId || ''),
            authorName: String(data.authorName || 'Verified Shopper'),
            rating: Number(data.rating || 5),
            title: String(data.title || ''),
            comment: String(data.comment || ''),
            verifiedPurchase: Boolean(data.verifiedPurchase),
            dateLabel: created.toISOString().slice(0, 10),
            sortMs: created.getTime(),
          };
        });
        rows.sort((a, b) => b.sortMs - a.sortMs);
        setLiveReviews(rows);
      } catch (err) {
        // Fallback silently to baseline reviews if index not yet ready, while logging permission errors cleanly
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          handleFirestoreError(err, OperationType.LIST, 'reviews');
        }
      } finally {
        if (!cancelled) setLoadingReviews(false);
      }
    };
    fetchReviews();
    return () => {
      cancelled = true;
    };
  }, [product?.id]);

  const combinedReviews = useMemo(() => {
    if (!product) return [];
    const seeds = product.seedReviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      dateLabel: r.date,
      verifiedPurchase: r.verifiedPurchase,
    }));
    return [...liveReviews, ...seeds];
  }, [product, liveReviews]);

  const averageRating = useMemo(() => {
    if (!product) return 5;
    if (liveReviews.length === 0) return product.rating;
    const totalSum =
      product.rating * product.reviewCount +
      liveReviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((totalSum / (product.reviewCount + liveReviews.length)) * 10) / 10;
  }, [product, liveReviews]);

  const totalReviewCount = product ? product.reviewCount + liveReviews.length : 0;

  const recommendations = useMemo(() => {
    if (!product) return [];
    return product.recommendedIds
      .map((id) => PRODUCTS.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [product]);

  if (!product) return null;

  const handleAdd = () => {
    onAddToCart(product.id, qty);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = auth.currentUser?.uid;
    if (!uid || !isSignedIn) {
      onRequireSignIn();
      return;
    }

    const cleanTitle = reviewTitle.trim().slice(0, 120);
    const cleanComment = reviewComment.trim().slice(0, 1000);
    const cleanAuthor = (userDisplayName || 'Customer').trim().slice(0, 80);

    if (!cleanTitle || !cleanComment) return;

    setSubmittingReview(true);
    const reviewId = `rev_${product.id}_${uid.slice(0, 10)}_${Date.now()}`;
    const path = `reviews/${reviewId}`;
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        productId: product.id,
        userId: uid,
        authorName: cleanAuthor,
        rating: reviewRating,
        title: cleanTitle,
        comment: cleanComment,
        verifiedPurchase: true,
        createdAt: serverTimestamp(),
      });

      setLiveReviews((prev) => [
        {
          id: reviewId,
          productId: product.id,
          userId: uid,
          authorName: cleanAuthor,
          rating: reviewRating,
          title: cleanTitle,
          comment: cleanComment,
          verifiedPurchase: true,
          dateLabel: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);

      setShowReviewForm(false);
      setReviewTitle('');
      setReviewComment('');
      onShowToast('Thank you! Your review has been published.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSubmittingReview(false);
    }
  };

  const isLowStock = product.stockCount <= 8;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="fixed inset-0 bg-[#101827]/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E5E8F0] px-6 py-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5C677D]">
            <span className="font-semibold uppercase tracking-wider text-[#5B4CE8]">
              {product.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">SKU {product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] transition-colors hover:bg-[#F1F3F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable PDP Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="grid gap-8 md:grid-cols-12">
            {/* Left Gallery (6 cols) */}
            <div className="space-y-3 md:col-span-6">
              <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-[#F1F3F7]">
                {galleryTab === 'studio' && (
                  <ProductIllustration productId={product.id} className="h-52 w-52" />
                )}
                {galleryTab === 'lifestyle' && (
                  <img
                    src={product.spotlightImage}
                    alt={`${product.name} in ${product.category} lifestyle setting`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
                {galleryTab === 'detail' && (
                  <img
                    src={HERO_IMAGE}
                    alt={`${product.name} paired with curated WorldNest Market essentials`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              {/* Multi-photo Thumbnails */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setGalleryTab('studio')}
                  className={`flex aspect-[4/3] flex-col items-center justify-center rounded-lg border bg-[#F1F3F7] p-2 transition-all ${
                    galleryTab === 'studio'
                      ? 'border-[#5B4CE8] ring-1 ring-[#5B4CE8]'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <ProductIllustration productId={product.id} className="h-10 w-10" />
                  <span className="mt-1 text-[10px] font-semibold text-[#101827]">
                    Product View
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGalleryTab('lifestyle')}
                  className={`relative aspect-[4/3] overflow-hidden rounded-lg border bg-[#F1F3F7] transition-all ${
                    galleryTab === 'lifestyle'
                      ? 'border-[#5B4CE8] ring-1 ring-[#5B4CE8]'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <img
                    src={product.spotlightImage}
                    alt="Lifestyle photography"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-[#101827]/75 py-0.5 text-center text-[10px] font-semibold text-white">
                    In Context
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGalleryTab('detail')}
                  className={`relative aspect-[4/3] overflow-hidden rounded-lg border bg-[#F1F3F7] transition-all ${
                    galleryTab === 'detail'
                      ? 'border-[#5B4CE8] ring-1 ring-[#5B4CE8]'
                      : 'border-[#E5E8F0] hover:border-[#101827]/30'
                  }`}
                >
                  <img
                    src={HERO_IMAGE}
                    alt="Collection pairing"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-[#101827]/75 py-0.5 text-center text-[10px] font-semibold text-white">
                    Collection
                  </span>
                </button>
              </div>
            </div>

            {/* Right Contiguous Purchase Module (6 cols) */}
            <div className="flex flex-col justify-between md:col-span-6">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#101827]">
                  {product.name}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-2xl font-extrabold text-[#101827] tabular-nums">
                    {formatCurrency(product.price, currency)}
                  </span>
                  <span aria-hidden="true" className="text-[#E5E8F0]">
                    |
                  </span>
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#101827] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[#5B4CE8] text-[#5B4CE8]" />
                    <span>{averageRating.toFixed(1)}</span>
                    <span className="font-normal text-[#5C677D]">
                      ({totalReviewCount} reviews)
                    </span>
                  </div>
                </div>

                {/* Stock Availability */}
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold">
                  {isLowStock ? (
                    <>
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      <span className="text-amber-700 tabular-nums">
                        Low Stock · Only {product.stockCount} remaining
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-[#0F9F8F]" />
                      <span className="text-[#0C7D70] tabular-nums">
                        In Stock · {product.stockCount} ready to ship
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#5C677D]">
                  {product.description}
                </p>

                <p className="mt-2 text-xs font-medium text-[#101827]">
                  {product.highlight}
                </p>

                {/* Specifications Grid */}
                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-y border-[#E5E8F0] py-4 text-xs">
                  <div>
                    <p className="text-[#5C677D]">Dimensions</p>
                    <p className="mt-0.5 font-semibold text-[#101827]">
                      {product.specs.dimensions}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5C677D]">Material</p>
                    <p className="mt-0.5 font-semibold text-[#101827]">
                      {product.specs.material}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5C677D]">Weight</p>
                    <p className="mt-0.5 font-semibold text-[#101827] tabular-nums">
                      {product.specs.weight}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5C677D]">Fulfilment</p>
                    <p className="mt-0.5 font-semibold text-[#101827]">
                      {product.specs.origin}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quantity, Add to Bag, and Wishlist */}
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-11 items-center rounded-lg border border-[#E5E8F0] bg-white">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-full w-10 items-center justify-center text-[#101827] hover:bg-[#F1F3F7]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[30px] text-center text-sm font-semibold text-[#101827] tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) => Math.min(product.stockCount, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-full w-10 items-center justify-center text-[#101827] hover:bg-[#F1F3F7]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#5B4CE8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4A3BD6]"
                  >
                    {justAdded ? (
                      <>
                        <Check className="h-4 w-4" />
                        Added to bag
                      </>
                    ) : (
                      `Add to bag · ${formatCurrency(product.price * qty, currency)}`
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={
                      isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
                    }
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isWishlisted
                        ? 'border-[#5B4CE8] bg-[#5B4CE8]/10 text-[#5B4CE8]'
                        : 'border-[#E5E8F0] bg-white text-[#101827] hover:border-[#101827]'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-[#5B4CE8]' : ''}`}
                    />
                  </button>
                </div>

                {/* Direct Owner Help: WhatsApp & Instagram */}
                <div className="rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-3">
                  <p className="text-[11px] font-semibold text-[#101827]">
                    Questions on how to buy or make payment?
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <a
                      href={buildWhatsAppUrl(
                        `Hello WorldNest Market! I'd like info on buying ${product.name} (${product.sku}) — ${qty}x at ${formatCurrency(
                          product.price * qty,
                          currency
                        )}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onTrackContact?.('WhatsApp', `Product enquiry: ${product.name}`)
                      }
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F9F8F] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0C8275]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Owner
                    </a>
                    <a
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onTrackContact?.('Instagram', `Product DM (${INSTAGRAM_HANDLE}): ${product.name}`)
                      }
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E5E8F0] bg-white px-3 text-xs font-semibold text-[#101827] transition-colors hover:border-[#5B4CE8] hover:text-[#5B4CE8]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Instagram DM
                    </a>
                  </div>
                  <p className="mt-1.5 text-[10px] text-[#5C677D] tabular-nums">
                    WhatsApp {WHATSAPP_DISPLAY} · IG {INSTAGRAM_HANDLE}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Reviews Section */}
          <div className="mt-10 border-t border-[#E5E8F0] pt-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#101827]">
                  Customer reviews
                </h3>
                <p className="mt-0.5 text-xs text-[#5C677D] tabular-nums">
                  {averageRating.toFixed(1)} out of 5 stars based on {totalReviewCount}{' '}
                  customer reviews
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isSignedIn) {
                    onRequireSignIn();
                  } else {
                    setShowReviewForm((prev) => !prev);
                  }
                }}
                className="h-9 rounded-lg border border-[#E5E8F0] bg-white px-4 text-xs font-semibold text-[#101827] transition-colors hover:border-[#101827]"
              >
                {showReviewForm
                  ? 'Cancel'
                  : isSignedIn
                  ? 'Write a review'
                  : 'Sign in to review'}
              </button>
            </div>

            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="mt-4 space-y-3 rounded-xl border border-[#E5E8F0] bg-[#F7F8FB] p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#101827]">Rating:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setReviewRating(num)}
                        aria-label={`Rate ${num} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            num <= reviewRating
                              ? 'fill-[#5B4CE8] text-[#5B4CE8]'
                              : 'text-[#CBD5E1]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Review headline"
                  className="w-full rounded-lg border border-[#E5E8F0] bg-white px-3.5 py-2 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                />
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how this item works in your daily routine..."
                  className="w-full resize-none rounded-lg border border-[#E5E8F0] bg-white px-3.5 py-2 text-sm text-[#101827] focus:border-[#5B4CE8] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="h-9 rounded-lg bg-[#5B4CE8] px-4 text-xs font-semibold text-white hover:bg-[#4A3BD6] disabled:opacity-60"
                  >
                    {submittingReview ? 'Publishing...' : 'Publish review'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {loadingReviews && combinedReviews.length === 0 ? (
                <p className="text-xs text-[#5C677D]">Loading reviews...</p>
              ) : (
                combinedReviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-xl border border-[#E5E8F0] bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < review.rating
                                ? 'fill-[#5B4CE8] text-[#5B4CE8]'
                                : 'text-[#E5E8F0]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#5C677D] tabular-nums">
                        {review.dateLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#101827]">
                      {review.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C677D]">
                      {review.comment}
                    </p>
                    <p className="mt-2.5 text-[11px] font-medium text-[#5C677D]">
                      {review.authorName}
                      {review.verifiedPurchase && ' · Verified Buyer'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Product Recommendations */}
          {recommendations.length > 0 && (
            <div className="mt-8 border-t border-[#E5E8F0] pt-7">
              <h3 className="text-lg font-bold text-[#101827]">
                Recommended for your routine
              </h3>
              <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
                {recommendations.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectProduct(rec)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#E5E8F0] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#5B4CE8]/50"
                  >
                    <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#F1F3F7] p-4">
                      <ProductIllustration
                        productId={rec.id}
                        className="h-16 w-16 transition-transform group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <p className="truncate text-xs font-bold text-[#101827] group-hover:text-[#5B4CE8]">
                        {rec.name}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#5C677D] tabular-nums">
                        {formatCurrency(rec.price, currency)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
