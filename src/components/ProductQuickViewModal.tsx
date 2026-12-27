import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Flame,
  FolderOpen,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  formatCurrency,
  formatPlatformLabel,
  getCategoryMeta,
  isTransparentCutoutImage,
} from '../utils/catalog';

interface ProductQuickViewModalProps {
  item: ProductItem | null;
  onClose: () => void;
  onOpenQcVault: (item: ProductItem) => void;
  onSelectCategory?: (tabId: CategoryTabId) => void;
}

const MODAL_SPRING = { type: 'spring' as const, stiffness: 360, damping: 30 };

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
  const isTransparent = isTransparentCutoutImage(item?.imageUrl);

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
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#2C1E16]/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            key={`quick-view-card-${item.id}`}
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={MODAL_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] bg-[#FFFDF9] rounded-t-[28px] sm:rounded-[30px] border border-[#E6DAC7] shadow-[0_32px_84px_rgba(44,30,22,0.3)] overflow-hidden grid grid-cols-1 md:grid-cols-12"
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-30 w-10 h-1 rounded-full bg-[#C7B29B]" aria-hidden="true" />

            {/* Close Button (44px touch target) */}
            <motion.button
              type="button"
              whileHover={{ rotate: 90 }}
              whileTap={{ scale: 0.92 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              aria-label="Close product quick view"
              className="absolute top-3.5 right-3.5 z-20 w-11 h-11 rounded-full bg-[#FFFDF9]/92 hover:bg-[#F4EDE3] text-[#6B5344] hover:text-[#2C1E16] border border-[#E6DAC7] shadow-xs flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
            >
              <X className="w-4 h-4" />
            </motion.button>

            {/* Left Column: Zoomable Warm Travertine Studio Stage */}
            <div className="md:col-span-7 relative bg-[#F4EDE3] flex flex-col items-center justify-center p-7 pt-9 sm:p-10 min-h-[250px] sm:min-h-[400px] overflow-hidden">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 44%, rgba(255,253,249,0.97) 0%, rgba(244,237,227,0) 72%)',
                }}
                aria-hidden="true"
              />

              {/* Single discreet atelier badge */}
              <div className="absolute top-4 left-4 z-20">
                {item.trendStatus === 'top-trending' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4E3629] text-[#FAF6F0] text-xs font-semibold shadow-xs">
                    <Flame className="w-3.5 h-3.5 text-[#DFB990]" aria-hidden="true" />
                    <span>Best Seller</span>
                  </span>
                ) : item.trendStatus === 'rising' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#9A714F] text-[#FFFDF9] text-xs font-semibold shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 text-[#F5E6D3]" aria-hidden="true" />
                    <span>New</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF9] text-[#2D5A43] border border-[#D4E4DA] text-xs font-semibold shadow-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2D5A43]" aria-hidden="true" />
                    <span>QC Verified</span>
                  </span>
                )}
              </div>

              {!imgLoaded && (
                <div className="absolute inset-12 rounded-3xl bg-[#E8DEC9]/70 animate-skeleton pointer-events-none" />
              )}

              <div
                className="absolute bottom-8 left-1/2 -translate-x-1/2 w-3/5 h-5 rounded-full bg-[#4E3629]/[0.1] blur-lg pointer-events-none"
                aria-hidden="true"
              />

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
                className={`relative z-10 max-h-[220px] sm:max-h-[360px] w-auto object-contain mix-blend-multiply ${
                  isTransparent ? 'product-cutout-shadow-lg' : 'brightness-[1.03] contrast-[1.03]'
                } ${zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
              />

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setZoomed((z) => !z)}
                className="absolute bottom-4 left-4 z-20 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#FFFDF9]/95 hover:bg-white text-xs font-semibold text-[#4E3629] border border-[#E5D7C3] shadow-xs transition-colors cursor-pointer"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5 text-[#8F6341]" aria-hidden="true" />
                    <span>Reset zoom</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5 text-[#8F6341]" aria-hidden="true" />
                    <span>Zoom photo</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Right Column: Contiguous Purchase Module */}
            <div className="md:col-span-5 p-5 pb-7 sm:p-7 flex flex-col justify-between gap-5 overflow-y-auto max-h-[54vh] md:max-h-[90vh] pb-safe">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-[#8E7666] pr-10">
                  <span className="text-[#8F6341] uppercase">{item.brand}</span>
                  <span aria-hidden="true">·</span>
                  {onSelectCategory ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(item.category);
                        onClose();
                      }}
                      className="hover:text-[#2C1E16] transition-colors cursor-pointer"
                    >
                      {getCategoryMeta(item.category).label}
                    </button>
                  ) : (
                    <span>{getCategoryMeta(item.category).label}</span>
                  )}
                </div>

                <h2
                  id="quick-view-title"
                  className="font-display text-3xl sm:text-[32px] font-semibold text-[#2C1E16] leading-[1.08] tracking-tight"
                >
                  {item.name}
                </h2>

                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#2C1E16] tabular-nums">
                    {formatCurrency(item.price)}
                  </span>
                  <span className="text-xs font-semibold text-[#2D5A43] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Direct USFans link</span>
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-[#EFE6DA] text-xs">
                  <div className="bg-[#FAF6F0] border border-[#EFE6DA] rounded-2xl p-3">
                    <dt className="text-[#8E7666]">Verified seller</dt>
                    <dd className="font-semibold text-[#2C1E16] mt-0.5 truncate">
                      {item.sourceSite || 'Curated Seller'}
                    </dd>
                  </div>
                  <div className="bg-[#FAF6F0] border border-[#EFE6DA] rounded-2xl p-3">
                    <dt className="text-[#8E7666]">Source</dt>
                    <dd className="font-mono font-semibold text-[#2C1E16] mt-0.5 truncate">
                      {formatPlatformLabel(item.platform)}{' '}
                      {item.itemId ? `#${item.itemId.slice(-6)}` : ''}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Direct Action Stack (48px primary touch targets) */}
              <div className="space-y-2.5 pt-2">
                <motion.a
                  href={item.usfansUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-shine w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl shadow-[0_10px_24px_rgba(78,54,41,0.24)] transition-colors"
                >
                  <span>Buy on USFANS</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </motion.a>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    const target = item;
                    onClose();
                    onOpenQcVault(target);
                  }}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#2D5A43] bg-[#EEF5F0] hover:bg-[#DFECE3] border border-[#CFE2D6] rounded-2xl transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>View Real QC Photos</span>
                  <FolderOpen className="w-4 h-4 opacity-75" aria-hidden="true" />
                </motion.button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {item.yupooUrl && (
                    <a
                      href={item.yupooUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F1E7DA] border border-[#E6DAC7] rounded-xl transition-colors truncate"
                    >
                      <span className="truncate">
                        {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw)' : 'Yupoo Album'}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#8F6341]" aria-hidden="true" />
                    </a>
                  )}
                  {item.referenceUrl && (
                    <a
                      href={item.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F1E7DA] border border-[#E6DAC7] rounded-xl transition-colors truncate"
                    >
                      <span className="truncate">{formatPlatformLabel(item.platform)}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#8F6341]" aria-hidden="true" />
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
