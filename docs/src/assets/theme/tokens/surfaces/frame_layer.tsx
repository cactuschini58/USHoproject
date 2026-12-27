import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Search,
  Unlock,
} from 'lucide-react';
import type { ProductItem } from '../../../../types/catalog';
import {
  VERIFIED_YUPOO_SELLERS,
  formatCurrency,
  type VerifiedYupooSeller,
} from '../../../../utils/catalog';
import { validateCollationPhrase } from '../../../../utils/i18n/locale/formats/collation/norm_table';
import { ProductCard } from '../../../../components/ProductCard';

interface FrameLayerProps {
  products: ProductItem[];
  onClose: () => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const ARCHIVE_NUMERALS = Array.from({ length: 24 }, (_, idx) => idx);

type SellerFilterGroup = 'all' | 'Clothing' | 'Shoes' | 'Accessories' | 'Watches' | 'Jewelry';

const SELLER_FILTER_GROUPS: Array<{ id: SellerFilterGroup; label: string }> = [
  { id: 'all', label: 'All Sellers' },
  { id: 'Clothing', label: 'Clothing' },
  { id: 'Shoes', label: 'Shoes' },
  { id: 'Accessories', label: 'Accessories' },
  { id: 'Watches', label: 'Watches' },
  { id: 'Jewelry', label: 'Jewelry' },
];

function matchesSellerGroup(seller: VerifiedYupooSeller, group: SellerFilterGroup): boolean {
  if (group === 'all') return true;
  if (group === 'Clothing') {
    return (
      seller.specialty === 'Clothing' ||
      seller.specialty === 'Shoes & Clothing' ||
      seller.specialty === 'Clothing & Accessories'
    );
  }
  if (group === 'Shoes') {
    return seller.specialty === 'Shoes' || seller.specialty === 'Shoes & Clothing';
  }
  if (group === 'Accessories') {
    return seller.specialty === 'Accessories' || seller.specialty === 'Clothing & Accessories';
  }
  return seller.specialty === group;
}

export default function FrameLayer({
  products,
  onClose,
  onQuickView,
  onOpenQcVault,
}: FrameLayerProps) {
  const [inputCode, setInputCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [unlocked, setUnlocked] = useState(false);

  const [sellerFilter, setSellerFilter] = useState<SellerFilterGroup>('all');
  const [sellerSearch, setSellerSearch] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const sellerItemCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const key = p.sourceSite || '';
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const filteredSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();
    return VERIFIED_YUPOO_SELLERS.filter((seller) => {
      if (!matchesSellerGroup(seller, sellerFilter)) return false;
      if (!q) return true;
      return `${seller.name} ${seller.specialty} ${seller.highlights}`.toLowerCase().includes(q);
    });
  }, [sellerFilter, sellerSearch]);

