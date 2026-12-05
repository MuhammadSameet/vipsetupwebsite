import { useState } from 'react';
import { Clock, ExternalLink, MapPin, MessageSquarePlus, Star } from 'lucide-react';
import { api } from '../lib/api';
import type { Product, Review, UserProfile } from '../types';

interface ReviewsAndLocationProps {
  reviews: Review[];
  products: Product[];
  user: UserProfile | null;
  authToken: string | null;
  onReviewPosted: (review: Review) => void;
}

export function ReviewsAndLocation({
  reviews,
  products,
  user,
  authToken,
  onReviewPosted,
}: ReviewsAndLocationProps) {
  const [showForm, setShowForm] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [authorName, setAuthorName] = useState(user?.name || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '4.9';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitReview(
        {
          product_id: selectedProductId ? Number(selectedProductId) : null,
          author_name: user ? user.name : authorName,
          rating,
          comment,
        },
        authToken,
      );
      onReviewPosted(res.review);
      setComment('');
      setSelectedProductId('');
      setShowForm(false);
    } catch (err: any) {
      setError(err.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Verified Guest Reviews Section — Warm Cream & Crisp White */}
      <section
        id="reviews"
        className="bg-[#FFF8EC] text-[#1C1513] py-14 sm:py-20 lg:py-24 border-t border-[#F0DCD6]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-[#EED9C4]">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#C6231D]">
                Verified Karachi Diners
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mt-2 text-[#1C1513]">
                Loved Across Bahadurabad &amp; Beyond
              </h2>
              <div className="vip-heading-bar" aria-hidden="true" />
              <p className="mt-3 sm:mt-4 text-sm sm:text-[15px] text-[#5F4F47]">
                Real impressions from Karachi guests on crunch, spice balance, generous toppings,
                and hot delivery.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 shrink-0">
              <div className="flex items-center gap-3 bg-white border border-[#F0DCD6] rounded-xl px-4 py-3">
                <span className="font-display text-3xl font-bold text-[#C6231D] tabular-nums">
                  {avgRating}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-[#FFB412] text-[#FFB412]" />
                    ))}
                  </div>
                  <p className="text-xs text-[#6B5B53] mt-0.5 font-mono tabular-nums">
                    {reviews.length} guest reviews
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#C6231D] hover:bg-[#A61B16] text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-sm"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{showForm ? 'Close Form' : 'Write a Review'}</span>
              </button>
            </div>
          </div>

          {/* Inline Review Composer */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="mt-8 bg-white border border-[#F0DCD6] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-5 shadow-sm"
            >
              <div className="md:col-span-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5F4F47] mb-1">
                    Dish Reviewed (Optional)
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#EBD6CE] rounded-lg text-sm focus:border-[#C6231D] focus:outline-none"
                  >
                    <option value="">General VIP Setup Experience</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!user && (
                  <div>
                    <label className="block text-xs font-semibold text-[#5F4F47] mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#EBD6CE] rounded-lg text-sm focus:border-[#C6231D] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-[#5F4F47] mb-1">Rating</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRating(s)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            s <= rating ? 'fill-[#FFB412] text-[#FFB412]' : 'text-[#E3D3C8]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col justify-between gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5F4F47] mb-1">
                    Your Experience *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts on our Zingro burgers, stone-fired pizzas, or loaded fries..."
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#EBD6CE] rounded-lg text-sm focus:border-[#C6231D] focus:outline-none resize-none"
                  />
                </div>
                {error && <p className="text-xs text-[#C6231D] font-semibold">{error}</p>}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-[#C6231D] hover:bg-[#A61B16] text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Publishing...' : 'Submit Review'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Reviews Grid */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.slice(0, 6).map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#F0DCD6] rounded-xl p-6 flex flex-col justify-between gap-5 shadow-[0_6px_20px_rgba(198,35,29,0.04)]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'fill-[#FFB412] text-[#FFB412]' : 'text-[#E3D3C8]'
                          }`}
                        />
                      ))}
                    </div>
                    {rev.product_name && (
                      <span className="text-[11px] font-bold text-[#C6231D] truncate max-w-[175px]">
                        {rev.product_name}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#3B2E2A] leading-relaxed">“{rev.comment}”</p>
                </div>

                <div className="pt-4 border-t border-[#F7EAE4]">
                  <p className="text-sm font-bold text-[#1C1513]">{rev.author_name}</p>
                  <p className="text-xs text-[#7D6C63] mt-0.5">{rev.author_title}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Visit VIP Setup — Iconic VIP Crimson Red & Marigold Gold Section echoing menu.png */}
      <section
        id="location"
        className="relative bg-[#B51D18] text-white py-14 sm:py-20 lg:py-24 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6 sm:space-y-8">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#FFB412]">
                Visit Our Kitchen
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2 text-white">
                VIP Setup — Bahadurabad, Karachi
              </h2>
              <p className="mt-4 text-sm text-[#FFEBE6] leading-relaxed">
                Visit our flagship Bahadurabad restaurant for piping hot dine-in &amp; takeaway,
                order directly here with live kitchen tracking, or find our official store on
                Foodpanda.
              </p>
            </div>

            <div className="space-y-4 border-t border-white/20 pt-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#FFB412] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-white">Bahadurabad Flagship Branch</p>
                  <p className="text-[#FFE2DC] mt-0.5">Bahadurabad, Karachi, Sindh, Pakistan</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#FFB412] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-white">Daily Kitchen Hours</p>
                  <p className="text-[#FFE2DC] mt-0.5">
                    Monday – Sunday · 1:00 PM – 3:00 AM (Late Night Delivery)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="https://maps.app.goo.gl/94ai4C7EPyEGjuv37"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#FFB412] hover:bg-[#F2A600] text-[#1C1513] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shadow-sm"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://www.foodpanda.pk/restaurant/bbx1/vip-setup-bbx1"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 border border-white/30 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
              >
                <span>VIP Setup on Foodpanda</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border-2 border-[#FFB412]/70 bg-white shadow-xl">
            <iframe
              title="VIP Setup Bahadurabad Karachi Map"
              src="https://www.google.com/maps?q=VIP+Setup+Bahadurabad+Karachi&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[280px] sm:min-h-[360px] border-0"
            />
          </div>
        </div>
      </section>

      {/* Clean VIP Crimson Footer */}
      <footer className="bg-[#8E1410] text-[#FFE2DC] border-t border-white/15 py-8 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold text-white">
              VIP <span className="text-[#FFB412]">SETUP</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Bahadurabad, Karachi</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 font-medium">
            <a href="#menu" className="hover:text-[#FFB412] transition-colors">
              Menu
            </a>
            <a href="#reviews" className="hover:text-[#FFB412] transition-colors">
              Reviews
            </a>
            <a
              href="https://www.foodpanda.pk/restaurant/bbx1/vip-setup-bbx1"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#FFB412] transition-colors"
            >
              Foodpanda
            </a>
            <a
              href="https://maps.app.goo.gl/94ai4C7EPyEGjuv37"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#FFB412] transition-colors"
            >
              Directions
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
