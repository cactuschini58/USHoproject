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
  const [zoomed, setZoomed] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});

  // Fetch live per-item Yupoo/Weidian QC photos when local backend is available
  useEffect(() => {
    if (!item) return;
    setOpenFolderId(null);
    setHoveredFolderId(null);
    setLightboxIndex(null);
    setZoomed(false);
    setLivePhotos([]);
    setFailedUrls({});
    setLoadedUrls({});

    const isStaticGithubPages =
      typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

    if (isStaticGithubPages) {
      setIsLoadingLive(false);
      return;
    }

    const params = new URLSearchParams();
    if (item.yupooUrl) params.set('yupooUrl', item.yupooUrl);
    if (item.itemId) params.set('itemId', item.itemId);
    if (item.platform) params.set('platform', item.platform);

    if (!params.toString()) {
      setIsLoadingLive(false);
      return;
    }

    let cancelled = false;
    setIsLoadingLive(true);
    fetch(`/api/qc-photos?${params.toString()}`)
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json() : null;
      })
      .then((data) => {
        if (cancelled) return;
        if (data && Array.isArray(data.photos) && data.photos.length > 0) {
          setLivePhotos(data.photos as string[]);
        }
      })
      .catch(() => {
        // Keep bundled per-item Weidian QC photos if present
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLive(false);
      });

    return () => {
      cancelled = true;
    };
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

  // Keyboard navigation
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
          setLightboxIndex((i) => (i === null ? 0 : (i + 1) % activePhotos.length));
          setZoomed(false);
        } else if (e.key === 'ArrowLeft') {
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1C1917]/70 backdrop-blur-md"
          onClick={onClose}
        >
          {/* Warm Cream & White Archival QC Vault Container */}
          <motion.div
            key={`qc-vault-box-${item.id}`}
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={VAULT_SPRING}
            className="relative w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden border border-[#E7DFD2] bg-[#FAF7F2] text-[#1C1917] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Vault Header */}
            <header className="px-5 sm:px-6 py-4 border-b border-[#E7DFD2] bg-white flex flex-wrap items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#E7DFD2] p-1 shrink-0 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#2F5D46]" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#2F5D46] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Authentic QC Inspection</span>
                    {isLoadingLive && (
                      <span className="inline-flex items-center gap-1 text-[#78716C] font-normal">
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        <span>Loading seller QC...</span>
                      </span>
                    )}
                  </div>
                  <h2
                    id="qc-vault-title"
                    className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] truncate mt-0.5"
                  >
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#6B6258] flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="text-[#1C1917] font-medium">{item.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getCategoryMeta(item.category).label}</span>
                    {item.sourceSite && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8B5E34] font-medium">{item.sourceSite}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#1C1917] tabular-nums">
                      {formatCurrency(item.price)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#78716C]">
                      {formatPlatformLabel(item.platform)} #{item.itemId?.slice(-6) || 'ID'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getProductQcUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#2F5D46] hover:bg-[#234735] rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>FindQC.com</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                {item.yupooUrl && (
                  <a
                    href={item.yupooUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <span>
                      {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw: aaaajersey)' : 'Yupoo Album'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close QC archive"
                  className="p-2 text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3ECE1] rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Vault Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7">
              <AnimatePresence mode="wait">
                {isLoadingLive && !hasRealQcPhotos ? (
                  <motion.div
                    key="stage-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-16 flex flex-col items-center justify-center gap-3 text-center"
                  >
                    <Loader2 className="w-7 h-7 text-[#8B5E34] animate-spin" aria-hidden="true" />
                    <p className="font-display text-xl font-semibold text-[#1C1917]">
                      Fetching real QC photos for {item.name}...
                    </p>
                    <p className="text-xs text-[#6B6258]">
                      Loading inspection photos directly from {item.sourceSite || 'the seller album'}.
                    </p>
                  </motion.div>
                ) : !hasRealQcPhotos ? (
                  /* HONEST DIRECT EXTERNAL QC LAUNCHER — NEVER RANDOM IMAGES */
                  <motion.div
                    key="stage-external-qc"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-white border border-[#E7DFD2] rounded-2xl p-6 sm:p-8 space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                      <div className="w-24 h-24 rounded-2xl bg-[#FAF7F2] border border-[#E7DFD2] p-3 flex items-center justify-center shrink-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#8B5E34]">
                          Direct Warehouse &amp; Album QC
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                          Inspect live QC photos for this exact piece
                        </h3>
                        <p className="text-sm text-[#57534E] leading-relaxed">
                          To guarantee 100% accurate inspection photos (and never show unrelated items), open this piece’s verified warehouse log on FindQC.com or the seller’s official Yupoo album below.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <a
                        href={getProductQcUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-5 rounded-2xl bg-[#F1F6F3] hover:bg-[#E4EFE8] border border-[#CDE0D5] transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-sans text-sm font-semibold text-[#1D3E2E]">
                            Open FindQC Warehouse Gallery
                          </p>
                          <p className="text-xs text-[#3C6650] mt-0.5">
                            Real agent warehouse photos for {formatPlatformLabel(item.platform)} #
                            {item.itemId || 'listing'}
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[#2F5D46] shrink-0" aria-hidden="true" />
                      </a>

                      {item.yupooUrl && (
                        <a
                          href={item.yupooUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group p-5 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E7DFD2] transition-colors flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-sans text-sm font-semibold text-[#1C1917]">
                              Open {item.sourceSite || 'Seller'} Yupoo QC Album
                            </p>
                            <p className="text-xs text-[#6B6258] mt-0.5">
                              {item.sourceSite === 'AAAAJersey'
                                ? 'Password required: aaaajersey'
                                : 'Full high-resolution seller QC gallery'}
                            </p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-[#8B5E34] shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </motion.div>
                ) : !activeFolder ? (
                  /* STAGE 1: AUTHENTIC QC FOLDERS WITH BLURRED PREVIEWS PEEKING OUT */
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
                        <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                          QC Photo Folders
                        </h3>
                        <p className="text-sm text-[#57534E] mt-0.5">
                          Every photo below belongs strictly to this exact product. Open any folder to inspect sharp full-size QC shots.
                        </p>
                      </div>
                      <p className="text-xs font-mono text-[#78716C] tabular-nums shrink-0">
                        {totalRealPhotos} real QC photos loaded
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
                            whileHover={{ y: -4 }}
                            whileTap={{ scale: 0.985 }}
                            onHoverStart={() => setHoveredFolderId(folder.id)}
                            onHoverEnd={() => setHoveredFolderId(null)}
                            onClick={() => {
                              setOpenFolderId(folder.id);
                              setLightboxIndex(null);
                            }}
                            className="group relative text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5E34] rounded-2xl pt-5 cursor-pointer"
                          >
                            {/* Folder Tab Lip */}
                            <div className="absolute top-0 left-4 w-28 h-6 rounded-t-xl bg-[#EDE4D5] border-t border-x border-[#DFD4C2] flex items-center px-3 transition-colors group-hover:bg-[#E4D7C3]">
                              <span className="text-[11px] font-mono text-[#57534E] truncate">
                                {folder.badgeText}
                              </span>
                            </div>

                            {/* Folder Container */}
                            <div className="relative rounded-2xl rounded-tl-none border border-[#DFD4C2] group-hover:border-[#8B5E34] bg-[#F3ECE1] overflow-hidden shadow-sm transition-colors duration-200">
                              <div className="relative h-44 px-4 pt-5 pb-3 flex items-end justify-center overflow-hidden bg-gradient-to-b from-[#EDE4D5]/70 to-[#F3ECE1]">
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
                                        className="absolute w-28 h-32 sm:w-32 sm:h-36 rounded-xl overflow-hidden border border-white bg-white shadow-md"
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

                              {/* Crisp White Front Pocket */}
                              <div className="relative z-30 -mt-5 mx-2 mb-2 rounded-xl bg-white border border-[#E7DFD2] p-4 flex flex-col justify-between gap-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-display text-lg font-semibold text-[#1C1917] group-hover:text-[#8B5E34] transition-colors truncate">
                                      {folder.title}
                                    </p>
                                    <p className="text-xs text-[#6B6258] mt-0.5 line-clamp-2 leading-relaxed">
                                      {folder.subtitle}
                                    </p>
                                  </div>
                                  <div className="w-8 h-8 rounded-lg bg-[#F1F6F3] text-[#2F5D46] flex items-center justify-center shrink-0 group-hover:bg-[#2F5D46] group-hover:text-white transition-colors duration-200">
                                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-[#F2EAE0] text-xs">
                                  <span className="font-mono text-[#78716C] tabular-nums">
                                    {folder.photos.length} QC photos
                                  </span>
                                  <span className="font-semibold text-[#2F5D46] inline-flex items-center gap-0.5">
                                    Open Folder →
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
                  /* STAGE 2: OPENED FOLDER WITH SHARP REAL QC PHOTOS */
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
                        <button
                          type="button"
                          data-testid="qc-back-to-folders"
                          onClick={() => {
                            setOpenFolderId(null);
                            setLightboxIndex(null);
                            setZoomed(false);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-xl transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All Folders</span>
                        </button>
                        <div>
                          <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                            {activeFolder.title}
                          </h3>
                          <p className="text-xs text-[#6B6258]">{activeFolder.subtitle}</p>
                        </div>
                      </div>

                      {folders.length > 1 && (
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE8DC] border border-[#E5DAC8] overflow-x-auto">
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
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-white text-[#1C1917] shadow-xs'
                                    : 'text-[#6B6258] hover:text-[#1C1917]'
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
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.04, duration: 0.28, ease: VAULT_EASE }}
                          whileHover={{ y: -3 }}
                          onClick={() => {
                            setLightboxIndex(idx);
                            setZoomed(false);
                          }}
                          className="group text-left rounded-2xl overflow-hidden bg-white border border-[#E7DFD2] hover:border-[#8B5E34] transition-colors cursor-pointer"
                        >
                          <div className="relative aspect-[4/3] bg-[#F8F4EC] overflow-hidden flex items-center justify-center">
                            {photo.src && !failedUrls[photo.src] ? (
                              <>
                                {!loadedUrls[photo.src] && (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[#8C8277]">
                                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                                    <span className="text-[11px] font-mono">Loading QC...</span>
                                  </div>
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
                              <div className="flex flex-col items-center gap-1.5 text-[#8C8277]">
                                <ImageOff className="w-6 h-6" aria-hidden="true" />
                                <span className="text-xs">Image unavailable</span>
                              </div>
                            )}
                            <div className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#1C1917]/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                            </div>
                          </div>
                          <div className="p-3.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#1C1917] truncate">
                                {photo.label}
                              </p>
                              <p className="text-[11px] text-[#78716C] truncate mt-0.5">
                                {photo.angleNote}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-[#8C8277] shrink-0 tabular-nums">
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

          {/* Full-Resolution Zoom Lightbox */}
          <AnimatePresence>
            {lightboxPhoto && lightboxIndex !== null && (
              <motion.div
                key="qc-lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-[60] bg-[#1C1917]/92 backdrop-blur-md flex flex-col items-center justify-center p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(null);
                  setZoomed(false);
                }}
              >
                <div
                  className="w-full max-w-4xl flex items-center justify-between text-[#FAF7F2] mb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <p className="text-sm font-semibold">{lightboxPhoto.label}</p>
                    <p className="text-xs text-[#D6CEC2]">
                      {lightboxPhoto.angleNote} · Photo {lightboxIndex + 1} of {activePhotos.length}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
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
                      className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="relative w-full max-w-4xl max-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl bg-black/50 border border-white/15"
                  onClick={(e) => e.stopPropagation()}
                >
                  {activePhotos.length > 1 && (
                    <button
                      type="button"
                      aria-label="Previous QC photo"
                      onClick={() => {
                        setLightboxIndex((i) =>
                          i === null ? 0 : (i - 1 + activePhotos.length) % activePhotos.length
                        );
                        setZoomed(false);
                      }}
                      className="absolute left-3 z-10 p-2 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}

                  <motion.img
                    key={lightboxPhoto.id}
                    src={lightboxPhoto.src}
                    alt={`${item.name} — ${lightboxPhoto.label}`}
                    referrerPolicy="no-referrer"
                    animate={{ scale: zoomed ? 1.75 : 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className={`max-h-[72vh] w-auto object-contain ${
                      zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                    }`}
                    onClick={() => setZoomed((z) => !z)}
                  />

                  {activePhotos.length > 1 && (
                    <button
                      type="button"
                      aria-label="Next QC photo"
                      onClick={() => {
                        setLightboxIndex((i) => (i === null ? 0 : (i + 1) % activePhotos.length));
                        setZoomed(false);
                      }}
                      className="absolute right-3 z-10 p-2 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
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
