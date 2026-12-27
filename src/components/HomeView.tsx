import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Gift,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import { CATEGORY_TABS, VERIFIED_YUPOO_SELLERS, formatCurrency, getTopBrands } from '../utils/catalog';
import { ProductCard } from './ProductCard';

const USFANS_COUPON_URL = 'https://www.usfans.com/register?ref=USHOP';
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HomeViewProps {
  products: ProductItem[];
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onOpenDictionary: () => void;
  onQuickSearch: (query: string) => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  onSelectCategoryTab,
  onOpenDictionary,
  onQuickSearch,
  onQuickView,
  onOpenQcVault,
}) => {
  // 3 floating studio hero pieces (strictly iconic product-only cutouts)
  const heroShowcasePieces = useMemo(() => {
    const matchers: Array<(p: ProductItem) => boolean> = [
      (p) => p.category === 'footwear' && /Margiela|Jordan\s+4|Dunk/i.test(p.name),
      (p) => p.category === 'outerwear' && /Moncler|Nuptse|Arc'teryx|Puffer/i.test(p.name),
      (p) => p.category === 'furniture' && /Wet Grass|Keep Off|Murakami/i.test(p.name),
    ];
    const picked: ProductItem[] = [];
    for (const m of matchers) {
      const hit = products.find(
        (p) =>
          m(p) &&
          Boolean(p.imageUrl) &&
          p.imageUrl.includes('image.goat.com') &&
          !picked.some((x) => x.id === p.id)
      );
      if (hit) picked.push(hit);
    }
    for (const p of products) {
      if (picked.length >= 3) break;
      if (p.imageUrl?.includes('image.goat.com') && !picked.some((x) => x.id === p.id)) {
        picked.push(p);
      }
    }
    return picked;
  }, [products]);

  // Curated 8 diverse standout pieces with verified studio imagery
  const featuredPieces = useMemo(() => {
    const picked: ProductItem[] = [];
    const seenBrands = new Set<string>();
    const preferredMatches: Array<(p: ProductItem) => boolean> = [
      (p) => p.brand === 'Maison Margiela' && /Replica|GAT/i.test(p.name),
      (p) => p.brand === 'Ralph Lauren' && /Quarter-Zip|Sweater|Knit|Hoodie/i.test(p.name),
      (p) => p.brand === 'The North Face' && /Nuptse/i.test(p.name),
      (p) => p.brand === 'Chrome Hearts' && p.category === 'bottoms-denim',
      (p) => p.brand === 'Jordan' && /Jordan\s+4/i.test(p.name),
      (p) => p.brand === 'ASICS' && /Gel|Kayano|1130/i.test(p.name),
      (p) => p.brand === 'Burberry' && /Scarf|Puffer/i.test(p.name),
      (p) => p.brand === "Arc'teryx" && /Beanie|Jacket|Hoody/i.test(p.name),
    ];

    const isCleanCandidate = (p: ProductItem) =>
      Boolean(p.imageUrl) &&
      p.imageUrl.includes('image.goat.com') &&
      !seenBrands.has(p.brand.toLowerCase()) &&
      p.brand !== 'Designer' &&
      p.brand !== 'Football Jerseys';

    for (const matcher of preferredMatches) {
      const candidate = products.find((p) => matcher(p) && isCleanCandidate(p));
      if (candidate) {
        picked.push(candidate);
        seenBrands.add(candidate.brand.toLowerCase());
      }
    }

    for (const p of products) {
      if (picked.length >= 8) break;
      if (isCleanCandidate(p) && !picked.some((x) => x.id === p.id)) {
        picked.push(p);
        seenBrands.add(p.brand.toLowerCase());
      }
    }
    return picked;
  }, [products]);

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
      {/* 1. LUXURY CREAM-WHITE & LIGHT BROWN ATELIER HERO */}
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
              <span className="w-6 sm:w-7 h-px bg-[#C7A17B]" aria-hidden="true" />
              <span>Curated Catalog · {VERIFIED_YUPOO_SELLERS.length} Verified Sellers</span>
            </div>

            <div className="space-y-2.5 sm:space-y-3.5">
              <h1 className="font-display text-[34px] sm:text-[54px] lg:text-[62px] font-semibold text-[#2C1E16] leading-[1.04] sm:leading-[1.01] tracking-[-0.02em]">
                {products.length.toLocaleString()} curated pieces{' '}
                <span className="italic font-medium text-[#8F6341]">
                  with studio photos &amp; real QC.
                </span>
              </h1>
              <p className="text-[14px] sm:text-base text-[#6B5344] leading-relaxed max-w-xl">
                Curated streetwear, sneakers, and design objects with instant quick view, transparent pricing, and direct access to USFans and FindQC.
              </p>
            </div>

            {/* Primary CTA Stack (touch-friendly 44px-48px) */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategoryTab('footwear')}
                className="btn-shine min-h-[44px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 text-[13px] sm:text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl shadow-[0_12px_26px_rgba(78,54,41,0.22)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Explore Footwear</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategoryTab('tops-hoodies')}
                className="min-h-[44px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-[13px] sm:text-sm font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Tops &amp; Hoodies</span>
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

          {/* Right Sculpted 3-Piece Warm Travertine Studio Showcase */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3.5 sm:gap-4">
            {heroShowcasePieces.map((piece, idx) => {
              const isPrimary = idx === 0;
              return (
                <motion.button
                  key={piece.id}
                  type="button"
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
                    <span className="font-mono text-xs font-semibold text-[#2C1E16] bg-[#FFFDF9]/92 px-2.5 py-1 rounded-full border border-[#E6DAC7] tabular-nums">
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

      {/* 2. LUXURY ROASTED ESPRESSO & CHAMPAGNE 500€ USFANS COUPON BANNER */}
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

      {/* 3. REFINED INFINITE BRAND MARQUEE */}
      <section aria-label="Popular brands" className="overflow-hidden">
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
      </section>

      {/* 4. VISUAL 6-CATEGORY ATELIER GRID */}
      <section aria-labelledby="categories-heading" className="space-y-5">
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

      {/* 5. FEATURED DROPS GRID */}
      <section aria-labelledby="featured-pieces-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9C7350]">
              Featured Selection
            </p>
            <h2
              id="featured-pieces-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-tight mt-0.5"
            >
              Featured Drops
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onSelectCategoryTab('footwear')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#8F6341] hover:text-[#4E3629] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Browse full catalog</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredPieces.map((item, idx) => (
            <ProductCard
              key={item.id}
              item={item}
              index={idx}
              showCategory
              testId="featured-product-card"
              onQuickView={onQuickView}
              onOpenQcVault={onOpenQcVault}
              onSelectCategory={onSelectCategoryTab}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
