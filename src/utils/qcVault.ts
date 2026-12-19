import type { ProductItem } from '../types/catalog';

export interface QcPhotoItem {
  id: string;
  src: string;
  label: string;
  angleNote: string;
  source: 'yupoo-live' | 'weidian-qc';
}

export interface QcFolder {
  id: 'warehouse' | 'details' | 'seller-batch';
  title: string;
  subtitle: string;
  badgeText: string;
  photos: QcPhotoItem[];
}

export interface QcVaultBundle {
  folders: QcFolder[];
  totalRealPhotos: number;
  hasRealQcPhotos: boolean;
}

/**
 * Builds authentic QC inspection folders strictly from real QC photos belonging
 * to THIS EXACT product (live Yupoo album QC photos + verified per-item Weidian
 * seller QC photos). Never mixes unrelated sibling products or fake CSS crops.
 */
export function buildQcFoldersForProduct(
  item: ProductItem,
  liveAlbumPhotos: string[] = []
): QcVaultBundle {
  const cleanLive = Array.from(
    new Set(
      liveAlbumPhotos
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .map((u) => u.trim())
    )
  );

  const cleanBundledQc = Array.from(
    new Set(
      (item.qcImages ?? [])
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .map((u) => u.trim())
        .filter((u) => !cleanLive.includes(u))
    )
  );

  const folders: QcFolder[] = [];

  if (cleanLive.length > 0) {
    const primaryShots = cleanLive.slice(0, 6).map<QcPhotoItem>((src, idx) => ({
      id: `live-qc-${idx}`,
      src,
      label: `QC Inspection #${idx + 1}`,
      angleNote:
        idx === 0
          ? `${item.sourceSite || item.brand} · Primary QC view`
          : `${item.sourceSite || item.brand} · Album QC angle ${idx + 1}`,
      source: 'yupoo-live',
    }));

    folders.push({
      id: 'warehouse',
      title: 'Album QC Photos',
      subtitle: `Direct inspection shots from ${item.sourceSite || 'seller'} album`,
      badgeText: `${primaryShots.length} QC`,
      photos: primaryShots,
    });

    if (cleanLive.length > 6) {
      const detailShots = cleanLive.slice(6, 12).map<QcPhotoItem>((src, idx) => ({
        id: `live-detail-${idx}`,
        src,
        label: `Detail Check #${idx + 7}`,
        angleNote: 'Close-up tags, stitching & material check',
        source: 'yupoo-live',
      }));

      folders.push({
        id: 'details',
        title: 'Detail & Macro QC',
        subtitle: 'Additional stitching, tag & material photos from this album',
        badgeText: `${detailShots.length} QC`,
        photos: detailShots,
      });
    }
  }

  if (cleanBundledQc.length > 0) {
    const batchShots = cleanBundledQc.slice(0, 6).map<QcPhotoItem>((src, idx) => ({
      id: `weidian-qc-${idx}`,
      src,
      label: idx === 0 ? 'Batch Listing QC #1' : `Batch Colorway / QC #${idx + 1}`,
      angleNote: `${item.sourceSite || 'Weidian'} · Item #${item.itemId || 'ID'}`,
      source: 'weidian-qc',
    }));

    folders.push({
      id: cleanLive.length === 0 ? 'warehouse' : 'seller-batch',
      title: cleanLive.length === 0 ? 'Seller Batch QC Photos' : 'Weidian SKU & Batch Shots',
      subtitle: `Authentic seller photos for ${item.brand} #${item.itemId || 'listing'}`,
      badgeText: `${batchShots.length} QC`,
      photos: batchShots,
    });
  }

  const totalRealPhotos = folders.reduce((sum, f) => sum + f.photos.length, 0);

  return {
    folders,
    totalRealPhotos,
    hasRealQcPhotos: totalRealPhotos > 0,
  };
}
