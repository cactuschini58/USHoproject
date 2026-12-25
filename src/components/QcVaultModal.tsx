import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  ImageOff,
  Loader2,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ProductItem } from '../types/catalog';
import {
  formatCurrency,
  formatPlatformLabel,
  getCategoryMeta,
  getProductQcUrl,
} from '../utils/catalog';
import { buildQcFoldersForProduct, type QcFolder, type QcPhotoItem } from '../utils/qcVault';

interface QcVaultModalProps {
  item: ProductItem | null;
  onClose: () => void;
}

const VAULT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VAULT_SPRING = { type: 'spring' as const, stiffness: 360, damping: 30 };

export const QcVaultModal: React.FC<QcVaultModalProps> = ({ item, onClose }) => {
  const [livePhotos, setLivePhotos] = useState<string[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [openFolderId, setOpenFolderId] = useState<QcFolder['id'] | null>(null);
  const [hoveredFolderId, setHoveredFolderId] = useState<QcFolder['id'] | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [zoomed, setZoomed] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!item) return;
    setOpenFolderId(null);
    setHoveredFolderId(null);
    setLightboxIndex(null);
    setZoomed(false);
    setLivePhotos([]);
    setFailedUrls({});
    setLoadedUrls({});
    setIsLoadingLive(false);
  }, [item]);

  const qcBundle = useMemo(() => {
    if (!item) {
      return { folders: [], totalRealPhotos: 0, hasRealQcPhotos: false };
    }
    const usableLive = livePhotos.filter((u) => !failedUrls[u]);
    const sanitizedItem: ProductItem = {
      ...item,
      qcImages: item.qcImages?.filter((u) => !failedUrls[u]),
    };
    return buildQcFoldersForProduct(sanitizedItem, usableLive);
  }, [item, livePhotos, failedUrls]);

  const { folders, totalRealPhotos, hasRealQcPhotos } = qcBundle;

  const activeFolder = folders.find((f) => f.id === openFolderId) ?? null;
  const activePhotos: QcPhotoItem[] = activeFolder ? activeFolder.photos : [];
  const lightboxPhoto =
    lightboxIndex !== null && activePhotos[lightboxIndex]
      ? activePhotos[lightboxIndex]
      : null;

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
          setZoomed(false);
        } else if (openFolderId !== null) {
          setOpenFolderId(null);
        } else {
          onClose();
        }
      } else if (lightboxIndex !== null && activePhotos.length > 1) {
        if (e.key === 'ArrowRight') {
          setSlideDir(1);
          setLightboxIndex((i) => (i === null ? 0 : (i + 1) % activePhotos.length));
          setZoomed(false);
        } else if (e.key === 'ArrowLeft') {
          setSlideDir(-1);
          setLightboxIndex((i) =>
            i === null ? 0 : (i - 1 + activePhotos.length) % activePhotos.length
          );
          setZoomed(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, lightboxIndex, openFolderId, activePhotos.length, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="qc-vault-backdrop"
          data-testid="qc-vault-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qc-vault-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: VAULT_EASE }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#2C1E16]/62 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            key={`qc-vault-box-${item.id}`}
            initial={{ opacity: 0, scale: 0.95, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={VAULT_SPRING}
            className="relative w-full max-w-5xl max-h-[92vh] rounded-t-[28px] sm:rounded-[30px] overflow-hidden border border-[#E6DAC7] bg-[#FAF6F0] text-[#2C1E16] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Vault Header */}
            <header className="px-5 sm:px-6 py-4 border-b border-[#E8DEC9] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#F4EDE3] border border-[#E8DEC9] p-1.5 shrink-0 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#2D5A43]" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#2D5A43] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>QC Verified · Real Inspection</span>
                    {isLoadingLive && (
                      <span className="inline-flex items-center gap-1 text-[#8E7666] font-normal">
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        <span>Loading QC...</span>
                      </span>
                    )}
                  </div>
                  <h2
                    id="qc-vault-title"
                    className="font-display text-2xl sm:text-[26px] font-semibold text-[#2C1E16] truncate leading-tight mt-0.5"
                  >
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#6B5344] flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="text-[#2C1E16] font-semibold">{item.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getCategoryMeta(item.category).label}</span>
                    {item.sourceSite && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8F6341] font-semibold">{item.sourceSite}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#2C1E16] tabular-nums">
                      {formatCurrency(item.price)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={getProductQcUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-shine min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] bg-[#2D5A43] hover:bg-[#234835] rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>FindQC.com</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.a>
                {item.yupooUrl && (
                  <a
                    href={item.yupooUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex min-h-[42px] items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F1E7DA] border border-[#E5D7C3] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <span>
                      {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw: aaaajersey)' : 'Yupoo Album'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#8F6341]" aria-hidden="true" />
                  </a>
                )}
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ duration: 0.16 }}
                  onClick={onClose}
                  aria-label="Close QC archive"
                  className="w-11 h-11 flex items-center justify-center text-[#6B5344] hover:text-[#2C1E16] hover:bg-[#F4EDE3] rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </header>

            {/* Vault Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 pb-safe">
              <AnimatePresence mode="wait">
                {isLoadingLive && !hasRealQcPhotos ? (
                  <motion.div
                    key="stage-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-16 flex flex-col items-center justify-center gap-3 text-center"
                  >
                    <Loader2 className="w-7 h-7 text-[#8F6341] animate-spin" aria-hidden="true" />
                    <p className="font-display text-2xl font-semibold text-[#2C1E16]">
                      Loading real QC photos for {item.name}...
                    </p>
                  </motion.div>
                ) : !hasRealQcPhotos ? (
                  <motion.div
                    key="stage-external-qc"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: VAULT_EASE }}
                    className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-3xl p-6 sm:p-8 space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                      <div className="w-24 h-24 rounded-2xl bg-[#F4EDE3] border border-[#E8DEC9] p-3 flex items-center justify-center shrink-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain mix-blend-multiply product-cutout-shadow"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#8F6341] font-semibold">
                          Direct Warehouse &amp; Album Inspection
                        </p>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1E16]">
                          Inspect real QC photos for this piece
                        </h3>
                        <p className="text-sm text-[#6B5344] leading-relaxed">
                          To guarantee 100% authentic photos matching this exact item, open the verified warehouse record on FindQC.com or the seller’s official Yupoo album.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <motion.a
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.985 }}
                        href={getProductQcUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-5 rounded-2xl bg-[#EEF5F0] hover:bg-[#DFECE3] border border-[#CFE2D6] transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-sans text-sm font-semibold text-[#234835]">
                            Open FindQC Gallery
                          </p>
                          <p className="text-xs text-[#2D5A43] mt-0.5">
                            Real warehouse photos for {formatPlatformLabel(item.platform)} #
                            {item.itemId || 'listing'}
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[#2D5A43] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </motion.a>

                      {item.yupooUrl && (
                        <motion.a
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.985 }}
                          href={item.yupooUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group p-5 rounded-2xl bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] transition-colors flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-sans text-sm font-semibold text-[#2C1E16]">
                              Open {item.sourceSite || 'Seller'} Yupoo Album
                            </p>
                            <p className="text-xs text-[#6B5344] mt-0.5">
                              {item.sourceSite === 'AAAAJersey'
                                ? 'Password: aaaajersey'
                                : 'Full high-resolution seller gallery'}
                            </p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-[#8F6341] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                        </motion.a>
                      )}
                    </div>
                  </motion.div>
                ) : !activeFolder ? (
                  <motion.div
                    key="stage-folders"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: -8 }}
                    transition={{ duration: 0.22, ease: VAULT_EASE }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                      <div>
                        <h3 className="font-display text-3xl font-semibold text-[#2C1E16]">
                          QC Photo Folders
                        </h3>
                        <p className="text-sm text-[#6B5344] mt-0.5">
                          Every photo belongs strictly to this exact item. Open any folder to inspect it in detail.
                        </p>
                      </div>
                      <p className="text-xs font-mono text-[#8E7666] tabular-nums shrink-0">
                        {totalRealPhotos} QC photos loaded
                      </p>
                    </div>

                    <div
                      className={`grid grid-cols-1 gap-5 sm:gap-6 ${
                        folders.length === 1
                          ? 'md:grid-cols-1 max-w-md'
                          : folders.length === 2
                            ? 'md:grid-cols-2'
                            : 'md:grid-cols-3'
                      }`}
                    >
                      {folders.map((folder, folderIdx) => {
                        const previewShots = folder.photos.slice(0, 3);
                        const isHovered = hoveredFolderId === folder.id;
                        return (
                          <motion.button
                            key={folder.id}
                            type="button"
                            data-testid={`qc-folder-${folder.id}`}
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: folderIdx * 0.06,
                              duration: 0.28,
                              ease: VAULT_EASE,
                            }}
                            whileHover={{ y: -5 }}
                            whileTap={{ scale: 0.985 }}
                            onHoverStart={() => setHoveredFolderId(folder.id)}
                            onHoverEnd={() => setHoveredFolderId(null)}
                            onClick={() => {
                              setOpenFolderId(folder.id);
                              setLightboxIndex(null);
                            }}
                            className="group relative text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] rounded-2xl pt-5 cursor-pointer"
                          >
                            <div className="absolute top-0 left-4 w-28 h-6 rounded-t-xl bg-[#EAE0D2] border-t border-x border-[#DFD1BC] flex items-center px-3 transition-colors group-hover:bg-[#E5D3BE]">
                              <span className="text-[11px] font-mono text-[#6B5344] truncate">
                                {folder.badgeText}
                              </span>
                            </div>

                            <div className="relative rounded-2xl rounded-tl-none border border-[#DFD1BC] group-hover:border-[#B68B64] bg-[#F4EDE3] overflow-hidden shadow-sm transition-colors duration-200">
                              <div className="relative h-44 px-4 pt-5 pb-3 flex items-end justify-center overflow-hidden bg-gradient-to-b from-[#EAE0D2]/60 to-[#F4EDE3]">
                                <div className="relative w-full h-36 flex items-center justify-center">
                                  {previewShots.map((shot, idx) => {
                                    const baseTransform =
                                      previewShots.length === 1
                                        ? { x: 0, y: 0, rotate: 0, scale: 1 }
                                        : idx === 0
                                          ? { x: -26, y: 8, rotate: -6, scale: 0.96 }
                                          : idx === 1
                                            ? { x: 0, y: 0, rotate: 0, scale: 1 }
                                            : { x: 26, y: 8, rotate: 6, scale: 0.96 };
                                    const hoverTransform =
                                      previewShots.length === 1
                                        ? { x: 0, y: -10, rotate: 0, scale: 1.04 }
                                        : idx === 0
                                          ? { x: -40, y: -6, rotate: -10, scale: 1 }
                                          : idx === 1
                                            ? { x: 0, y: -12, rotate: 0, scale: 1.04 }
                                            : { x: 40, y: -6, rotate: 10, scale: 1 };
                                    return (
                                      <motion.div
                                        key={shot.id}
                                        animate={isHovered ? hoverTransform : baseTransform}
                                        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                                        style={{ zIndex: idx === 1 ? 20 : 10 }}
                                        className="absolute w-28 h-32 sm:w-32 sm:h-36 rounded-xl overflow-hidden border border-[#FFFDF9] bg-[#FFFDF9] shadow-md"
                                      >
                                        <img
                                          src={shot.src}
                                          alt=""
                                          referrerPolicy="no-referrer"
                                          onError={() =>
                                            setFailedUrls((prev) => ({
                                              ...prev,
                                              [shot.src]: true,
                                            }))
                                          }
                                          className="w-full h-full object-cover blur-[5px] scale-105 group-hover:blur-[2px] transition-[filter] duration-300"
                                        />
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="relative z-30 -mt-5 mx-2 mb-2 rounded-xl bg-[#FFFDF9] border border-[#E8DEC9] p-4 flex flex-col justify-between gap-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-display text-xl font-semibold text-[#2C1E16] group-hover:text-[#8F6341] transition-colors truncate">
                                      {folder.title}
                                    </p>
                                    <p className="text-xs text-[#6B5344] mt-0.5 line-clamp-2 leading-relaxed">
                                      {folder.subtitle}
                                    </p>
                                  </div>
                                  <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#2D5A43] flex items-center justify-center shrink-0 group-hover:bg-[#2D5A43] group-hover:text-white transition-colors duration-200">
                                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-[#F1E8DC] text-xs">
                                  <span className="font-mono text-[#8E7666] tabular-nums">
                                    {folder.photos.length} QC photos
                                  </span>
                                  <span className="font-semibold text-[#2D5A43] inline-flex items-center gap-0.5">
                                    Open folder →
                                  </span>
                                </div>
                              </div>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`stage-open-${activeFolder.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: VAULT_EASE }}
                    className="space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          data-testid="qc-back-to-folders"
                          onClick={() => {
                            setOpenFolderId(null);
                            setLightboxIndex(null);
                            setZoomed(false);
                          }}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2C1E16] bg-[#FFFDF9] hover:bg-[#F4EDE3] border border-[#E5D7C3] rounded-xl transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All folders</span>
                        </motion.button>
                        <div>
                          <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
                            {activeFolder.title}
                          </h3>
                          <p className="text-xs text-[#6B5344]">{activeFolder.subtitle}</p>
                        </div>
                      </div>

                      {folders.length > 1 && (
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F0E6D8] border border-[#E5D7C3] overflow-x-auto">
                          {folders.map((f) => {
                            const selected = f.id === activeFolder.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => {
                                  setOpenFolderId(f.id);
                                  setLightboxIndex(null);
                                  setZoomed(false);
                                }}
                                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#FFFDF9] text-[#2C1E16] shadow-xs'
                                    : 'text-[#6B5344] hover:text-[#2C1E16]'
                                }`}
                              >
                                {f.title}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div
                      data-testid="qc-opened-gallery"
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                    >
                      {activePhotos.map((photo, idx) => (
                        <motion.button
                          key={photo.id}
                          type="button"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.04, duration: 0.28, ease: VAULT_EASE }}
                          whileHover={{ y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setSlideDir(1);
                            setLightboxIndex(idx);
                            setZoomed(false);
                          }}
                          className="group text-left rounded-2xl overflow-hidden bg-[#FFFDF9] border border-[#E8DEC9] hover:border-[#B68B64] transition-colors cursor-pointer"
                        >
                          <div className="relative aspect-[4/3] bg-[#F4EDE3] overflow-hidden flex items-center justify-center">
                            {photo.src && !failedUrls[photo.src] ? (
                              <>
                                {!loadedUrls[photo.src] && (
                                  <div className="absolute inset-0 bg-[#EAE0D2] animate-skeleton" />
                                )}
                                <img
                                  src={photo.src}
                                  alt={`${item.name} — ${photo.label}`}
                                  referrerPolicy="no-referrer"
                                  onLoad={() =>
                                    setLoadedUrls((prev) => ({ ...prev, [photo.src]: true }))
                                  }
                                  onError={() =>
                                    setFailedUrls((prev) => ({ ...prev, [photo.src]: true }))
                                  }
                                  className={`w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-105 ${
                                    loadedUrls[photo.src] ? 'opacity-100' : 'opacity-0'
                                  }`}
                                />
                              </>
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 text-[#A68E7A]">
                                <ImageOff className="w-6 h-6" aria-hidden="true" />
                                <span className="text-xs">Image unavailable</span>
                              </div>
                            )}
                            <div className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#2C1E16]/75 text-[#FAF6F0] opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                            </div>
                          </div>
                          <div className="p-3.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#2C1E16] truncate">
                                {photo.label}
                              </p>
                              <p className="text-[11px] text-[#6B5344] truncate mt-0.5">
                                {photo.angleNote}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-[#8E7666] shrink-0 tabular-nums">
                              #{idx + 1}
                            </span>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Full-Resolution Animated Slide & Zoom Lightbox */}
          <AnimatePresence>
            {lightboxPhoto && lightboxIndex !== null && (
              <motion.div
                key="qc-lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-[60] bg-[#1E140E]/94 backdrop-blur-md flex flex-col items-center justify-center p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(null);
                  setZoomed(false);
                }}
              >
                <div
                  className="w-full max-w-4xl flex items-center justify-between text-[#FAF6F0] mb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <p className="text-sm font-semibold">{lightboxPhoto.label}</p>
                    <p className="text-xs text-[#D6C5B3]">
                      {lightboxPhoto.angleNote} · Photo {lightboxIndex + 1} of {activePhotos.length}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-[#FAF6F0] rounded-lg transition-colors cursor-pointer"
                    >
                      {zoomed ? (
                        <>
                          <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Fit</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Zoom 1.8x</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxIndex(null);
                        setZoomed(false);
                      }}
                      aria-label="Close zoomed QC photo"
                      className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-[#FAF6F0] rounded-lg transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="relative w-full max-w-4xl max-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl bg-black/45 border border-white/15"
                  onClick={(e) => e.stopPropagation()}
                >
                  {activePhotos.length > 1 && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      aria-label="Previous QC photo"
                      onClick={() => {
                        setSlideDir(-1);
                        setLightboxIndex((i) =>
                          i === null ? 0 : (i - 1 + activePhotos.length) % activePhotos.length
                        );
                        setZoomed(false);
                      }}
                      className="absolute left-3 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-black/70 hover:bg-black text-[#FAF6F0] border border-white/15 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </motion.button>
                  )}

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={lightboxPhoto.id}
                      src={lightboxPhoto.src}
                      alt={`${item.name} — ${lightboxPhoto.label}`}
                      referrerPolicy="no-referrer"
                      initial={{ opacity: 0, x: slideDir * 36 }}
                      animate={{ opacity: 1, x: 0, scale: zoomed ? 1.75 : 1 }}
                      exit={{ opacity: 0, x: slideDir * -36 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className={`max-h-[72vh] w-auto object-contain ${
                        zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                      }`}
                      onClick={() => setZoomed((z) => !z)}
                    />
                  </AnimatePresence>

                  {activePhotos.length > 1 && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      aria-label="Next QC photo"
                      onClick={() => {
                        setSlideDir(1);
                        setLightboxIndex((i) => (i === null ? 0 : (i + 1) % activePhotos.length));
                        setZoomed(false);
                      }}
                      className="absolute right-3 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-black/70 hover:bg-black text-[#FAF6F0] border border-white/15 cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
