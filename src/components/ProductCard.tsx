import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Eye, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import { formatCurrency, getCategoryMeta } from '../utils/catalog';

interface ProductCardProps {
  item: ProductItem;
  index?: number;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
  onSelectCategory?: (tabId: CategoryTabId) => void;
  showCategory?: boolean;
  testId?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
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

  const statusSignal =
    item.trendStatus === 'rising'
      ? { label: 'NEW', colorClass: 'text-white' }
      : item.trendStatus === 'top-trending'
        ? { label: 'TOP', colorClass: 'text-[#D4D4D8]' }
        : { label: 'QC', colorClass: 'text-[#34D399]' };

  return (
    <article
      data-testid={testId}
      className="group relative rounded-2xl bg-[#0A0A0D] hover:bg-[#111115] flex flex-col border border-[#1E1E24] hover:border-white/35 p-2.5 sm:p-3.5 transition-all duration-150 overflow-hidden"
    >
      {/* Top Meta Strip */}
      <div className="px-1 pb-2.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono tracking-[0.04em]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-white font-semibold uppercase truncate">{item.brand}</span>
          {showCategory ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 min-w-0 text-[#71717A]">
              <span aria-hidden="true">·</span>
              {onSelectCategory ? (
                <button
                  type="button"
                  onClick={() => onSelectCategory(item.category)}
                  className="hover:text-white transition-colors truncate cursor-pointer font-sans"
                >
                  {getCategoryMeta(item.category).label}
                </button>
              ) : (
                <span className="truncate font-sans">
                  {getCategoryMeta(item.category).label}
                </span>
              )}
            </span>
          ) : item.sourceSite ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 min-w-0 text-[#71717A]">
              <span aria-hidden="true">·</span>
              <span className="truncate font-sans">{item.sourceSite}</span>
            </span>
          ) : null}
        </div>

        <span className={`font-semibold shrink-0 ${statusSignal.colorClass}`}>
          {statusSignal.label}
        </span>
      </div>

      {/* Inset Rounded Matte Chalk Studio Stage (Zero Gradients, Generous Breathing Room) */}
      <div className="relative aspect-square w-full rounded-xl bg-[#EFEFEB] overflow-hidden">
        <button
          type="button"
          onClick={() => onQuickView(item)}
          aria-label={`Quick view ${item.name}`}
          className="relative w-full h-full flex items-center justify-center p-4 sm:p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white cursor-pointer"
        >
          {!imgLoaded && !imgFailed && (
            <div
              className="absolute inset-4 rounded-lg bg-[#DCDCD6] animate-flat-skeleton pointer-events-none"
              aria-hidden="true"
            />
          )}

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
              className={`relative z-10 max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-200 ease-out group-hover:scale-106 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-1.5 text-[#71717A]">
              <ImageIcon className="w-6 h-6" aria-hidden="true" />
              <span className="text-[11px] font-medium">No photo</span>
            </div>
          )}

          {/* Rounded High-Contrast Desktop Hover Quick View Bar */}
          <span className="hidden sm:flex absolute inset-x-2.5 bottom-2.5 z-20 rounded-lg items-center justify-center gap-1.5 py-2 bg-black text-white text-[11px] font-semibold opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150">
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quick View</span>
          </span>
        </button>
      </div>

      {/* Product Title + Tabular Price & Rounded Actions */}
      <div className="pt-3.5 px-1 flex-1 flex flex-col justify-between gap-3">
        <button
          type="button"
          onClick={() => onQuickView(item)}
          className="text-left w-full focus:outline-none focus-visible:underline group/title cursor-pointer"
        >
          <h3 className="font-sans text-[13px] sm:text-[13.5px] font-medium text-[#E4E4E7] group-hover/title:text-white leading-snug line-clamp-2 min-h-[2.35rem] sm:min-h-[2.45rem] transition-colors">
            {item.name}
          </h3>
        </button>

        <div className="pt-2.5 border-t border-[#1D1D24] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="font-mono text-[14.5px] sm:text-[15px] font-semibold text-white tabular-nums leading-none">
            {formatCurrency(item.price)}
          </span>

          <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => onOpenQcVault(item)}
              data-testid="open-qc-vault-btn"
              className="rounded-lg inline-flex items-center justify-center gap-1 min-h-[34px] sm:min-h-[32px] px-2.5 text-[11px] font-mono font-semibold text-[#34D399] bg-[#0B1914] hover:bg-[#10B981] hover:text-black border border-[#14533C] hover:border-[#10B981] transition-colors whitespace-nowrap cursor-pointer"
              title={`Inspect QC photos for ${item.name}`}
            >
              <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>QC</span>
            </button>

            <a
              href={item.usfansUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial rounded-lg inline-flex items-center justify-center gap-1 min-h-[34px] sm:min-h-[32px] px-3 text-[11px] font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
            >
              <span>Buy</span>
              <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