  const archivePieces = useMemo(() => {
    return products
      .filter((p) => {
        const hay = `${p.brand} ${p.name}`.toLowerCase();
        return hay.includes('maison') && hay.includes('mm6')
          ? true
          : p.brand.toLowerCase().includes('margiela');
      })
      .slice(0, 8);
  }, [products]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = inputCode.trim();
    if (!trimmed) {
      setErrorMessage('Please enter an access code.');
      setShakeTick((n) => n + 1);
      inputRef.current?.focus();
      return;
    }

    if (validateCollationPhrase(trimmed)) {
      setErrorMessage(null);
      setUnlocked(true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }

    setErrorMessage('Invalid access code. Please try again.');
    setShakeTick((n) => n + 1);
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  const handleLockAndExit = () => {
    setUnlocked(false);
    setInputCode('');
    setErrorMessage(null);
    onClose();
  };

  if (!unlocked) {
    return (
      <section
        aria-label="Private access gate"
        className="min-h-[72vh] flex items-center justify-center py-8 sm:py-14"
      >
        <motion.div
          key={shakeTick}
          initial={{ opacity: 0, y: 12 }}
          animate={
            shakeTick > 0
              ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
              : { opacity: 1, y: 0, x: 0 }
          }
          transition={{ duration: shakeTick > 0 ? 0.28 : 0.24, ease: EASE_OUT }}
          className="w-full max-w-lg bg-[#FFFDF9] border border-[#E6DAC7] rounded-[28px] p-6 sm:p-10 shadow-[0_24px_60px_rgba(44,30,22,0.07)]"
        >
          <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#EFE6DA]">
            <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#8F6341]">
              <span className="w-5 h-px bg-[#C7A17B]" aria-hidden="true" />
              <span>Private Atelier</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#6B5344] hover:text-[#2C1E16] hover:bg-[#F4EDE3] rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Catalog</span>
            </button>
          </div>

          <div className="pt-7 space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-[-0.02em] leading-[1.08]">
              Enter Access Code
            </h1>
            <p className="text-sm text-[#6B5344] leading-relaxed">
              This private room holds the direct 25-seller directory and curated archive notes.
              Enter your code below to continue.
            </p>
          </div>

          {/* Subtle atelier numeral grid inspired by archival garment labels */}
          <div
            aria-hidden="true"
            className="mt-6 py-3.5 px-4 bg-[#FAF6F0] border border-[#EFE6DA] rounded-2xl grid grid-cols-8 gap-y-2 text-center font-mono text-[11px] tabular-nums text-[#A68E7A] select-none"
          >
            {ARCHIVE_NUMERALS.map((num) => (
              <span
                key={num}
                className={
                  num === 22
                    ? 'inline-flex items-center justify-center w-5 h-5 mx-auto rounded-full border border-[#8F6341] text-[#4E3629] font-semibold'
                    : 'inline-flex items-center justify-center h-5'
                }
              >
                {num}
              </span>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-2">
              <label
                htmlFor="atelier-access-code"
                className="block text-xs font-semibold text-[#4E3629]"
              >
                Access Code
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#9C7350] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="atelier-access-code"
                  type={showCode ? 'text' : 'password'}
                  value={inputCode}
                  onChange={(e) => {
                    setInputCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Enter code..."
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  aria-invalid={Boolean(errorMessage)}
                  aria-describedby={errorMessage ? 'atelier-code-error' : undefined}
                  className={`w-full min-h-[46px] pl-10 pr-11 py-2.5 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border rounded-2xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none focus:ring-2 transition-colors ${
                    errorMessage
                      ? 'border-[#B84A39] focus:border-[#B84A39] focus:ring-[#B84A39]/20'
                      : 'border-[#DFD1BC] focus:border-[#8F6341] focus:ring-[#B68B64]/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  aria-label={showCode ? 'Hide access code' : 'Show access code'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#6B5344] hover:text-[#2C1E16] rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errorMessage && (
                <p
                  id="atelier-code-error"
                  role="alert"
                  className="text-xs font-medium text-[#A63A2B] flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn-shine w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl shadow-[0_10px_24px_rgba(78,54,41,0.18)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] focus-visible:ring-offset-2"
            >
              <Unlock className="w-4 h-4 text-[#DFB990]" aria-hidden="true" />
              <span>Unlock</span>
            </button>
          </form>
        </motion.div>
      </section>
    );
  }

  const totalCatalogValue = products.reduce((sum, item) => sum + item.price, 0);
  const avgCatalogPrice = products.length > 0 ? totalCatalogValue / products.length : 0;

  return (
    <div className="space-y-10 pb-6">
      {/* Unlocked Atelier Header */}
      <section className="bg-[#FFFDF9] border border-[#E6DAC7] rounded-[28px] p-6 sm:p-10 shadow-[0_18px_48px_rgba(44,30,22,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#8F6341]">
              <span className="w-6 h-px bg-[#C7A17B]" aria-hidden="true" />
              <span>Private Atelier · Unlocked</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#2C1E16] tracking-[-0.02em] leading-[1.06]">
              Private Seller Directory &amp; Archive
            </h1>
            <p className="text-sm sm:text-base text-[#6B5344] leading-relaxed">
              Direct Yupoo index for all {VERIFIED_YUPOO_SELLERS.length} verified storefronts,
              access notes, and curated archival highlights from the live catalog.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLockAndExit}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
            >
              <Lock className="w-3.5 h-3.5 text-[#DFB990]" aria-hidden="true" />
              <span>Lock &amp; Exit</span>
            </button>
          </div>
        </div>

        {/* Clean Unboxed Metrics Row */}
        <div className="mt-8 pt-6 border-t border-[#EFE6DA] grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#8E7666]">Verified Sellers</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]">
              {VERIFIED_YUPOO_SELLERS.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8E7666]">Live Catalog Items</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]">
              {products.length.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8E7666]">Average Item Price</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]">
              {formatCurrency(avgCatalogPrice)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8E7666]">Archive Pieces</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2C1E16]">
              {archivePieces.length}
            </p>
          </div>
        </div>
      </section>

      {/* Complete 25-Seller Direct Directory */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#8F6341]">
              Direct Storefronts
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1E16]">
              All {VERIFIED_YUPOO_SELLERS.length} Verified Sellers
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#9C7350] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={sellerSearch}
                onChange={(e) => setSellerSearch(e.target.value)}
                placeholder="Filter sellers or brands..."
                aria-label="Filter verified sellers"
                className="w-full sm:w-64 min-h-[42px] pl-10 pr-4 py-2 text-xs bg-[#FFFDF9] border border-[#E6DAC7] focus:border-[#8F6341] focus:ring-2 focus:ring-[#B68B64]/20 rounded-xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Interactive Specialty Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {SELLER_FILTER_GROUPS.map((group) => {
            const active = sellerFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSellerFilter(group.id)}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] ${
                  active
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
                    : 'bg-[#FFFDF9] text-[#6B5344] border border-[#E6DAC7] hover:bg-[#F4EDE3] hover:text-[#2C1E16]'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>

        {filteredSellers.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E6DAC7] rounded-2xl p-8 text-center text-sm text-[#6B5344]">
            No verified sellers match that filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSellers.map((seller) => {
              const count = sellerItemCounts.get(seller.id) ?? 0;
              return (
                <article
                  key={seller.id}
                  className="bg-[#FFFDF9] border border-[#E6DAC7] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#C7A17B] transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8E7666]">
                      <span>{seller.specialty}</span>
                      <span className="font-mono tabular-nums">
                        {count.toLocaleString()} {count === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#2C1E16]">
                      {seller.name}
                    </h3>
                    <p className="text-xs text-[#6B5344] leading-relaxed">{seller.highlights}</p>
                    {seller.password && (
                      <p className="text-xs font-mono text-[#8F6341]">
                        Access password: {seller.password}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F1E8DC] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#9C7350] truncate">
                      {new URL(seller.url).hostname}
                    </span>
                    <a
                      href={seller.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#4E3629] hover:text-[#FAF6F0] bg-[#F4EDE3] hover:bg-[#4E3629] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Open Yupoo</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Archive Selection */}
      {archivePieces.length > 0 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#8F6341]">
              Atelier Selection
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1E16]">
              Curated Archive Highlights
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {archivePieces.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onQuickView={onQuickView}
                onOpenQcVault={onOpenQcVault}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
