import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  formatCurrency,
  formatPlatformLabel,
  getCategoryMeta,
} from '../utils/catalog';

interface ProductQuickViewModalProps {
  item: ProductItem | null;
  onClose: () => void;
  onOpenQcVault: (item: ProductItem) => void;
  onSelectCategory?: (tabId: CategoryTabId) => void;
}

const MODAL_SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 };

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  item,
  onClose,
  onOpenQcVault,
  onSelectCategory,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const resolvedSrc =
    item?.imageUrl && retryCount > 0
      ? `${item.imageUrl}${item.imageUrl.includes('?') ? '&' : '?'}r=${retryCount}`
      : item?.imageUrl;

  useLayoutEffect(() => {
    setZoomed(false);
    setRetryCount(0);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="quick-view-backdrop"
          data-testid="product-quick-view-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/85"
          onClick={onClose}
        >
          <motion.div
            key={`quick-view-card-${item.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={MODAL_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-black border border-[#24242B] overflow-hidden grid grid-cols-1 md:grid-cols-12"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product quick view"
              className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-xl bg-black hover:bg-white text-[#F5F5F2] hover:text-black border border-[#24242B] hover:border-white flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Left Column: Flat Matte Chalk Garment Stage (Zero Gradients) */}
            <div className="md:col-span-7 relative bg-[#EFEFEB] flex flex-col items-center justify-center p-7 pt-10 sm:p-10 min-h-[250px] sm:min-h-[430px] overflow-hidden border-b md:border-b-0 md:border-r border-[#1F1F24]">
              {/* Unboxed Status Label */}
              <div className="absolute top-4 left-4 z-20 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-black">
                {item.trendStatus === 'rising'
                  ? 'NEW DROP'
                  : item.trendStatus === 'top-trending'
                    ? 'BEST SELLER'
                    : 'QC VERIFIED'}
              </div>

              {!imgLoaded && (
                <div className="absolute inset-12 rounded-2xl bg-[#DCDCD6] animate-flat-skeleton pointer-events-none" />
              )}

              <motion.img
                ref={imgRef}
                src={resolvedSrc}
                alt={item.name}
                referrerPolicy="no-referrer"
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  if (retryCount < 1) setRetryCount((c) => c + 1);
                }}
                animate={{ scale: zoomed ? 1.68 : 1, opacity: imgLoaded ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                onClick={() => setZoomed((z) => !z)}
                className={`relative z-10 max-h-[210px] sm:max-h-[360px] w-auto object-contain mix-blend-multiply ${
                  zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              />

              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="absolute bottom-4 left-4 z-20 rounded-xl inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 bg-black hover:bg-[#18181B] text-xs font-mono font-bold uppercase text-white transition-colors cursor-pointer"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset zoom</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Zoom photo</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Pure Black Contiguous Purchase Module */}
            <div className="md:col-span-5 p-5 pb-7 sm:p-7 flex flex-col justify-between gap-5 overflow-y-auto max-h-[54vh] md:max-h-[90vh] pb-safe bg-black">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#71717A] pr-10">
                  <span className="text-white">{item.brand}</span>
                  <span aria-hidden="true">/</span>
                  {onSelectCategory ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(item.category);
                        onClose();
                      }}
                      className="hover:text-white transition-colors cursor-pointer normal-case font-sans font-medium"
                    >
                      {getCategoryMeta(item.category).label}
                    </button>
                  ) : (
                    <span className="normal-case font-sans font-medium">
                      {getCategoryMeta(item.category).label}
                    </span>
                  )}
                </div>

                <h2
                  id="quick-view-title"
                  className="font-display text-2xl sm:text-[30px] font-bold text-[#F5F5F2] leading-[1.08] tracking-[-0.02em]"
                >
                  {item.name}
                </h2>

                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl sm:text-3xl font-bold text-[#F5F5F2] tabular-nums">
                    {formatCurrency(item.price)}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#34D399] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Direct USFans</span>
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2.5 pt-4 border-t border-[#1F1F24] text-xs">
                  <div className="rounded-xl bg-[#0B0B0F] border border-[#1E1E24] p-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#71717A]">
                      Verified seller
                    </dt>
                    <dd className="font-semibold text-[#F5F5F2] mt-1 truncate">
                      {item.sourceSite || 'Curated Seller'}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#0B0B0F] border border-[#1E1E24] p-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#71717A]">
                      Source
                    </dt>
                    <dd className="font-mono font-bold text-[#F5F5F2] mt-1 truncate">
                      {formatPlatformLabel(item.platform)}{' '}
                      {item.itemId ? `#${item.itemId.slice(-6)}` : ''}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Action Stack (Zero Cart/Haul Button) */}
              <div className="space-y-2.5 pt-2">
                <a
                  href={item.usfansUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] rounded-xl inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-mono font-bold uppercase tracking-[0.08em] text-black bg-white hover:bg-[#E4E4E7] transition-colors"
                >
                  <span>Buy on USFANS</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const target = item;
                    onClose();
                    onOpenQcVault(target);
                  }}
                  className="w-full min-h-[44px] rounded-xl inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#34D399] bg-[#0B1914] hover:bg-[#10B981] hover:text-black border border-[#14533C] hover:border-[#10B981] transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>View Real QC Photos</span>
                  <FolderOpen className="w-4 h-4 opacity-80" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {item.yupooUrl && (
                    <a
                      href={item.yupooUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D4D4D8] bg-[#0B0B0F] hover:bg-[#16161B] hover:text-white border border-[#1E1E24] transition-colors truncate"
                    >
                      <span className="truncate">
                        {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw)' : 'Yupoo Album'}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#71717A]" aria-hidden="true" />
                    </a>
                  )}
                  {item.referenceUrl && (
                    <a
                      href={item.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D4D4D8] bg-[#0B0B0F] hover:bg-[#16161B] hover:text-white border border-[#1E1E24] transition-colors truncate"
                    >
                      <span className="truncate">{formatPlatformLabel(item.platform)}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#71717A]" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
