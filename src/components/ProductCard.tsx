import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Eye,
  Flame,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import { formatCurrency, getCategoryMeta, isTransparentCutoutImage } from '../utils/catalog';

interface ProductCardProps {
  item: ProductItem;
  index?: number;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
  onSelectCategory?: (tabId: CategoryTabId) => void;
  showCategory?: boolean;
  testId?: string;
}

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  index = 0,
  onQuickView,
  onOpenQcVault,
  onSelectCategory,
  showCategory = false,
  testId = 'product-card',
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const resolvedSrc =
    item.imageUrl && retryCount > 0
      ? `${item.imageUrl}${item.imageUrl.includes('?') ? '&' : '?'}r=${retryCount}`
      : item.imageUrl;

  const isTransparent = isTransparentCutoutImage(item.imageUrl);

  useLayoutEffect(() => {
    setImgFailed(false);
    setRetryCount(0);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [item.imageUrl]);

  const staggerDelay = Math.min(index % 12, 8) * 0.035;

  // Single discreet atelier merchandising tag (zero badge clutter)
  const merchTag =
    item.trendStatus === 'top-trending'
      ? {
          label: 'Best Seller',
          icon: Flame,
          classes: 'bg-[#4E3629]/95 text-[#FAF6F0]',
          iconClass: 'text-[#DFB990]',
        }
      : item.trendStatus === 'rising'
        ? {
            label: 'New',
            icon: Sparkles,
            classes: 'bg-[#9A714F] text-[#FFFDF9]',
            iconClass: 'text-[#F5E6D3]',
          }
        : {
            label: 'QC Verified',
            icon: ShieldCheck,
            classes: 'bg-[#FFFDF9]/94 text-[#2D5A43] border border-[#D4E4DA]',
            iconClass: 'text-[#2D5A43]',
          };

  const TagIcon = merchTag.icon;

  return (
    <motion.article
      data-testid={testId}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.38, delay: staggerDelay, ease: CARD_EASE }}
      whileHover={{ y: -5, transition: { type: 'spring', stiffness: 340, damping: 24 } }}
      className="group relative bg-[#FFFDF9] rounded-[26px] border border-[#E8DEC9] hover:border-[#C29B75] shadow-[0_3px_14px_rgba(44,30,22,0.035)] hover:shadow-[0_22px_44px_rgba(44,30,22,0.1)] transition-[border-color,box-shadow] duration-300 flex flex-col overflow-hidden"
    >
      {/* Warm Travertine Atelier Studio Stage */}
      <button
        type="button"
        onClick={() => onQuickView(item)}
        aria-label={`Quick view ${item.name}`}
        className="relative aspect-[4/3] w-full bg-[#F4EDE3] overflow-hidden flex items-center justify-center p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8F6341] cursor-pointer"
      >
        {/* Warm ivory studio spotlight */}
        <div
          className="absolute inset-0 pointer-events-none opacity-90 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255,253,249,0.96) 0%, rgba(244,237,227,0) 72%)',
          }}
          aria-hidden="true"
        />

        {/* Single refined merchandising tag */}
        <span
          className={`absolute top-3 left-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-tight backdrop-blur-xs shadow-2xs ${merchTag.classes}`}
        >
          <TagIcon className={`w-3 h-3 shrink-0 ${merchTag.iconClass}`} aria-hidden="true" />
          <span>{merchTag.label}</span>
        </span>

        {/* Smooth warm shimmer skeleton */}
        {!imgLoaded && !imgFailed && (
          <div
            className="absolute inset-5 rounded-2xl bg-[#EAE0D2]/75 animate-skeleton pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* Warm grounding floor shadow */}
        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-2/3 h-4 rounded-full bg-[#4E3629]/[0.09] blur-md transition-transform duration-300 ease-out group-hover:scale-115 pointer-events-none"
          aria-hidden="true"
        />

        {resolvedSrc && !imgFailed ? (
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={item.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              if (retryCount < 1) {
                setRetryCount((c) => c + 1);
              } else {
                setImgFailed(true);
              }
            }}
            className={`relative z-10 max-h-full max-w-full object-contain mix-blend-multiply ${
              isTransparent
                ? 'product-cutout-shadow transition-all duration-300 ease-out will-change-transform group-hover:scale-[1.09] group-hover:-rotate-2'
                : 'brightness-[1.03] contrast-[1.03] transition-[transform,opacity] duration-300 ease-out group-hover:scale-[1.08] group-hover:-rotate-2'
            } ${imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
          />
        ) : (
          <div className="relative z-10 flex flex-col items-center gap-1.5 text-[#A68E7A]">
            <ImageIcon className="w-7 h-7" aria-hidden="true" />
            <span className="text-xs font-medium">No photo</span>
          </div>
        )}

        {/* Glide-up Quick View action pill on hover (desktop) */}
        <span className="hidden sm:inline-flex absolute bottom-3 left-1/2 -translate-x-1/2 z-20 items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#3A271D]/92 text-[#FAF6F0] text-xs font-semibold tracking-tight opacity-0 translate-y-2.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 ease-out whitespace-nowrap shadow-md">
          <Eye className="w-3.5 h-3.5 text-[#DFB990]" aria-hidden="true" />
          <span>Quick View</span>
        </span>
      </button>

      {/* Product Metadata + Tabular Price & Touch-Friendly CTAs */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.04em] text-[#8E7666] truncate">
            <span className="text-[#8F6341] font-semibold truncate">{item.brand}</span>
            {showCategory ? (
              <>
                <span aria-hidden="true">·</span>
                {onSelectCategory ? (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(item.category)}
                    className="hover:text-[#2C1E16] transition-colors truncate cursor-pointer"
                  >
                    {getCategoryMeta(item.category).label}
                  </button>
                ) : (
                  <span className="truncate">{getCategoryMeta(item.category).label}</span>
                )}
              </>
            ) : item.sourceSite ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.sourceSite}</span>
              </>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onQuickView(item)}
            className="text-left w-full focus:outline-none focus-visible:underline group/title cursor-pointer"
          >
            <h3 className="font-sans text-[15px] font-semibold text-[#2C1E16] group-hover/title:text-[#8F6341] transition-colors leading-snug line-clamp-2 min-h-[2.625rem]">
              {item.name}
            </h3>
          </button>
        </div>

        <div className="pt-3.5 border-t border-[#F1E8DC] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block font-mono text-[17px] font-semibold text-[#2C1E16] tabular-nums leading-none">
              {formatCurrency(item.price)}
            </span>
            <span className="block text-[10.5px] font-medium text-[#8E7666] mt-1">
              Direct USFans
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onOpenQcVault(item)}
              data-testid="open-qc-vault-btn"
              className="inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-semibold text-[#2D5A43] bg-[#EEF5F0] hover:bg-[#DFECE3] border border-[#CFE2D6] rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5A43]"
              title={`Inspect QC photos for ${item.name}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>QC</span>
            </motion.button>

            <motion.a
              href={item.usfansUrl}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className="btn-shine inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-[36px] px-3.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] group-hover:bg-[#8F6341] hover:!bg-[#754F32] rounded-xl shadow-[0_4px_12px_rgba(78,54,41,0.18)] transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
            >
              <span>Buy</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </motion.a>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
