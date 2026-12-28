import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Eye,
  Gift,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  CATEGORY_TABS,
  formatCurrency,
  getCategoryMeta,
  getTopBrands,
  selectFeaturedNewArrivals,
  selectNewArrivals,
  selectPopularRightNow,
} from '../utils/catalog';
import { ProductCard } from './ProductCard';

const USFANS_COUPON_URL = 'https://www.usfans.com/register?ref=USHOP';
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPOTLIGHT_ROTATION_MS = 1500;

const POPULAR_FILTER_TABS: Array<{ id: CategoryTabId | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'tops-hoodies', label: 'Tops & Hoodies' },
  { id: 'bottoms-denim', label: 'Bottoms' },
  { id: 'accessories', label: 'Accessories' },
];

interface HomeViewProps {
  products: ProductItem[];
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onOpenNewArrivals: () => void;
  onOpenDictionary: () => void;
  onQuickSearch: (query: string) => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  onSelectCategoryTab,
  onOpenNewArrivals,
  onOpenDictionary,
  onQuickSearch,
  onQuickView,
  onOpenQcVault,
}) => {
  const [popularCategory, setPopularCategory] = useState<CategoryTabId | 'all'>('all');
  const [selectedNewCategory, setSelectedNewCategory] = useState<CategoryTabId | 'all'>('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  const popularShowcase = useMemo(
    () => selectPopularRightNow(products, { category: popularCategory, limit: 12 }),
    [products, popularCategory]
  );

  const spotlightPool = useMemo(
    () => popularShowcase.slice(0, Math.min(8, popularShowcase.length)),
    [popularShowcase]
  );

  const gridPopularPieces = useMemo(
    () =>
      popularShowcase.length >= 12
        ? popularShowcase.slice(8, 12)
        : popularShowcase.slice(1, 5),
    [popularShowcase]
  );

  const safeSpotlightIndex =
    spotlightPool.length > 0 ? spotlightIndex % spotlightPool.length : 0;
  const leadPopularPiece = spotlightPool[safeSpotlightIndex] ?? null;

  // Reset rotation index whenever category filter changes
  useEffect(() => {
    setSpotlightIndex(0);
  }, [popularCategory]);

  // Preload rotating spotlight images so every 1.5s swap is instant and flicker-free
  useEffect(() => {
    if (typeof window === 'undefined') return;
    for (const piece of spotlightPool) {
      if (piece.imageUrl) {
        const img = new window.Image();
        img.referrerPolicy = 'no-referrer';
        img.src = piece.imageUrl;
      }
    }
  }, [spotlightPool]);

  // Auto-advance the opening showcase piece every 1.5 seconds (pauses on hover/focus)
  useEffect(() => {
    if (spotlightPool.length <= 1 || spotlightPaused) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightPool.length);
    }, SPOTLIGHT_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [spotlightPool.length, spotlightPaused]);

  const newArrivals = useMemo(() => selectNewArrivals(products), [products]);

  const newArrivalCategories = useMemo(() => {
    const counts: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const item of newArrivals) {
      counts[item.category] += 1;
    }
    return CATEGORY_TABS.filter((tab) => counts[tab.id] > 0).map((tab) => ({
      id: tab.id,
      label: tab.label,
      count: counts[tab.id],
    }));
  }, [newArrivals]);

  const featuredNewArrivals = useMemo(
    () =>
      selectFeaturedNewArrivals(products, {
        category: selectedNewCategory,
        limit: 8,
      }),
    [products, selectedNewCategory]
  );

  const categoryShowcase = useMemo(() => {
    const counts: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const p of products) {
      counts[p.category] += 1;
    }

    const preferredByCat: Record<CategoryTabId, (p: ProductItem) => boolean> = {
      'tops-hoodies': (p) => /Supreme|Balenciaga|Stüssy|Hoodie/i.test(p.name),
      'bottoms-denim': (p) => /Chrome Hearts|Acne|Denim|Jean/i.test(p.name),
      outerwear: (p) => /Nuptse|Moncler|Arc'teryx|Puffer/i.test(p.name),
      footwear: (p) => /Margiela|Jordan 4|Dunk/i.test(p.name),
      accessories: (p) => /Dior|LV|Louis Vuitton|Chrome Hearts|Bag|Cap/i.test(p.name),
      furniture: (p) => /WET GRASS|KEEP OFF|Takashi Murakami/i.test(p.name),
    };

    return CATEGORY_TABS.map((tab) => {
      const inCat = products.filter(
        (p) => p.category === tab.id && p.imageUrl?.includes('image.goat.com')
      );
      const cover = inCat.find(preferredByCat[tab.id]) ?? inCat[0] ?? null;
      return {
        ...tab,
        count: counts[tab.id],
        coverImage: cover?.imageUrl ?? '',
        coverAlt: cover?.name ?? tab.label,
      };
    });
  }, [products]);

  const marqueeBrands = useMemo(() => {
    const top = getTopBrands(products, 18).map((b) => b.brand);
    return top.length > 0
      ? top
      : [
          'Jordan',
          'Nike',
          'Maison Margiela',
          'Balenciaga',
          'Supreme',
          'Ralph Lauren',
          'Chrome Hearts',
          'Stone Island',
          'The North Face',
          'Moncler',
          'ASICS',
          'New Balance',
        ];
  }, [products]);

  return (
    <div className="space-y-10 sm:space-y-14 pb-6">
      {/* 1. OPENING POPULAR SHOWCASE SCREEN — AUTO-ROTATES EVERY 1.5s */}
      <section
        aria-labelledby="popular-now-heading"
        data-testid="home-popular-showcase"
        className="space-y-5"
      >
        {/* Clean Header + Unclipped Category Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1
              id="popular-now-heading"
              className="font-display text-2xl sm:text-3xl lg:text-[34px] font-semibold text-white tracking-[-0.025em] leading-none"
            >
              Most Popular Right Now
            </h1>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
              2026 Season · Sneakers, Outerwear &amp; Apparel
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter popular showcase by category"
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 shrink-0"
          >
            {POPULAR_FILTER_TABS.map((tab) => {
              const isActive = popularCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setPopularCategory(tab.id)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-2 text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-[#0A0A0D] text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Opening Screen: Auto-Rotating Spotlight (1.5s) + 4 Separated Popular Pieces */}
        {leadPopularPiece && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
            {/* Left Dominant Auto-Rotating Stage */}
            <article
              data-testid="popular-lead-card"
              data-spotlight-index={safeSpotlightIndex}
              data-spotlight-id={leadPopularPiece.id}
              onMouseEnter={() => setSpotlightPaused(true)}
              onMouseLeave={() => setSpotlightPaused(false)}
              onFocus={() => setSpotlightPaused(true)}
              onBlur={() => setSpotlightPaused(false)}
              className="lg:col-span-5 rounded-3xl bg-[#EFEFEB] border border-[#222228] p-5 sm:p-7 flex flex-col justify-between min-h-[380px] lg:min-h-[540px]"
            >
              <div className="space-y-3">
                {/* Interactive thin segment indicators showing live rotation */}
                {spotlightPool.length > 1 && (
                  <div
                    role="tablist"
                    aria-label="Featured popular pieces"
                    className="grid gap-1.5"
                    style={{
                      gridTemplateColumns: `repeat(${spotlightPool.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {spotlightPool.map((item, idx) => {
                      const active = idx === safeSpotlightIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Show trending piece ${idx + 1}: ${item.name}`}
                          onClick={() => setSpotlightIndex(idx)}
                          className="h-3 flex items-center cursor-pointer focus:outline-none group"
                        >
                          <span
                            className={`block w-full h-[3px] rounded-full transition-colors duration-200 ${
                              active
                                ? 'bg-black'
                                : 'bg-black/15 group-hover:bg-black/40'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#52525B] tabular-nums">
                      #0{safeSpotlightIndex + 1} / 0{spotlightPool.length} ·{' '}
                      {getCategoryMeta(leadPopularPiece.category).label}
                    </p>
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-black mt-1 truncate">
                      {leadPopularPiece.brand}
                    </p>
                  </div>

                  <span className="font-mono text-xl sm:text-2xl font-bold text-black tabular-nums shrink-0">
                    {formatCurrency(leadPopularPiece.price)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onQuickView(leadPopularPiece)}
                aria-label={`Quick view ${leadPopularPiece.name}`}
                className="relative flex-1 flex items-center justify-center my-4 min-h-[200px] sm:min-h-[260px] group cursor-pointer focus:outline-none"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={leadPopularPiece.id}
                    src={leadPopularPiece.imageUrl}
                    alt={leadPopularPiece.name}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="max-h-[210px] sm:max-h-[280px] max-w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                  />
                </AnimatePresence>
              </button>

              <div className="space-y-4 pt-4 border-t border-black/12">
                <button
                  type="button"
                  onClick={() => onQuickView(leadPopularPiece)}
                  className="text-left group cursor-pointer w-full min-h-[56px] flex items-end"
                >
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-black group-hover:underline leading-snug tracking-[-0.02em] line-clamp-2">
                    {leadPopularPiece.name}
                  </h2>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickView(leadPopularPiece)}
                      className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-black bg-white hover:bg-black hover:text-white border border-black/20 hover:border-black transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQcVault(leadPopularPiece)}
                      className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-black bg-transparent hover:bg-black hover:text-white border border-black/30 hover:border-black transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>QC</span>
                    </button>
                  </div>

                  <a
                    href={leadPopularPiece.usfansUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-[#1F1F24] transition-colors whitespace-nowrap"
                  >
                    <span>Buy on USFans</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>

            {/* Right 2×2 Spaced Popular Showcase Cards (#02 – #05) */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-4 sm:gap-5">
              {gridPopularPieces.map((piece, idx) => (
                <article
                  key={piece.id}
                  data-testid="popular-grid-card"
                  className="group flex flex-col rounded-2xl bg-[#0A0A0D] hover:bg-[#111116] border border-[#1E1E24] hover:border-white/35 p-3 sm:p-4 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5 text-[10.5px] font-mono">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="text-[#71717A] tabular-nums shrink-0">0{idx + 1}</span>
                      <span className="font-semibold uppercase tracking-[0.06em] text-white truncate">
                        {piece.brand}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectCategoryTab(piece.category)}
                      className="text-[#71717A] hover:text-white transition-colors truncate cursor-pointer hidden sm:inline"
                    >
                      {getCategoryMeta(piece.category).label}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onQuickView(piece)}
                    aria-label={`Quick view ${piece.name}`}
                    className="relative aspect-[4/3] w-full rounded-xl bg-[#EFEFEB] p-4 sm:p-5 flex items-center justify-center overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <img
                      src={piece.imageUrl}
                      alt={piece.name}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-200 ease-out group-hover:scale-106"
                    />
                  </button>

                  <div className="pt-3 flex-1 flex flex-col justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onQuickView(piece)}
                      className="text-left focus:outline-none cursor-pointer"
                    >
                      <h3 className="text-[12.5px] sm:text-[13.5px] font-semibold text-[#F5F5F2] leading-[1.35] line-clamp-2 group-hover:text-white transition-colors">
                        {piece.name}
                      </h3>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1A1A20]">
                      <span className="font-mono text-sm sm:text-[15px] font-semibold text-white tabular-nums">
                        {formatCurrency(piece.price)}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenQcVault(piece)}
                          aria-label={`Open QC photos for ${piece.name}`}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#141418] hover:bg-white text-[#D4D4D8] hover:text-black border border-[#24242C] hover:border-white text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                        >
                          QC
                        </button>
                        <a
                          href={piece.usfansUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buy ${piece.name} on USFANS`}
                          className="min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg bg-white hover:bg-[#E4E4E7] text-black text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Buy</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. PURE FLAT ROUNDED 500€ USFANS COUPON BLOCK — DIRECTLY UNDERNEATH THE OPENING SCREEN */}
      <section
        data-testid="coupon-banner"
        className="rounded-3xl bg-[#0A0A0D] text-white border border-[#222228]"
      >
        <div className="p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-3.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white">
              <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Exclusive USFans Welcome Offer</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <del className="font-mono text-2xl sm:text-4xl lg:text-5xl font-semibold text-[#52525B] decoration-[#EF4444] decoration-4">
                350
              </del>
              <span className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-[-0.03em] text-white leading-none">
                500€
              </span>
              <span className="font-display text-2xl sm:text-3xl lg:text-4xl font-medium text-[#D4D4D8] tracking-[-0.02em] leading-tight">
                in Shipping Coupons
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#D4D4D8] font-medium leading-snug">
              <a
                href={USFANS_COUPON_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white underline decoration-white decoration-2 underline-offset-4 hover:text-[#D4D4D8] transition-colors"
              >
                click here
              </a>{' '}
              for coupons of{' '}
              <del className="font-mono text-[#71717A] decoration-[#EF4444] decoration-2 mx-1">
                350
              </del>{' '}
              <strong className="font-mono text-white font-semibold">500€</strong>
            </p>

            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-xl">
              Register through our invite link to unlock the full 500€ USFans shipping coupon bundle.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2.5 shrink-0">
            <a
              href={USFANS_COUPON_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[50px] rounded-xl inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-xs sm:text-sm font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
            >
              <span>Join USFans &amp; Claim 500€</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <span className="text-[11px] font-mono text-[#71717A] lg:text-right">
              Free registration · Instant coupon bundle
            </span>
          </div>
        </div>
      </section>

      {/* 3. GENEROUSLY SEPARATED ROUNDED NEW ARRIVALS GRID */}
      <section
        aria-labelledby="new-arrivals-heading"
        data-testid="home-new-arrivals-section"
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#1F1F24] pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
              01. Fresh Additions
            </p>
            <h2
              id="new-arrivals-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.025em] mt-1"
            >
              New Arrivals
            </h2>
          </div>

          <button
            type="button"
            data-testid="home-view-all-new-arrivals"
            onClick={onOpenNewArrivals}
            className="min-h-[38px] inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#D4D4D8] hover:text-white transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <span>View all {newArrivals.length.toLocaleString()} new pieces</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Rounded Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter new arrivals by category"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedNewCategory === 'all'}
            onClick={() => setSelectedNewCategory('all')}
            className={`min-h-[38px] rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 cursor-pointer ${
              selectedNewCategory === 'all'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-[#0A0A0D] text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
            }`}
          >
            <span>All New</span>
            <span
              className={`font-mono text-[10.5px] tabular-nums ${
                selectedNewCategory === 'all' ? 'text-black/65' : 'text-[#71717A]'
              }`}
            >
              {newArrivals.length.toLocaleString()}
            </span>
          </button>

          {newArrivalCategories.map((cat) => {
            const isActive = selectedNewCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedNewCategory(cat.id)}
                className={`min-h-[38px] rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-[#0A0A0D] text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    isActive ? 'text-black/65' : 'text-[#71717A]'
                  }`}
                >
                  {cat.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Generously Spaced Rounded Product Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
          {featuredNewArrivals.map((item, idx) => (
            <ProductCard
              key={item.id}
              item={item}
              index={idx}
              showCategory
              testId="new-arrival-product-card"
              onQuickView={onQuickView}
              onOpenQcVault={onOpenQcVault}
              onSelectCategory={onSelectCategoryTab}
            />
          ))}
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onOpenNewArrivals}
            className="min-h-[44px] rounded-xl inline-flex items-center justify-center gap-2 px-7 py-2.5 text-xs sm:text-[13px] font-semibold text-white bg-[#0A0A0D] hover:bg-white hover:text-black border border-[#2A2A32] hover:border-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Explore all {newArrivals.length.toLocaleString()} New Arrivals</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 4. ROUNDED BRAND TICKER & SEPARATED DEPARTMENT DIRECTORY */}
      <section aria-labelledby="categories-heading" className="space-y-6">
        {/* Flat Monochrome Rounded Brand Marquee */}
        <div
          aria-label="Popular brands"
          className="overflow-hidden rounded-2xl border border-[#1F1F26] py-3.5 px-2 bg-[#08080A]"
        >
          <div className="animate-marquee flex items-center gap-2.5">
            {[...marqueeBrands, ...marqueeBrands].map((brand, idx) => (
              <button
                key={`${brand}-${idx}`}
                type="button"
                onClick={() => onQuickSearch(brand)}
                className="min-h-[36px] rounded-xl px-4 py-1.5 bg-black hover:bg-white text-xs font-medium text-[#D4D4D8] hover:text-black border border-[#222228] hover:border-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {brand}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
              02. Directory
            </p>
            <h2
              id="categories-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.025em] mt-1"
            >
              Departments
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenDictionary}
            className="min-h-[40px] rounded-xl inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0A0A0D] hover:bg-white hover:text-black border border-[#24242C] hover:border-white transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Browse A–Z Index</span>
          </button>
        </div>

        {/* Separated Rounded Editorial Department Cards */}
        <div className="space-y-3">
          {categoryShowcase.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategoryTab(cat.id)}
              className="group w-full text-left py-4 sm:py-5 px-4 sm:px-6 rounded-2xl bg-[#0A0A0D] hover:bg-[#121217] border border-[#1E1E24] hover:border-white/35 transition-all flex items-center justify-between gap-4 sm:gap-6 cursor-pointer"
            >
              <div className="flex items-center gap-4 sm:gap-6 min-w-0 flex-1">
                <span className="font-mono text-xs sm:text-sm font-semibold text-[#52525B] group-hover:text-white tabular-nums shrink-0 transition-colors">
                  0{idx + 1}.
                </span>

                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#EFEFEB] p-2 flex items-center justify-center shrink-0">
                  {cat.coverImage && (
                    <img
                      src={cat.coverImage}
                      alt={cat.coverAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-108"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-[-0.02em] leading-snug truncate">
                    {cat.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#71717A] group-hover:text-[#A1A1AA] line-clamp-1 mt-1 transition-colors">
                    {cat.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                <span className="font-mono text-xs sm:text-sm font-semibold text-[#A1A1AA] group-hover:text-white tabular-nums">
                  {cat.count.toLocaleString()}
                </span>
                <span className="w-9 h-9 rounded-xl border border-[#27272A] group-hover:border-white group-hover:bg-white text-[#A1A1AA] group-hover:text-black flex items-center justify-center transition-colors">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
