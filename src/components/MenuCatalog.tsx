import { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Star, X } from 'lucide-react';
import { CATEGORIES, EXTRA_TOPPINGS, formatPKR, STUDIO_IMAGES } from '../data/menuCatalog';
import type { Product, ProductCategory } from '../types';

interface MenuCatalogProps {
  products: Product[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating';

export function MenuCatalog({
  products,
  loading,
  onSelectProduct,
  onQuickAdd,
}: MenuCatalogProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | ProductCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [menuCardOpen, setMenuCardOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return b.avg_rating - a.avg_rating || b.review_count - a.review_count;
      return Number(b.featured) - Number(a.featured) || a.id - b.id;
    });
  }, [products, search, activeCategory, sortBy]);

  return (
    <section id="menu" className="bg-[#FFFDF9] text-[#1C1513] py-14 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* VIP Setup Editorial Menu Header matching menu.png */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 pb-8 sm:pb-10 border-b border-[#F0DCD6]">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#C6231D]">
              VIP Setup · Official Menu
            </p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#1C1513] mt-2">
              Appetizers, Zingro Burgers &amp; Stone-Fired Pizzas
            </h2>
            <div className="vip-heading-bar" aria-hidden="true" />
            <p className="mt-3 sm:mt-4 text-sm sm:text-[15px] text-[#5F4F47] leading-relaxed">
              Every item prepared hot to order from our Bahadurabad kitchen with exact PKR pricing,
              customizable Small, Medium, and Large pizzas, and verified guest reviews on each dish.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMenuCardOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#1C1513] bg-[#FFB412] hover:bg-[#F2A600] rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-sm"
            >
              <BookOpen className="w-4 h-4 text-[#1C1513]" />
              <span>View Official Menu Card</span>
            </button>
          </div>
        </div>

        {/* Search, Category Filter Bar & Sort */}
        <div className="mt-6 sm:mt-8 flex flex-col gap-4 sm:gap-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-4 h-4 text-[#8C766D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Zingro Burger, Sriracha Pizza, Loaded Fries..."
                aria-label="Search menu items"
                className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#EBD6CE] focus:border-[#C6231D] focus:outline-none rounded-lg text-sm text-[#1C1513] placeholder:text-[#9C8980]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B5B53] hover:text-[#C6231D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className="text-xs text-[#6B5B53] font-mono tabular-nums whitespace-nowrap">
                {filtered.length} items
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort dishes"
                className="px-3.5 py-2.5 bg-white border border-[#EBD6CE] rounded-lg text-xs font-semibold text-[#1C1513] focus:border-[#C6231D] focus:outline-none cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {/* Signature VIP Crimson & Gold Category Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
            {(['All', ...CATEGORIES] as const).map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#C6231D] text-white shadow-sm'
                      : 'bg-white text-[#4A3B35] border border-[#F0DCD6] hover:border-[#FFB412] hover:bg-[#FFF7E8]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid — Crisp, Clean Luxury Cards (No Stock Clutter / No 3D Badge Clutter) */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#F0DCD6] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#FFF4E0]" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-28 bg-[#F5E7DF] rounded" />
                  <div className="h-5 w-48 bg-[#F5E7DF] rounded" />
                  <div className="h-10 w-full bg-[#F5E7DF] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-12 bg-white border border-[#F0DCD6] rounded-xl p-12 text-center">
            <p className="font-display text-2xl text-[#1C1513]">No dishes matched your filter</p>
            <p className="text-sm text-[#6B5B53] mt-2">
              Clear your search term or browse all VIP Setup categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveCategory('All');
              }}
              className="mt-5 px-5 py-2.5 bg-[#C6231D] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Reset Menu Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((product) => {
              const soldOut = !product.is_available || product.stock <= 0;
              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group bg-white border border-[#F0DCD6] hover:border-[#C6231D]/50 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(198,35,29,0.08)] cursor-pointer"
                >
                  {/* 4:3 Studio Culinary Photography */}
                  <div className="relative aspect-[4/3] w-full bg-[#FFF7E8] overflow-hidden">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {soldOut && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <span className="text-xs font-bold tracking-widest uppercase text-white">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body — Pure Editorial Hierarchy */}
                  <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B5B53]">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="uppercase tracking-[0.08em] font-bold text-[#C6231D]">
                            {product.category}
                          </span>
                          {product.badge && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1C1513] font-semibold">{product.badge}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums text-[#1C1513] font-medium">
                          <Star className="w-3.5 h-3.5 fill-[#FFB412] text-[#FFB412]" />
                          <span>{product.avg_rating.toFixed(1)}</span>
                          <span className="text-[#8F7C72]">({product.review_count})</span>
                        </div>
                      </div>

                      <h3 className="mt-2 font-display text-xl font-bold text-[#1C1513] leading-snug group-hover:text-[#C6231D] transition-colors">
                        {product.name}
                      </h3>

                      <p className="mt-2 text-sm text-[#5F4F47] leading-relaxed line-clamp-2">
                        {product.description}
                      </p>

                      {product.sizes && (
                        <div className="mt-3 flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#5F4F47]">
                          <span>S {formatPKR(product.sizes.Small)}</span>
                          <span aria-hidden="true" className="text-[#FFB412]">·</span>
                          <span>M {formatPKR(product.sizes.Medium)}</span>
                          <span aria-hidden="true" className="text-[#FFB412]">·</span>
                          <span>L {formatPKR(product.sizes.Large)}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#F7EAE4] flex items-center justify-between gap-3">
                      <p className="font-mono tabular-nums text-base font-bold text-[#1C1513]">
                        {product.sizes
                          ? `${formatPKR(product.sizes.Small)}/=`
                          : `${formatPKR(product.price)}/=`}
                      </p>

                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (product.sizes) {
                            onSelectProduct(product);
                          } else {
                            onQuickAdd(product);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C6231D] hover:bg-[#A61B16] disabled:bg-[#D8CCC6] text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{product.sizes ? 'Customize' : 'Add to Bag'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Signature Extra Toppings Pricing Band inspired directly by menu.png */}
        <div className="mt-16 bg-white border-2 border-[#FFB412] rounded-2xl overflow-hidden shadow-[0_8px_28px_rgba(255,180,18,0.12)]">
          <div className="bg-[#FFB412] px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#1C1513]">
              Extra Pizza Toppings Matrix
            </h3>
            <span className="text-xs font-semibold text-[#1C1513]">
              Available when customizing any Classic or Premium Pizza
            </span>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {(['Small', 'Medium', 'Large'] as const).map((sz) => (
              <div
                key={sz}
                className="rounded-xl overflow-hidden border border-[#F0DCD6] flex flex-col"
              >
                <div className="bg-[#C6231D] text-white px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-between">
                  <span>{sz} Pizza</span>
                  <span className="text-[#FFB412]">PKR</span>
                </div>
                <div className="bg-[#FFFDF9] p-4 divide-y divide-[#F5E7DF] text-xs">
                  {EXTRA_TOPPINGS.map((top) => (
                    <div key={top.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-[#3B2E2A]">{top.name}</span>
                      <span className="font-mono tabular-nums font-bold text-[#C6231D]">
                        +{formatPKR(top.prices[sz])}/=
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Official Attached Menu Reference Lightbox */}
      {menuCardOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setMenuCardOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-[#F0DCD6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#F0DCD6] flex items-center justify-between bg-[#FFFDF9]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#C6231D]">
                  VIP Setup — Official Bahadurabad Menu Card
                </h3>
                <p className="text-xs text-[#6B5B53]">
                  Every dish and extra topping price matches our official menu card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuCardOpen(false)}
                aria-label="Close menu sheet"
                className="p-2 rounded-lg hover:bg-[#FFF4E0] text-[#1C1513] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex justify-center bg-[#FFF8EC]">
              <img
                src={STUDIO_IMAGES.officialMenu}
                alt="VIP Setup Official Menu"
                referrerPolicy="no-referrer"
                className="max-w-full h-auto rounded-lg shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
