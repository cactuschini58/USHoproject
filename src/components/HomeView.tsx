import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Gift,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  CATEGORY_TABS,
  VERIFIED_YUPOO_SELLERS,
  formatCurrency,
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

  // All newly added drops (newest first)
  const newArrivals = useMemo(() => selectNewArrivals(products), [products]);

  // 3 floating studio hero pieces strictly from the newest arrivals
  const heroShowcasePieces = useMemo(() => selectHeroNewArrivals(products, 3), [products]);

  // Category breakdown inside the new arrivals batch for inline homepage filtering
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

  // Top-of-page New Arrivals spotlight grid (8 curated fresh clothing items)
  const featuredNewArrivals = useMemo(
    () =>
      selectFeaturedNewArrivals(products, {
        category: selectedNewCategory,
        limit: 8,
      }),
    [products, selectedNewCategory]
  );

  // Category counts + bold signature product cutout per category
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
      {/* 1. LUXURY CREAM-WHITE & LIGHT BROWN ATELIER HERO (LEADING WITH NEW ARRIVALS) */}
      <section className="relative rounded-[28px] sm:rounded-[34px] bg-[#FFFDF9] border border-[#E8DEC9] overflow-hidden shadow-[0_18px_50px_rgba(44,30,22,0.055)]">
        {/* Soft champagne-caramel radial atelier light */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 86% 18%, rgba(198,158,118,0.16), transparent 48%), radial-gradient(circle at 10% 90%, rgba(182,139,100,0.1), transparent 44%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-5 lg:gap-10 p-4 sm:p-9 lg:p-12">
          {/* Left Editorial Typography & Conversion Actions */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT }}
            className="lg:col-span-6 space-y-3.5 sm:space-y-6"
          >
            {/* Clean unboxed editorial kicker with delicate light-brown hairline */}
            <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-medium tracking-[0.13em] uppercase text-[#8F6341]">
              <span className="w-6 sm:w-7 h-px bg-[#C7A17B] shrink-0" aria-hidden="true" />
              <span>
                New Arrivals · {newArrivals.length.toLocaleString()} Latest Pieces
                <span className="hidden sm:inline">
                  {' '}
                  · {VERIFIED_YUPOO_SELLERS.length} Verified Sellers
                </span>
              </span>
            </div>

            <div className="space-y-2.5 sm:space-y-3.5">
              <h1 className="font-display text-[34px] sm:text-[54px] lg:text-[62px] font-semibold text-[#2C1E16] leading-[1.04] sm:leading-[1.01] tracking-[-0.02em]">
                {newArrivals.length.toLocaleString()} new drops{' '}
                <span className="italic font-medium text-[#8F6341]">
                  &amp; {products.length.toLocaleString()} curated pieces.
                </span>
              </h1>
              <p className="text-[14px] sm:text-base text-[#6B5344] leading-relaxed max-w-xl">
                Fresh streetwear, outerwear, designer denim, and footwear added first—every piece verified with studio photos, real QC links, and direct USFans access.
              </p>
            </div>

            {/* Primary CTA Stack (touch-friendly 44px-48px) */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5">
              <motion.button
                type="button"
                data-testid="hero-new-arrivals-cta"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={onOpenNewArrivals}
                className="btn-shine min-h-[44px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 text-[13px] sm:text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl shadow-[0_12px_26px_rgba(78,54,41,0.22)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#DFB990]" aria-hidden="true" />
                <span>Shop New Arrivals</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategoryTab('footwear')}
                className="min-h-[44px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-[13px] sm:text-sm font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Explore Footwear</span>
              </motion.button>

              <button
                type="button"
                onClick={onOpenDictionary}
                className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#7A5942] hover:text-[#2C1E16] transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#B68B64]" aria-hidden="true" />
                <span>A–Z Index</span>
              </button>
            </div>

            {/* Clean unboxed atelier trust row */}
            <div className="pt-3 sm:pt-4 border-t border-[#EFE6DA] flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1.5 text-[11.5px] sm:text-xs font-medium text-[#6B5344]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2D5A43]" aria-hidden="true" />
                <span>QC Verified</span>
              </span>
              <span className="text-[#D6C5B3]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8F6341]" aria-hidden="true" />
                <span>Direct USFans</span>
              </span>
              <span className="text-[#D6C5B3]" aria-hidden="true">
                ·
              </span>
              <span>100% Studio Photos</span>
            </div>
          </motion.div>

          {/* Right Sculpted 3-Piece Warm Travertine Studio Showcase (Strictly New Arrivals) */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3.5 sm:gap-4">
            {heroShowcasePieces.map((piece, idx) => {
              const isPrimary = idx === 0;
              return (
                <motion.button
                  key={piece.id}
                  type="button"
                  data-testid="hero-new-piece"
                  onClick={() => onQuickView(piece)}
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.42,
                    delay: 0.08 + idx * 0.08,
                    ease: EASE_OUT,
                  }}
                  whileHover={{
                    y: -5,
                    transition: { type: 'spring', stiffness: 340, damping: 24 },
                  }}
                  whileTap={{ scale: 0.98 }}
                  className={`group relative text-left rounded-[24px] bg-[#F4EDE3] border border-[#E6DAC7] hover:border-[#C29B75] overflow-hidden p-4 sm:p-5 flex flex-col justify-between transition-[border-color,box-shadow] duration-300 hover:shadow-[0_18px_36px_rgba(44,30,22,0.1)] cursor-pointer ${
                    isPrimary
                      ? 'col-span-2 min-h-[205px] sm:min-h-[235px]'
                      : 'min-h-[175px] sm:min-h-[205px]'
                  }`}
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 44%, rgba(255,253,249,0.95) 0%, rgba(244,237,227,0) 72%)',
                    }}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8F6341] truncate">
                      {piece.brand}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#2C1E16] bg-[#FFFDF9]/92 px-2.5 py-1 rounded-full border border-[#E6DAC7] tabular-nums shrink-0">
                      {formatCurrency(piece.price)}
                    </span>
                  </div>

                  <div
                    className={`relative z-10 flex items-center justify-center my-2 ${
                      isPrimary ? 'h-28 sm:h-36' : 'h-22 sm:h-28'
                    }`}
                  >
                    <img
                      src={piece.imageUrl}
                      alt={piece.name}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain mix-blend-multiply product-cutout-shadow transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-2"
                    />
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-[#2C1E16] truncate group-hover:text-[#8F6341] transition-colors">
                      {piece.name}
                    </p>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#8E7666] group-hover:text-[#8F6341] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. INTEGRATED NEW ARRIVALS SHOWCASE (FIRST PRODUCT SECTION ON THE PAGE) */}
      <section
        aria-labelledby="new-arrivals-heading"
        data-testid="home-new-arrivals-section"
        className="space-y-5 sm:space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9C7350]">
              Just Dropped · Latest Additions
            </p>
            <h2
              id="new-arrivals-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-tight mt-0.5"
            >
              New Arrivals
            </h2>
          </div>

          <button
            type="button"
            data-testid="home-view-all-new-arrivals"
            onClick={onOpenNewArrivals}
            className="min-h-[42px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#8F6341] hover:text-[#4E3629] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <span>View all {newArrivals.length.toLocaleString()} new pieces</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean inline category filter strip for the homepage new clothing section */}
        <div
          role="tablist"
          aria-label="Filter new arrivals by category"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedNewCategory === 'all'}
            onClick={() => setSelectedNewCategory('all')}
            className={`min-h-[40px] px-3.5 py-2 text-xs whitespace-nowrap shrink-0 rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
              selectedNewCategory === 'all'
                ? 'bg-[#4E3629] text-[#FAF6F0] border-[#4E3629] font-semibold shadow-xs'
                : 'bg-[#FFFDF9] text-[#6B5344] border-[#E8DEC9] hover:border-[#C29B75] hover:text-[#2C1E16] font-medium'
            }`}
          >
            <span>All New</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                selectedNewCategory === 'all' ? 'text-[#DFB990]' : 'text-[#A68E7A]'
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
                className={`min-h-[40px] px-3.5 py-2 text-xs whitespace-nowrap shrink-0 rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#4E3629] text-[#FAF6F0] border-[#4E3629] font-semibold shadow-xs'
                    : 'bg-[#FFFDF9] text-[#6B5344] border-[#E8DEC9] hover:border-[#C29B75] hover:text-[#2C1E16] font-medium'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-[#DFB990]' : 'text-[#A68E7A]'
                  }`}
                >
                  {cat.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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

        <div className="flex justify-center pt-1">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenNewArrivals}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#4E3629] bg-[#FFFDF9] hover:bg-[#4E3629] hover:text-[#FAF6F0] border border-[#DFD1BC] hover:border-[#4E3629] rounded-2xl shadow-[0_6px_18px_rgba(44,30,22,0.05)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Open full New Arrivals section ({newArrivals.length.toLocaleString()})</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </motion.button>
        </div>
      </section>

      {/* 3. LUXURY ROASTED ESPRESSO & CHAMPAGNE 500€ USFANS COUPON BANNER */}
      <motion.section
        data-testid="coupon-banner"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.36, ease: EASE_OUT }}
        className="relative rounded-[28px] sm:rounded-[32px] bg-[#2A1C15] text-[#FAF6F0] border border-[#5B4030] overflow-hidden shadow-[0_24px_56px_rgba(42,28,21,0.22)]"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 86% 20%, rgba(198,158,118,0.34), transparent 46%), radial-gradient(circle at 14% 88%, rgba(143,99,65,0.24), transparent 44%)',
          }}
          aria-hidden="true"
        />

        {/* Animated champagne sheen */}
        <div
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF6E8]/[0.09] to-transparent animate-sheen pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-9 lg:p-11 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-3.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-medium uppercase tracking-[0.16em] text-[#DFB990]">
              <Gift className="w-4 h-4 shrink-0 text-[#DFB990]" aria-hidden="true" />
              <span>Exclusive USFans Welcome Offer</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
              <del className="font-mono text-2xl sm:text-4xl lg:text-5xl font-semibold text-[#A68E7A] decoration-[#D96B52] decoration-4">
                350
              </del>
              <span className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#F3D7B2] leading-none">
                500€
              </span>
              <span className="font-display italic text-2xl sm:text-3xl lg:text-4xl font-medium text-[#FAF6F0] leading-tight">
                in Shipping Coupons
              </span>
            </div>

            <p className="text-base sm:text-xl text-[#F5ECE1] font-medium leading-snug">
              <a
                href={USFANS_COUPON_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#F3D7B2] underline decoration-[#DFB990] decoration-2 underline-offset-4 hover:text-white transition-colors"
              >
                click here
              </a>{' '}
              for coupons of{' '}
              <del className="font-mono text-[#A68E7A] decoration-[#D96B52] decoration-2 mx-1">
                350
              </del>{' '}
              <strong className="font-mono text-[#F3D7B2] font-bold">500€</strong>
            </p>

            <p className="text-sm text-[#D6C5B3] max-w-xl">
              Register through our invite link to unlock the full 500€ USFans coupon bundle for your next haul.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2.5 shrink-0">
            <motion.a
              href={USFANS_COUPON_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              className="btn-shine min-h-[52px] inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-bold text-[#2A1C15] bg-[#EFE0CA] hover:bg-[#FAF1E4] rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.22)] transition-colors whitespace-nowrap"
            >
              <span>Join USFans &amp; Claim 500€</span>
              <ArrowUpRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </motion.a>
            <span className="text-xs font-mono text-[#BCA58E] lg:text-right">
              Free registration · Instant coupon bundle
            </span>
          </div>
        </div>
      </motion.section>

      {/* 4. BRAND MARQUEE & 6-CATEGORY ATELIER GRID */}
      <section aria-labelledby="categories-heading" className="space-y-6">
        <div aria-label="Popular brands" className="overflow-hidden">
          <div className="relative rounded-2xl bg-[#FFFDF9] border border-[#E8DEC9] py-3 overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-16 bg-gradient-to-r from-[#FFFDF9] to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-16 bg-gradient-to-l from-[#FFFDF9] to-transparent z-10" />
            <div className="animate-marquee flex items-center gap-2.5">
              {[...marqueeBrands, ...marqueeBrands].map((brand, idx) => (
                <button
                  key={`${brand}-${idx}`}
                  type="button"
                  onClick={() => onQuickSearch(brand)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FAF6F0] hover:bg-[#4E3629] text-xs font-semibold text-[#5C4334] hover:text-[#FAF6F0] border border-[#EAE0D2] hover:border-[#4E3629] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9C7350]">
              Collections
            </p>
            <h2
              id="categories-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-tight mt-0.5"
            >
              6 Curated Categories
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5344]">
            Fast filtering by brand, seller, and Gallery or Spreadsheet view.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {categoryShowcase.map((cat, idx) => (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategoryTab(cat.id)}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.34, delay: idx * 0.045, ease: EASE_OUT }}
              whileHover={{
                y: -4,
                transition: { type: 'spring', stiffness: 340, damping: 25 },
              }}
              whileTap={{ scale: 0.985 }}
              className="group relative text-left bg-[#FFFDF9] rounded-[26px] border border-[#E8DEC9] hover:border-[#C29B75] p-5 flex items-center justify-between gap-4 overflow-hidden shadow-[0_3px_14px_rgba(44,30,22,0.03)] hover:shadow-[0_18px_36px_rgba(44,30,22,0.09)] transition-[border-color,box-shadow] duration-300 cursor-pointer"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <span className="font-mono text-[11px] font-medium text-[#9C7350] tabular-nums">
                  {cat.count.toLocaleString()} items
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#2C1E16] group-hover:text-[#8F6341] transition-colors truncate leading-tight">
                  {cat.label}
                </h3>
                <p className="text-xs text-[#6B5344] line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E3629] pt-1">
                  <span>Browse collection</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1 text-[#B68B64]"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#F4EDE3] border border-[#EAE0D2] p-3 flex items-center justify-center shrink-0 overflow-hidden">
                {cat.coverImage && (
                  <img
                    src={cat.coverImage}
                    alt={cat.coverAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain mix-blend-multiply product-cutout-shadow transition-transform duration-300 ease-out group-hover:scale-112 group-hover:-rotate-3"
                  />
                )}
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
};
