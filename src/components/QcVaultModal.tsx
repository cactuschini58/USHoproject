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
const VAULT_SPRING = { type: 'spring' as const, stiffness: 360, damping: 32 };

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
          transition={{ duration: 0.16, ease: VAULT_EASE }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/85"
          onClick={onClose}
        >
          <motion.div
            key={`qc-vault-box-${item.id}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={VAULT_SPRING}
            className="relative w-full max-w-5xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden border border-[#24242B] bg-black text-[#F5F5F2] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Vault Header */}
            <header className="px-5 sm:px-6 py-4 border-b border-[#1F1F24] bg-[#0A0A0D] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#EFEFEB] border border-[#24242B] p-1 shrink-0 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-black" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#34D399] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>QC Verified · Real Inspection</span>
                    {isLoadingLive && (
                      <span className="inline-flex items-center gap-1 text-[#A1A1AA] font-normal">
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        <span>Loading QC...</span>
                      </span>
                    )}
                  </div>
                  <h2
                    id="qc-vault-title"
                    className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F2] truncate leading-tight mt-0.5 tracking-[-0.015em]"
                  >
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#A1A1AA] flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="text-white font-mono font-bold uppercase">{item.brand}</span>
                    <span aria-hidden="true">/</span>
                    <span>{getCategoryMeta(item.category).label}</span>
                    {item.sourceSite && (
                      <>
                        <span aria-hidden="true">/</span>
                        <span className="text-[#F5F5F2] font-semibold">{item.sourceSite}</span>
                      </>
                    )}
                    <span aria-hidden="true">/</span>
                    <span className="font-mono font-bold text-[#F5F5F2] tabular-nums">
                      {formatCurrency(item.price)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getProductQcUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-bold uppercase text-black bg-[#10B981] hover:bg-[#34D399] transition-colors whitespace-nowrap"
                >
                  <span>FindQC.com</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                {item.yupooUrl && (
                  <a
                    href={item.yupooUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex min-h-[40px] rounded-xl items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F5F5F2] bg-black hover:bg-[#16161B] border border-[#24242B] transition-colors whitespace-nowrap"
                  >
                    <span>
                      {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw: aaaajersey)' : 'Yupoo Album'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#71717A]" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close QC archive"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-black hover:bg-white border border-[#24242B] hover:border-white cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Vault Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 pb-safe bg-black">
              <AnimatePresence mode="wait">
                {isLoadingLive && !hasRealQcPhotos ? (
                  <motion.div
                    key="stage-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-16 flex flex-col items-center justify-center gap-3 text-center"
                  >
                    <Loader2 className="w-7 h-7 text-white animate-spin" aria-hidden="true" />
                    <p className="font-display text-xl font-bold text-[#F5F5F2]">
                      Loading real QC photos for {item.name}...
                    </p>
                  </motion.div>
                ) : !hasRealQcPhotos ? (
                  <motion.div
                    key="stage-external-qc"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: VAULT_EASE }}
                    className="rounded-2xl bg-[#0A0A0D] border border-[#1E1E24] p-6 sm:p-8 space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                      <div className="w-24 h-24 rounded-2xl bg-[#EFEFEB] border border-[#24242B] p-2.5 flex items-center justify-center shrink-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#34D399] font-bold">
                          Direct Warehouse &amp; Album Inspection
                        </p>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F2] tracking-[-0.02em]">
                          Inspect real QC photos for this piece
                        </h3>
                        <p className="text-sm text-[#A1A1AA] leading-relaxed">
                          To guarantee 100% authentic photos matching this exact item, open the verified warehouse record on FindQC.com or the seller’s official Yupoo album.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <a
                        href={getProductQcUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-2xl p-5 bg-[#0B1914] hover:bg-[#10B981] border border-[#14533C] hover:border-[#10B981] transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-sans text-sm font-bold text-[#34D399] group-hover:text-black">
                            Open FindQC Gallery
                          </p>
                          <p className="text-xs text-[#A7F3D0] group-hover:text-black/80 mt-0.5">
                            Real warehouse photos for {formatPlatformLabel(item.platform)} #
                            {item.itemId || 'listing'}
                          </p>
                        </div>
                        <ExternalLink
                          className="w-4 h-4 text-[#34D399] group-hover:text-black shrink-0"
                          aria-hidden="true"
                        />
                      </a>

                      {item.yupooUrl && (
                        <a
                          href={item.yupooUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group rounded-2xl p-5 bg-black hover:bg-[#141418] border border-[#24242B] hover:border-white transition-colors flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-sans text-sm font-bold text-[#F5F5F2] group-hover:text-white">
                              Open {item.sourceSite || 'Seller'} Yupoo Album
                            </p>
                            <p className="text-xs text-[#A1A1AA] mt-0.5">
                              {item.sourceSite === 'AAAAJersey'
                                ? 'Password: aaaajersey'
                                : 'Full high-resolution seller gallery'}
                            </p>
                          </div>
                          <ExternalLink
                            className="w-4 h-4 text-[#A1A1AA] group-hover:text-white shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </motion.div>
                ) : !activeFolder ? (
                  <motion.div
                    key="stage-folders"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: VAULT_EASE }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                      <div>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F2] tracking-[-0.02em]">
                          QC Photo Folders
                        </h3>
                        <p className="text-sm text-[#A1A1AA] mt-0.5">
                          Every photo belongs strictly to this exact item. Open any folder to inspect it in detail.
                        </p>
                      </div>
                      <p className="text-xs font-mono text-white font-bold tabular-nums shrink-0">
                        {totalRealPhotos} QC photos loaded
                      </p>
                    </div>

                    <div
                      className={`grid grid-cols-1 gap-6 ${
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
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: folderIdx * 0.04,
                              duration: 0.22,
                              ease: VAULT_EASE,
                            }}
                            onHoverStart={() => setHoveredFolderId(folder.id)}
                            onHoverEnd={() => setHoveredFolderId(null)}
                            onClick={() => {
                              setOpenFolderId(folder.id);
                              setLightboxIndex(null);
                            }}
                            className="group relative text-left rounded-2xl focus:outline-none focus-visible:ring-1 focus-visible:ring-white pt-5 cursor-pointer"
                          >
                            <div className="absolute top-0 left-3 w-32 h-6 rounded-t-xl bg-[#141418] border-t border-x border-[#24242B] flex items-center px-3 transition-colors group-hover:bg-white group-hover:border-white">
                              <span className="text-[10px] font-mono font-bold text-[#A1A1AA] group-hover:text-black truncate">
                                {folder.badgeText}
                              </span>
                            </div>

                            <div className="relative rounded-2xl border border-[#24242B] group-hover:border-white bg-[#0B0B0F] overflow-hidden transition-colors duration-150">
                              {/* Pure Flat Preview Area (Zero Gradients) */}
                              <div className="relative h-44 px-4 pt-5 pb-3 flex items-end justify-center overflow-hidden bg-[#121216]">
                                <div className="relative w-full h-36 flex items-center justify-center">
                                  {previewShots.map((shot, idx) => {
                                    const baseTransform =
                                      previewShots.length === 1
                                        ? { x: 0, y: 0, rotate: 0, scale: 1 }
                                        : idx === 0
                                          ? { x: -24, y: 6, rotate: -5, scale: 0.96 }
                                          : idx === 1
                                            ? { x: 0, y: 0, rotate: 0, scale: 1 }
                                            : { x: 24, y: 6, rotate: 5, scale: 0.96 };
                                    const hoverTransform =
                                      previewShots.length === 1
                                        ? { x: 0, y: -8, rotate: 0, scale: 1.04 }
                                        : idx === 0
                                          ? { x: -36, y: -4, rotate: -8, scale: 1 }
                                          : idx === 1
                                            ? { x: 0, y: -10, rotate: 0, scale: 1.04 }
                                            : { x: 36, y: -4, rotate: 8, scale: 1 };
                                    return (
                                      <motion.div
                                        key={shot.id}
                                        animate={isHovered ? hoverTransform : baseTransform}
                                        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                                        style={{ zIndex: idx === 1 ? 20 : 10 }}
                                        className="absolute w-28 h-32 sm:w-32 sm:h-36 rounded-xl overflow-hidden border border-[#24242B] bg-black"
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
                                          className="w-full h-full object-cover"
                                        />
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="relative z-30 border-t border-[#1E1E24] bg-[#0A0A0D] p-4 flex flex-col justify-between gap-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-display text-lg font-bold text-[#F5F5F2] truncate">
                                      {folder.title}
                                    </p>
                                    <p className="text-xs text-[#A1A1AA] mt-0.5 line-clamp-2 leading-relaxed">
                                      {folder.subtitle}
                                    </p>
                                  </div>
                                  <div className="w-8 h-8 rounded-lg bg-[#0B1914] border border-[#14533C] text-[#34D399] flex items-center justify-center shrink-0 group-hover:bg-white group-hover:border-white group-hover:text-black transition-colors duration-150">
                                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-[#1A1A20] text-xs">
                                  <span className="font-mono text-[#71717A] tabular-nums">
                                    {folder.photos.length} QC photos
                                  </span>
                                  <span className="font-mono font-bold text-white">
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
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: VAULT_EASE }}
                    className="space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          data-testid="qc-back-to-folders"
                          onClick={() => {
                            setOpenFolderId(null);
                            setLightboxIndex(null);
                            setZoomed(false);
                          }}
                          className="min-h-[40px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-bold uppercase text-[#F5F5F2] bg-[#0A0A0D] hover:bg-white hover:text-black border border-[#24242B] hover:border-white transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All folders</span>
                        </button>
                        <div>
                          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F2]">
                            {activeFolder.title}
                          </h3>
                          <p className="text-xs text-[#A1A1AA]">{activeFolder.subtitle}</p>
                        </div>
                      </div>

                      {folders.length > 1 && (
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A0A0D] border border-[#1E1E24] overflow-x-auto">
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
                                className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-white text-black'
                                    : 'text-[#A1A1AA] hover:text-white'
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
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                    >
                      {activePhotos.map((photo, idx) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => {
                            setSlideDir(1);
                            setLightboxIndex(idx);
                            setZoomed(false);
                          }}
                          className="group text-left rounded-2xl overflow-hidden bg-[#0A0A0D] border border-[#1E1E24] hover:border-white transition-colors cursor-pointer"
                        >
                          <div className="relative aspect-[4/3] bg-[#141418] overflow-hidden flex items-center justify-center">
                            {photo.src && !failedUrls[photo.src] ? (
                              <>
                                {!loadedUrls[photo.src] && (
                                  <div className="absolute inset-0 bg-[#1F1F24] animate-flat-skeleton" />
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
                                  className={`w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-105 ${
                                    loadedUrls[photo.src] ? 'opacity-100' : 'opacity-0'
                                  }`}
                                />
                              </>
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 text-[#71717A]">
                                <ImageOff className="w-6 h-6" aria-hidden="true" />
                                <span className="text-xs">Image unavailable</span>
                              </div>
                            )}
                            <div className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                            </div>
                          </div>
                          <div className="p-3.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#F5F5F2] truncate">
                                {photo.label}
                              </p>
                              <p className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
                                {photo.angleNote}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-[#71717A] shrink-0 tabular-nums">
                              #{idx + 1}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Full-Resolution Flat Black Lightbox */}
          <AnimatePresence>
            {lightboxPhoto && lightboxIndex !== null && (
              <motion.div
                key="qc-lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(null);
                  setZoomed(false);
                }}
              >
                <div
                  className="w-full max-w-4xl flex items-center justify-between text-white mb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <p className="text-sm font-semibold">{lightboxPhoto.label}</p>
                    <p className="text-xs font-mono text-[#A1A1AA]">
                      {lightboxPhoto.angleNote} · Photo {lightboxIndex + 1} of {activePhotos.length}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className="min-h-[40px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-bold uppercase bg-[#141418] hover:bg-white text-white hover:text-black border border-[#24242B] transition-colors cursor-pointer"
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
                      className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#141418] hover:bg-white text-white hover:text-black border border-[#24242B] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="relative w-full max-w-4xl max-h-[75vh] rounded-2xl flex items-center justify-center overflow-hidden bg-black border border-[#24242B]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {activePhotos.length > 1 && (
                    <button
                      type="button"
                      aria-label="Previous QC photo"
                      onClick={() => {
                        setSlideDir(-1);
                        setLightboxIndex((i) =>
                          i === null ? 0 : (i - 1 + activePhotos.length) % activePhotos.length
                        );
                        setZoomed(false);
                      }}
                      className="absolute left-3 z-10 w-11 h-11 rounded-xl flex items-center justify-center bg-black hover:bg-white text-white hover:text-black border border-[#24242B] cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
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
                    <button
                      type="button"
                      aria-label="Next QC photo"
                      onClick={() => {
                        setSlideDir(1);
                        setLightboxIndex((i) => (i === null ? 0 : (i + 1) % activePhotos.length));
                        setZoomed(false);
                      }}
                      className="absolute right-3 z-10 w-11 h-11 rounded-xl flex items-center justify-center bg-black hover:bg-white text-white hover:text-black border border-[#24242B] cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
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
