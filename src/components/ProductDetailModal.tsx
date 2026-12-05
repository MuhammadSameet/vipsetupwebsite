import { useEffect, useState } from 'react';
import { Box, Check, Minus, Plus, Star, X } from 'lucide-react';
import { EXTRA_TOPPINGS, formatPKR } from '../data/menuCatalog';
import { api } from '../lib/api';
import type { PizzaSize, Product, Review, SelectedTopping, UserProfile } from '../types';
import type { CulinaryModelKey } from '../three/foodModels';

interface ProductDetailModalProps {
  product: Product | null;
  user: UserProfile | null;
  authToken: string | null;
  onClose: () => void;
  onAddToCart: (payload: {
    product: Product;
    size: PizzaSize | null;
    toppings: SelectedTopping[];
    quantity: number;
  }) => void;
  onInspectIn3D: (model: CulinaryModelKey) => void;
  onReviewPosted: (review: Review) => void;
}

export function ProductDetailModal({
  product,
  user,
  authToken,
  onClose,
  onAddToCart,
  onInspectIn3D,
  onReviewPosted,
}: ProductDetailModalProps) {
  const [size, setSize] = useState<PizzaSize>('Medium');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // New per-product review form
  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    if (!product) return;
    setSize('Medium');
    setSelectedToppings([]);
    setQuantity(1);
    setReviewError('');
    setReviewSuccess('');
    setComment('');
    setRating(5);
    setAuthorName(user?.name || '');

    let cancelled = false;
    setLoadingReviews(true);
    api
      .getReviews(product.id)
      .then((res) => {
        if (!cancelled) setReviews(res.reviews);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product, user?.name]);

  if (!product) return null;

  const isPizza = Boolean(product.sizes);
  const basePrice = isPizza && product.sizes ? product.sizes[size] : product.price;
  const activeToppings: SelectedTopping[] = isPizza
    ? EXTRA_TOPPINGS.filter((t) => selectedToppings.includes(t.id)).map((t) => ({
        id: t.id,
        name: t.name,
        price: t.prices[size],
      }))
    : [];
  const toppingsTotal = activeToppings.reduce((sum, t) => sum + t.price, 0);
  const unitPrice = basePrice + toppingsTotal;
  const lineTotal = unitPrice * quantity;
  const soldOut = !product.is_available || product.stock <= 0;

  function toggleTopping(id: string) {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const res = await api.submitReview(
        {
          product_id: product.id,
          author_name: user ? user.name : authorName,
          rating,
          comment,
        },
        authToken,
      );
      setReviews((prev) => [res.review, ...prev]);
      onReviewPosted(res.review);
      setComment('');
      setReviewSuccess('Thank you — your review is now live on this dish.');
    } catch (err: any) {
      setReviewError(err.message || 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDF9] text-[#1C1513] w-full max-w-5xl max-h-[94dvh] rounded-2xl overflow-hidden border border-[#F0DCD6] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-white border-b border-[#F0DCD6] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#6B5B53]">
            <span className="uppercase tracking-[0.12em] font-bold text-[#C6231D]">
              {product.category}
            </span>
            {product.spice_level !== 'None' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{product.spice_level} Spice</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="p-2 rounded-lg hover:bg-[#FFF4E0] text-[#1C1513] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-8 sm:space-y-10">
          {/* Split Gallery + Contiguous Purchase Module */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Image Column */}
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#181412] border border-[#E8E0D5]">
                <img
                  src={product.image_url}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {product.model_3d !== 'none' && (
                <button
                  type="button"
                  onClick={() => {
                    onInspectIn3D(product.model_3d as CulinaryModelKey);
                    onClose();
                  }}
                  className="w-full py-3 px-4 bg-[#171311] hover:bg-[#2A231F] text-[#FAF6F0] text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Box className="w-4 h-4 text-[#FFB612]" />
                  <span>View {product.name} Hero Spotlight</span>
                </button>
              )}
            </div>

            {/* Purchase Module */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#6E6259]">
                  <Star className="w-4 h-4 fill-[#FFB612] text-[#FFB612]" />
                  <span className="font-mono tabular-nums font-semibold text-[#171311]">
                    {product.avg_rating.toFixed(1)}
                  </span>
                  <span>({reviews.length || product.review_count} verified reviews)</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171311] mt-2">
                  {product.name}
                </h2>
                <p className="mt-2.5 sm:mt-3 text-sm text-[#5C5149] leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Pizza Size Selector */}
              {isPizza && product.sizes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6259] mb-2.5">
                    Select Pizza Size
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Small', 'Medium', 'Large'] as PizzaSize[]).map((sz) => {
                      const active = size === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSize(sz)}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#171311] text-white border-[#171311]'
                              : 'bg-white text-[#171311] border-[#E2D8CB] hover:border-[#171311]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{sz}</div>
                          <div
                            className={`font-mono tabular-nums text-xs mt-1 ${
                              active ? 'text-[#FFB612]' : 'text-[#6E6259]'
                            }`}
                          >
                            {formatPKR(product.sizes![sz])}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Extra Toppings Matrix (Exact Prices from menu.png) */}
              {isPizza && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6259] mb-2.5">
                    Extra Toppings ({size} Pricing)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {EXTRA_TOPPINGS.map((top) => {
                      const checked = selectedToppings.includes(top.id);
                      return (
                        <button
                          key={top.id}
                          type="button"
                          onClick={() => toggleTopping(top.id)}
                          className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between text-xs transition-colors cursor-pointer ${
                            checked
                              ? 'bg-[#C4241E]/8 border-[#C4241E] text-[#171311]'
                              : 'bg-white border-[#E2D8CB] text-[#4E443D] hover:border-[#B9ACA0]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                checked
                                  ? 'bg-[#C4241E] border-[#C4241E] text-white'
                                  : 'border-[#CFC5B8]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            {top.name}
                          </span>
                          <span className="font-mono tabular-nums text-[#6E6259]">
                            +{formatPKR(top.prices[size])}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Primary Add CTA */}
              <div className="pt-4 border-t border-[#E8E0D5] flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center bg-white border border-[#E2D8CB] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-3 hover:bg-[#F5EFE6] text-[#171311] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                    aria-label="Increase quantity"
                    className="p-3 hover:bg-[#F5EFE6] text-[#171311] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={soldOut}
                  onClick={() => {
                    onAddToCart({
                      product,
                      size: isPizza ? size : null,
                      toppings: activeToppings,
                      quantity,
                    });
                    onClose();
                  }}
                  className="flex-1 py-3.5 px-6 bg-[#C4241E] hover:bg-[#A61C17] disabled:bg-[#CFC7BE] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-between gap-4 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{soldOut ? 'Currently Sold Out' : 'Add to Order Bag'}</span>
                  <span className="font-mono tabular-nums">{formatPKR(lineTotal)}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Per-Product Reviews Section */}
          <div className="pt-8 border-t border-[#E8E0D5] grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-2xl font-semibold text-[#171311]">
                Guest Reviews for {product.name}
              </h3>

              {loadingReviews ? (
                <p className="text-sm text-[#6E6259]">Loading dish reviews...</p>
              ) : reviews.length === 0 ? (
                <p className="text-sm text-[#6E6259]">
                  No reviews on this dish yet — be the first diner to share your tasting notes.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#171311]">{rev.author_name}</p>
                          <p className="text-xs text-[#7D7066]">{rev.author_title}</p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-[#FFB612] text-[#FFB612]'
                                  : 'text-[#DCD3C8]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-[#4A4039] leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Write a Review for this Product */}
            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 bg-white border border-[#E8E0D5] rounded-xl p-6 space-y-4 self-start"
            >
              <h4 className="font-display text-lg font-semibold text-[#171311]">
                Rate This Dish
              </h4>

              <div>
                <p className="text-xs font-medium text-[#6E6259] mb-1.5">Your Rating</p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating ? 'fill-[#FFB612] text-[#FFB612]' : 'text-[#DCD3C8]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {!user && (
                <div>
                  <label className="block text-xs font-medium text-[#6E6259] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Usman Tariq"
                    className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#6E6259] mb-1">
                  Tasting Notes
                </label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share crunch, spice balance, portion size, or delivery speed..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none resize-none"
                />
              </div>

              {reviewError && <p className="text-xs text-[#C4241E] font-medium">{reviewError}</p>}
              {reviewSuccess && (
                <p className="text-xs text-emerald-700 font-medium">{reviewSuccess}</p>
              )}

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 px-4 bg-[#171311] hover:bg-[#C4241E] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {submittingReview ? 'Publishing Review...' : 'Publish Dish Review'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
