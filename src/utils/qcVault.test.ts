import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQcFoldersForProduct } from './qcVault';
import type { ProductItem } from '../types/catalog';

const SAMPLE_ITEM: ProductItem = {
  id: 'test-jordan-4',
  name: 'Air Jordan 4',
  brand: 'Jordan',
  category: 'footwear',
  platform: 'weidian',
  itemId: '7783113392',
  usfansUrl: 'https://www.usfans.com/product/3/7783113392',
  referenceUrl: 'https://weidian.com/item.html?itemID=7783113392',
  qcUrl: 'https://findqc.com/detail/WD/7783113392',
  yupooUrl: 'https://wwfake100.x.yupoo.com/albums/266563552?uid=1',
  imageUrl: 'https://image.goat.com/750/test-j4.png',
  qcImages: [
    'https://si.geilicdn.com/wdseller-qc-1.jpg',
    'https://si.geilicdn.com/wdseller-qc-2.jpg',
    'https://si.geilicdn.com/wdseller-qc-3.jpg',
  ],
  sourceSite: 'WWTOP (wwfake100)',
  price: 52.8,
  rating: 4.9,
  reviewsCount: 380,
  monthlySales: 3390,
  trendStatus: 'top-trending',
  trendDeltaPct: 74,
  notes: '',
};

test('buildQcFoldersForProduct uses authentic per-item bundled QC images without random siblings or studio thumbnail crops', () => {
  const bundle = buildQcFoldersForProduct(SAMPLE_ITEM, []);

  assert.equal(bundle.hasRealQcPhotos, true);
  assert.equal(bundle.totalRealPhotos, 3);
  assert.equal(bundle.folders.length, 1);
  assert.equal(bundle.folders[0].photos[0].src, 'https://si.geilicdn.com/wdseller-qc-1.jpg');
  // Must NOT recycle the retail product thumbnail as fake QC
  assert.ok(
    bundle.folders.every((f) => f.photos.every((p) => p.src !== SAMPLE_ITEM.imageUrl))
  );
});

test('buildQcFoldersForProduct prioritizes live Yupoo QC photos and splits >6 into Album + Detail folders', () => {
  const liveUrls = Array.from(
    { length: 10 },
    (_, i) => `/api/img-proxy?url=https%3A%2F%2Fphoto.yupoo.com%2Fmvt%2F${i}.jpg`
  );
  const bundle = buildQcFoldersForProduct(SAMPLE_ITEM, liveUrls);

  assert.equal(bundle.hasRealQcPhotos, true);
  assert.equal(bundle.folders.length, 3);
  assert.equal(bundle.folders[0].id, 'warehouse');
  assert.equal(bundle.folders[0].photos.length, 6);
  assert.equal(bundle.folders[1].id, 'details');
  assert.equal(bundle.folders[1].photos.length, 4);
  assert.equal(bundle.folders[2].id, 'seller-batch');
  assert.equal(bundle.folders[2].photos.length, 3);
});

test('buildQcFoldersForProduct honestly returns empty state when an item has no live or bundled QC photos', () => {
  const noQcItem: ProductItem = { ...SAMPLE_ITEM, qcImages: undefined };
  const bundle = buildQcFoldersForProduct(noQcItem, []);

  assert.equal(bundle.hasRealQcPhotos, false);
  assert.equal(bundle.totalRealPhotos, 0);
  assert.equal(bundle.folders.length, 0);
});
