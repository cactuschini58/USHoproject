import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FolderOpen,
  Gift,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  CATEGORY_TABS,
  formatCurrency,
} from '../utils/catalog';
import heroAtelierImg from '../assets/images/hero_cream_atelier_1797683206292.jpg';

const USFANS_COUPON_URL = 'https://www.usfans.com/register?ref=USHOP';
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HomeViewProps {
  products: ProductItem[];
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onOpenDictionary: () => void;
  onOpenQcVault: (item: ProductItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  onSelectCategoryTab,
  onOpenDictionary,
  onOpenQcVault,
}) => {
  // Curate 8 diverse standout pieces with verified studio imagery across categories
  const featuredPieces = useMemo(() => {
    const picked: ProductItem[] = [];
    const seenBrands = new Set<string>();
    const preferredMatches: Array<(p: ProductItem) => boolean> = [
      (p) => p.brand === 'Maison Margiela' && /GAT\s+Wine/i.test(p.name),
      (p) => p.brand === 'Ralph Lauren' && /Quarter-Zip|Sweater|Knit/i.test(p.name),
      (p) => p.brand === 'The North Face' && /Nuptse/i.test(p.name),
      (p) => p.brand === 'Chrome Hearts' && p.category === 'bottoms-denim',
      (p) => p.brand === 'Jordan' && /Jordan\s+4/i.test(p.name),
      (p) => p.brand === 'ASICS' && /Novablast|Gel/i.test(p.name),
      (p) => p.brand === 'Burberry' && /Scarf/i.test(p.name),
      (p) => p.brand === "Arc'teryx" && /Beanie|Jacket/i.test(p.name),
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

  const categoryCounts = useMemo(() => {
    const map: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const p of products) {
      map[p.category] += 1;
    }
    return map;
  }, [products]);

  return (
    <div className="space-y-10 pb-12">
      {/* PRIMARY FOCAL CENTERPIECE: Huge, High-Impact USFans 500€ Coupon Banner */}
      <motion.section
        data-testid="coupon-banner"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="relative rounded-3xl bg-[#1C1917] text-[#FAF7F2] border-2 border-[#B88446] overflow-hidden shadow-[0_20px_55px_rgba(28,25,23,0.18)]"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-90"
          style={{
            background:
              'radial-gradient(circle at 88% 20%, rgba(233, 185, 110, 0.28), transparent 46%), radial-gradient(circle at 10% 90%, rgba(184, 132, 70, 0.2), transparent 42%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono font-semibold uppercase tracking-[0.16em] text-[#E9B96E]">
              <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Exclusive USFans Welcome Offer</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <del className="font-mono text-3xl sm:text-4xl lg:text-5xl font-bold text-[#A89F91] decoration-[#EF4444] decoration-4">
                350
              </del>
              <span className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[#F6CE86] leading-none">
                500€
              </span>
              <span className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                in Shipping Coupons
              </span>
            </div>

            <p className="text-lg sm:text-xl lg:text-2xl text-[#FAF7F2] font-medium leading-snug">
              <a
                href={USFANS_COUPON_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-extrabold text-[#F6CE86] underline decoration-[#F6CE86] decoration-2 underline-offset-4 hover:text-white transition-colors"
              >
                click here
              </a>{' '}
              for cupons of{' '}
              <del className="font-mono text-[#A89F91] decoration-[#EF4444] decoration-2 mx-1">
                350
              </del>{' '}
              <strong className="font-mono text-[#F6CE86] font-extrabold">500€</strong>
            </p>

            <p className="text-sm sm:text-base text-[#D6CEC2] max-w-xl">
              Register through our invite link to unlock the full 500€ USFans coupon bundle for your next haul.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-3 shrink-0">
            <a
              href={USFANS_COUPON_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 text-base sm:text-lg font-bold text-[#1C1917] bg-[#F0C173] hover:bg-[#FAD696] rounded-2xl shadow-[0_10px_30px_rgba(240,193,115,0.3)] transition-all hover:-translate-y-0.5 whitespace-nowrap"
            >
              <span>Join USFans &amp; Claim 500€</span>
              <ArrowUpRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </a>
            <span className="text-xs font-mono text-[#BFB5A7] lg:text-right">
              Free registration · Instant coupon bundle
            </span>
          </div>
        </div>
      </motion.section>

      {/* Clean Warm Cream & White Catalog Overview */}
      <section className="rounded-3xl bg-white border border-[#E7DFD2] overflow-hidden shadow-[0_8px_30px_rgba(28,25,23,0.03)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-7">
            <div className="space-y-3.5">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#8B5E34]">
                USHop project
              </p>

              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917] leading-[1.12] tracking-[-0.02em]">
                {products.length.toLocaleString()} products with matching photos and real QC.
              </h2>

              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed max-w-xl">
                Browse curated finds with direct USFANS links, clean category sheets, and real warehouse QC photos.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectCategoryTab('footwear')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] bg-[#1C1917] hover:bg-[#3A342E] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Browse Footwear</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategoryTab('tops-hoodies')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1C1917] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Tops &amp; Hoodies</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDictionary}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>A–Z Dictionary</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[320px] bg-[#EFE8DC]">
            <img
              src={heroAtelierImg}
              alt="Warm cream wardrobe showcase"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured Products (Product Name Only, Clean Verified Studio Photos) */}
      <section aria-labelledby="featured-pieces-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E7DFD2] pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#8B5E34]">
              Catalog Highlights
            </p>
            <h2
              id="featured-pieces-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#1C1917] mt-1"
            >
              Featured Products
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectCategoryTab(tab.id)}
                className="px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {tab.label} · {categoryCounts[tab.id].toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredPieces.map((item) => (
            <article
              key={item.id}
              data-testid="featured-product-card"
              className="group bg-white border border-[#E7DFD2] hover:border-[#C9B9A3] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(28,25,23,0.06)] flex flex-col"
            >
              <div className="aspect-[4/3] bg-white border-b border-[#F2EAE0] p-5 flex items-center justify-center overflow-hidden">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <h3 className="font-sans text-[15px] font-semibold text-[#1C1917] leading-snug line-clamp-2">
                  {item.name}
                </h3>

                <div className="pt-3 border-t border-[#F2EAE0] flex items-center justify-between gap-2">
                  <span className="font-mono text-[15px] font-semibold text-[#1C1917] tabular-nums">
                    {formatCurrency(item.price)}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQcVault(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2F5D46] bg-[#F1F6F3] hover:bg-[#E2EFE8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>QC</span>
                      <FolderOpen className="w-3 h-3 opacity-75" aria-hidden="true" />
                    </button>
                    <a
                      href={item.usfansUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] hover:bg-[#3A342E] rounded-lg transition-colors whitespace-nowrap"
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
      </section>
    </div>
  );
};
