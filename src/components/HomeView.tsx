import React, { useMemo, useState } from 'react';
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
  VERIFIED_YUPOO_SELLERS,
  formatCurrency,
  getCategoryMeta,
  getTopBrands,
  selectFeaturedNewArrivals,
  selectHeroNewArrivals,
  selectNewArrivals,
} from '../utils/catalog';
import { ProductCard } from './ProductCard';

const USFANS_COUPON_URL = 'https://www.usfans.com/register?ref=USHOP';
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  const [selectedNewCategory, setSelectedNewCategory] = useState<CategoryTabId | 'all'>('all');
  const [heroActiveIndex, setHeroActiveIndex] = useState(0);

  const newArrivals = useMemo(() => selectNewArrivals(products), [products]);
  const heroShowcasePieces = useMemo(() => selectHeroNewArrivals(products, 3), [products]);
  const activeHeroPiece = heroShowcasePieces[heroActiveIndex] ?? heroShowcasePieces[0] ?? null;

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
    <div className="space-y-12 sm:space-y-16 pb-6">
      {/* 1. RUNWAY MASTHEAD & 3-PIECE CONTACT SHEET SHOWCASE (Pure Flat Black + Crisp White + Rounded) */}
      <section className="space-y-5 sm:space-y-6">
        {/* Top Editorial Masthead Card */}
        <div className="rounded-3xl border border-[#1F1F26] bg-[#0A0A0D] p-5 sm:p-8 lg:p-10 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.12em] uppercase text-[#A1A1AA]">
              <span className="text-white font-semibold">Archive 26</span>
              <span className="text-[#3F3F46]" aria-hidden="true">
                /
              </span>
              <span>{products.length.toLocaleString()} Verified Pieces</span>
              <span className="hidden sm:inline text-[#3F3F46]" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline">
                {VERIFIED_YUPOO_SELLERS.length} Trusted Sellers
              </span>
            </div>

            <h1 className="font-display text-[34px] sm:text-[52px] xl:text-[62px] font-semibold text-white leading-[1.04] tracking-[-0.03em]">
              Streetwear &amp; Luxury Archive
            </h1>

            <p className="text-sm sm:text-[15px] text-[#A1A1AA] max-w-xl leading-relaxed">
              Verified Yupoo finds with real warehouse QC photos and direct USFans purchase links—indexed by drop, brand, and department.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              data-testid="hero-new-arrivals-cta"
              onClick={onOpenNewArrivals}
              className="min-h-[46px] rounded-xl inline-flex items-center justify-center gap-2.5 px-6 py-3 text-xs sm:text-[13px] font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Shop {newArrivals.length.toLocaleString()} New Drops</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenDictionary}
              className="min-h-[46px] rounded-xl inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-[13px] font-semibold text-white bg-black hover:bg-[#141418] border border-[#2A2A32] hover:border-white/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>A–Z Index</span>
            </button>
          </div>
        </div>

        {/* Lower Lookbook Split: Rounded Matte Chalk Stage + Spaced Contact Sheet Selector */}
        {activeHeroPiece && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
            {/* Active Runway Spotlight Stage */}
            <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-[#EFEFEB] p-5 sm:p-8 flex flex-col justify-between min-h-[290px] sm:min-h-[390px] border border-[#222228]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#52525B]">
                    Drop 0{heroActiveIndex + 1} / 0{heroShowcasePieces.length} ·{' '}
                    {getCategoryMeta(activeHeroPiece.category).label}
                  </p>
                  <button
                    type="button"
                    onClick={() => onQuickView(activeHeroPiece)}
                    className="text-left group cursor-pointer mt-1"
                  >
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-black group-hover:underline leading-tight tracking-[-0.02em] line-clamp-1">
                      {activeHeroPiece.name}
                    </h2>
                  </button>
                </div>

                <span className="font-mono text-lg sm:text-2xl font-semibold text-black tabular-nums shrink-0">
                  {formatCurrency(activeHeroPiece.price)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onQuickView(activeHeroPiece)}
                aria-label={`Inspect featured drop ${activeHeroPiece.name}`}
                className="relative flex-1 flex items-center justify-center my-5 min-h-[160px] sm:min-h-[220px] group cursor-pointer focus:outline-none"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeHeroPiece.id}
                    src={activeHeroPiece.imageUrl}
                    alt={activeHeroPiece.name}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="max-h-[175px] sm:max-h-[245px] max-w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                  />
                </AnimatePresence>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3.5 border-t border-black/12">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickView(activeHeroPiece)}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-black bg-white hover:bg-black hover:text-white border border-black/20 hover:border-black transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQcVault(activeHeroPiece)}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-black bg-transparent hover:bg-black hover:text-white border border-black/30 hover:border-black transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>QC Photos</span>
                  </button>
                </div>

                <a
                  href={activeHeroPiece.usfansUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-[#1F1F24] transition-colors"
                >
                  <span>Buy on USFans</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right: Separated Rounded 3-Piece Contact Sheet Selector */}
            <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-[#0A0A0D] border border-[#1F1F26] p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="px-1 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#71717A]">
                <span>Featured Contact Sheet</span>
                <span className="text-white font-semibold">0{heroShowcasePieces.length} Picks</span>
              </div>

              <div className="flex-1 grid grid-cols-3 lg:grid-cols-1 gap-3">
                {heroShowcasePieces.map((piece, idx) => {
                  const isSelected = idx === heroActiveIndex;
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      data-testid="hero-new-piece"
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (isSelected) {
                          onQuickView(piece);
                        } else {
                          setHeroActiveIndex(idx);
                        }
                      }}
                      className={`text-left rounded-2xl p-3 sm:p-3.5 border flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4 transition-all cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-white ${
                        isSelected
                          ? 'bg-[#16161B] border-white text-white'
                          : 'bg-black border-[#1E1E24] hover:border-white/35 hover:bg-[#111115] text-[#A1A1AA]'
                      }`}
                    >
                      <div className="flex items-center justify-between lg:justify-start gap-2.5">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            isSelected ? 'text-white' : 'text-[#52525B]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#EFEFEB] p-1.5 flex items-center justify-center shrink-0">
                          <img
                            src={piece.imageUrl}
                            alt={piece.name}
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain mix-blend-multiply"
                          />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#71717A] truncate">
                          {piece.brand}
                        </p>
                        <p
                          className={`text-xs sm:text-[13px] font-semibold truncate mt-0.5 ${
                            isSelected ? 'text-white' : 'text-[#D4D4D8]'
                          }`}
                        >
                          {piece.name}
                        </p>
                        <p
                          className={`font-mono text-xs font-semibold tabular-nums mt-1 ${
                            isSelected ? 'text-white' : 'text-[#A1A1AA]'
                          }`}
                        >
                          {formatCurrency(piece.price)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. GENEROUSLY SEPARATED ROUNDED NEW ARRIVALS GRID */}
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

      {/* 3. PURE FLAT ROUNDED 500€ USFANS COUPON BLOCK (ZERO GRADIENTS) */}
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

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-2">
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
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Select any department to filter by brand, seller, Gallery or Sheet view.
          </p>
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
