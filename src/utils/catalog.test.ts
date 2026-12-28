import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyCatalogDelta,
  buildAlphabeticalDictionary,
  buildCsvContent,
  buildQcUrl,
  computeBestSellers,
  computeCatalogKpis,
  computeTopTrending,
  extractJsonFromModelOutput,
  extractSpreadsheetIdFromInput,
  filterAndSortProducts,
  getAlphabetBucket,
  getProductQcUrl,
  getTopBrands,
  hydrateCompactCatalog,
  isSearchPlaceholderUrl,
  isTransparentCutoutImage,
  NEW_ARRIVALS_BATCH_SIZE,
  paginateItems,
  parseMarketplaceLink,
  parseSheetRowsToProducts,
  preValidateSuggestionInput,
  productsToSheetValues,
  searchCatalogProducts,
  selectFeaturedNewArrivals,
  selectHeroNewArrivals,
  selectNewArrivals,
  selectPopularRightNow,
  VERIFIED_YUPOO_SELLERS,
  validateProductDraft,
} from './catalog';
import { SEED_USFANS_CATALOG } from '../data/seedCatalog';
import type { CompactCatalogRow } from '../types/catalog';

test('parseMarketplaceLink converts Weidian, Taobao, 1688, and USFANS links and builds FindQC URLs', () => {
  const wd = parseMarketplaceLink('https://weidian.com/item.html?itemID=7705353841');
  assert.deepEqual(wd, {
    platform: 'weidian',
    itemId: '7705353841',
    usfansUrl: 'https://www.usfans.com/product/3/7705353841',
    rawUrl: 'https://weidian.com/item.html?itemID=7705353841',
    qcUrl: 'https://findqc.com/detail/WD/7705353841',
  });

  const tb = parseMarketplaceLink('https://item.taobao.com/item.htm?id=730826205884');
  assert.deepEqual(tb, {
    platform: 'taobao',
    itemId: '730826205884',
    usfansUrl: 'https://www.usfans.com/product/2/730826205884',
    rawUrl: 'https://item.taobao.com/item.htm?id=730826205884',
    qcUrl: 'https://findqc.com/detail/TB/730826205884',
  });

  const ali = parseMarketplaceLink('https://detail.1688.com/offer/988049364002.html');
  assert.deepEqual(ali, {
    platform: '1688',
    itemId: '988049364002',
    usfansUrl: 'https://www.usfans.com/product/1/988049364002',
    rawUrl: 'https://detail.1688.com/offer/988049364002.html',
    qcUrl: 'https://findqc.com/detail/1688/988049364002',
  });

  const fromUsfans = parseMarketplaceLink('https://www.usfans.com/product/2/730826205884?ref=ABC');
  assert.equal(fromUsfans?.platform, 'taobao');
  assert.equal(fromUsfans?.rawUrl, 'https://item.taobao.com/item.htm?id=730826205884');
  assert.equal(fromUsfans?.qcUrl, 'https://findqc.com/detail/TB/730826205884');
  assert.equal(buildQcUrl('weidian', '7783113392'), 'https://findqc.com/detail/WD/7783113392');
});

test('bundled catalog has 100% unique verified Yupoo products with strict ID/link/image concordance and zero Yupoo/base64 images', () => {
  const catalogPath = path.resolve(process.cwd(), 'public/usfans-catalog.json');
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CompactCatalogRow[];
  const hydrated = hydrateCompactCatalog(raw);

  assert.equal(VERIFIED_YUPOO_SELLERS.length, 25, 'Expected exactly 25 verified Yupoo sellers');
  const allowedHosts = new Set(VERIFIED_YUPOO_SELLERS.map((s) => new URL(s.url).hostname.toLowerCase()));
  assert.equal(allowedHosts.size, 25);

  assert.ok(
    hydrated.length >= 2600,
    `Expected >=2600 visually-verified unique marketplace products, got ${hydrated.length}`
  );
  assert.ok(hydrated.every((p) => !isSearchPlaceholderUrl(p.usfansUrl)));

  // 100% unique IDs, platform:itemId, usfansUrl, referenceUrl, qcUrl, Yupoo album URLs, brand+name, and image URLs
  assert.equal(new Set(hydrated.map((p) => p.id)).size, hydrated.length, 'Product IDs must be unique');
  assert.equal(
    new Set(hydrated.map((p) => `${p.platform}:${p.itemId}`)).size,
    hydrated.length,
    'Every marketplace platform:itemId must appear at most once (one entry per multi-colorway link)'
  );
  assert.equal(
    new Set(hydrated.map((p) => p.usfansUrl)).size,
    hydrated.length,
    'Every product must have a unique USFANS URL'
  );
  assert.equal(
    new Set(hydrated.map((p) => p.referenceUrl)).size,
    hydrated.length,
    'Every product must have a unique source marketplace URL'
  );
  assert.equal(
    new Set(hydrated.map((p) => getProductQcUrl(p))).size,
    hydrated.length,
    'Every product must have a unique QC URL'
  );
  assert.equal(
    new Set(hydrated.map((p) => `${p.brand.toLowerCase()}::${p.name.toLowerCase()}`)).size,
    hydrated.length,
    'Product brand + name pairs must be unique'
  );
  assert.equal(
    new Set(hydrated.map((p) => p.imageUrl)).size,
    hydrated.length,
    'Every product must have its own unique image URL'
  );
  assert.equal(
    new Set(hydrated.map((p) => p.yupooUrl)).size,
    hydrated.length,
    'Every product must have its own unique Yupoo album URL'
  );

  // 100% mathematical link concordance across BOTH catalog and seed
  for (const item of [...hydrated, ...SEED_USFANS_CATALOG]) {
    assert.ok(item.itemId && /^\d+$/.test(item.itemId), `Item ${item.id} has invalid itemId: ${item.itemId}`);
    const expectedPlatformCode = item.platform === 'weidian' ? '3' : item.platform === 'taobao' ? '2' : '1';
    const expectedQcPrefix = item.platform === 'weidian' ? 'WD' : item.platform === 'taobao' ? 'TB' : '1688';
    const expectedRef =
      item.platform === 'weidian'
        ? `https://weidian.com/item.html?itemID=${item.itemId}`
        : item.platform === 'taobao'
          ? `https://item.taobao.com/item.htm?id=${item.itemId}`
          : `https://detail.1688.com/offer/${item.itemId}.html`;

    assert.equal(
      item.usfansUrl,
      `https://www.usfans.com/product/${expectedPlatformCode}/${item.itemId}`,
      `Item ${item.id} has mismatched usfansUrl: ${item.usfansUrl}`
    );
    assert.equal(
      item.referenceUrl,
      expectedRef,
      `Item ${item.id} has mismatched referenceUrl: ${item.referenceUrl}`
    );
    assert.equal(
      getProductQcUrl(item),
      `https://findqc.com/detail/${expectedQcPrefix}/${item.itemId}`,
      `Item ${item.id} has mismatched qcUrl: ${getProductQcUrl(item)}`
    );
    assert.ok(item.yupooUrl, `Item ${item.id} is missing yupooUrl`);
    const host = new URL(item.yupooUrl).hostname.toLowerCase();
    assert.ok(
      allowedHosts.has(host),
      `Item ${item.id} has disallowed Yupoo host: ${host}`
    );
  }

  // Strictly zero Yupoo image URLs, zero base64 data URIs, zero proxies, zero seller/model CDN photos, zero legacy slow/blocked watch CDNs
  const isVerifiedStudioUrl = (url: string) =>
    url.startsWith('./product-images/') ||
    url.startsWith('https://image.goat.com/') ||
    url.startsWith('https://media.rolex.com/') ||
    url.startsWith('https://media.tudorwatch.com/') ||
    url.startsWith('https://watchbox-cdn.imgix.net/posted-product-images/') ||
    url.startsWith('https://content.thewosgroup.com/productimage/');

  assert.equal(isTransparentCutoutImage('./product-images/curated-weidian-123.webp'), true);
  assert.equal(isTransparentCutoutImage('https://media.rolex.com/image/upload/test.png'), true);
  assert.equal(isTransparentCutoutImage('https://media.tudorwatch.com/image/upload/test.png'), true);
  assert.equal(isTransparentCutoutImage('https://image.goat.com/transform/v1/attachments/test.png'), true);
  assert.equal(isTransparentCutoutImage('https://watchbox-cdn.imgix.net/posted-product-images/test.png?w=650&fm=webp'), false);
  assert.equal(isTransparentCutoutImage('https://content.thewosgroup.com/productimage/17351311/17351311_1.jpg'), false);

  for (const item of hydrated) {
    if (item.imageUrl.startsWith('./product-images/')) {
      const diskPath = path.resolve(process.cwd(), 'public', item.imageUrl.slice(2));
      assert.ok(fs.existsSync(diskPath), `Missing local cutout file for ${item.id}: ${diskPath}`);
    }
  }

  assert.equal(
    [...hydrated, ...SEED_USFANS_CATALOG].filter(
      (p) =>
        !isVerifiedStudioUrl(p.imageUrl) ||
        /^data:/i.test(p.imageUrl) ||
        /yupoo/i.test(p.imageUrl) ||
        p.imageUrl.includes('/api/img-proxy') ||
        p.imageUrl.includes('si.geilicdn.com') ||
        p.imageUrl.includes('placeholders/product_templates') ||
        p.imageUrl.startsWith('tp:') ||
        (p.qcImages ?? []).some((q) => /yupoo|si\.geilicdn\.com|^data:/i.test(q))
    ).length,
    0,
    'All catalog and seed images must be direct product-only studio HTTPS URLs with zero Yupoo, base64, seller CDN, proxies, or placeholders'
  );

  // Zero unresolved "Designer" brands or Zara items
  assert.equal(
    hydrated.filter((p) => /^designer$/i.test(p.brand)).length,
    0,
    'All Designer brands must be resolved to authentic brands'
  );
  assert.equal(
    hydrated.filter(
      (p) => p.brand.toLowerCase().includes('zara') || p.name.toLowerCase().includes('zara')
    ).length,
    0,
    'Catalog must contain zero Zara items'
  );

  // Maison Margiela GATs preserved with valid live Weidian link
  const margielaGats = hydrated.filter(
    (p) => p.brand === 'Maison Margiela' && /\b(GAT|Replica)\b/i.test(p.name)
  );
  assert.ok(margielaGats.length >= 1, `Expected >=1 live Margiela GAT/Replica, got ${margielaGats.length}`);
  assert.equal(new Set(margielaGats.map((p) => p.imageUrl)).size, margielaGats.length);

  // Luxury, denim & streetwear brands present
  for (const requiredBrand of ['Ralph Lauren', 'Maison Margiela', 'Nike', 'Jordan', 'Chrome Hearts', 'Balenciaga', 'Burberry', 'Rick Owens']) {
    assert.ok(
      hydrated.some(
        (p) =>
          p.brand === requiredBrand ||
          p.name.toLowerCase().includes(requiredBrand.toLowerCase())
      ),
      `Expected luxury/streetwear brand ${requiredBrand} in catalog`
    );
  }

  // All 6 categories present with expanded jackets, pants, underwear, socks, scarves & accessories
  const shoes = hydrated.filter((p) => p.category === 'footwear');
  assert.ok(shoes.length >= 40, `Expected >=40 curated trendy shoes, got ${shoes.length}`);
  const tops = hydrated.filter((p) => p.category === 'tops-hoodies');
  assert.ok(tops.length >= 30, `Expected >=30 tops & hoodies, got ${tops.length}`);
  const outerwear = hydrated.filter((p) => p.category === 'outerwear');
  assert.ok(outerwear.length >= 300, `Expected >=300 outerwear items, got ${outerwear.length}`);
  const bottomsDenim = hydrated.filter((p) => p.category === 'bottoms-denim');
  assert.ok(bottomsDenim.length >= 390, `Expected >=390 bottoms & denim items, got ${bottomsDenim.length}`);
  const accessories = hydrated.filter((p) => p.category === 'accessories');
  assert.ok(accessories.length >= 300, `Expected >=300 accessories, got ${accessories.length}`);
  const furniture = hydrated.filter((p) => p.category === 'furniture');
  assert.ok(furniture.length >= 6, `Expected >=6 verified furniture/home items, got ${furniture.length}`);

  // All 10 newly integrated Yupoo sellers are represented in the catalog
  for (const newSeller of [
    'BaymaxSocks',
    'LeeMade',
    'Steven-1989',
    'RepKingdom',
    'Godfather-Studio',
    'KDI220',
    'AlienStudio',
    'OGWave',
    'AmiParis',
    'SurvivalSource',
  ]) {
    assert.ok(
      hydrated.some((p) => p.sourceSite === newSeller),
      `Expected products from new verified seller ${newSeller}`
    );
  }

  // RichBro expanded catalog coverage across footwear, tops, bottoms, outerwear & accessories
  const richBroItems = hydrated.filter((p) => p.sourceSite === 'RichBro');
  assert.ok(richBroItems.length >= 29, `Expected >=29 verified RichBro products, got ${richBroItems.length}`);
  assert.ok(richBroItems.some((p) => p.category === 'footwear'));
  assert.ok(richBroItems.some((p) => p.category === 'tops-hoodies'));
  assert.ok(richBroItems.some((p) => p.category === 'bottoms-denim'));
  assert.ok(richBroItems.some((p) => p.category === 'outerwear'));
  assert.ok(richBroItems.some((p) => p.category === 'accessories'));

  const bannedShoes = shoes.filter((p) =>
    /\b(bally|hugo boss)\b/i.test(`${p.brand} ${p.name}`)
  );
  assert.equal(bannedShoes.length, 0, 'Footwear must exclude off-style Bally/Hugo Boss dress shoes');
  assert.ok(shoes.some((p) => p.brand === 'Loro Piana'));
  assert.ok(shoes.some((p) => p.brand === 'Maison Margiela'));
  assert.ok(shoes.some((p) => p.brand === 'Jordan'));
  assert.ok(shoes.some((p) => p.brand === 'Nike'));
  assert.ok(shoes.some((p) => p.brand === 'ASICS'));

  const topBrands = getTopBrands(hydrated, 10);
  assert.equal(topBrands.length, 10);
  assert.ok(topBrands[0].count >= topBrands[1].count);
});

test('filterAndSortProducts filters by furniture, platform, seller, Yupoo QC, and sorts cleanly', () => {
  const furn = filterAndSortProducts(SEED_USFANS_CATALOG, {
    category: 'furniture',
    sortField: 'price',
    sortDirection: 'asc',
  });
  assert.ok(furn.length >= 1);
  assert.ok(furn.every((p) => p.category === 'furniture'));
  for (let i = 1; i < furn.length; i++) {
    assert.ok(furn[i].price >= furn[i - 1].price);
  }

  const onlyYupoo = filterAndSortProducts(SEED_USFANS_CATALOG, {
    yupooOnly: true,
    sortField: 'monthlySales',
    sortDirection: 'desc',
  });
  assert.equal(onlyYupoo.length, SEED_USFANS_CATALOG.length);
  assert.ok(onlyYupoo.every((p) => Boolean(p.yupooUrl)));

  const wwtopOnly = filterAndSortProducts(SEED_USFANS_CATALOG, {
    seller: 'WWTOP (wwfake100)',
    sortField: 'monthlySales',
    sortDirection: 'desc',
  });
  assert.ok(wwtopOnly.length >= 1);
  assert.ok(wwtopOnly.every((p) => p.sourceSite === 'WWTOP (wwfake100)'));
});

test('applyCatalogDelta merges user additions, edits, and deletions on top of base catalog', () => {
  const merged = applyCatalogDelta(SEED_USFANS_CATALOG, {
    added: [
      {
        ...SEED_USFANS_CATALOG[0],
        id: 'custom-1',
        name: 'Moncler Maya Puffer',
        brand: 'Moncler',
      },
    ],
    edited: {
      [SEED_USFANS_CATALOG[0].id]: { price: 99.99 },
    },
    deletedIds: [SEED_USFANS_CATALOG[1].id],
  });

  assert.equal(merged[0].id, 'custom-1');
  assert.equal(merged.find((p) => p.id === SEED_USFANS_CATALOG[0].id)?.price, 99.99);
  assert.equal(merged.find((p) => p.id === SEED_USFANS_CATALOG[1].id), undefined);
});

test('paginateItems slices accurately and clamps out-of-range pages', () => {
  const list = Array.from({ length: 125 }, (_, i) => i + 1);
  const p2 = paginateItems(list, 2, 50);
  assert.equal(p2.slice.length, 50);
  assert.equal(p2.slice[0], 51);
  assert.equal(p2.totalPages, 3);

  const p99 = paginateItems(list, 99, 50);
  assert.equal(p99.page, 3);
  assert.equal(p99.slice.length, 25);
});

test('computeBestSellers, computeTopTrending, and computeCatalogKpis aggregate accurately', () => {
  const best = computeBestSellers(SEED_USFANS_CATALOG, 5);
  assert.equal(best.length, 5);
  for (let i = 1; i < best.length; i++) {
    assert.ok(best[i - 1].monthlySales >= best[i].monthlySales);
  }

  const trending = computeTopTrending(SEED_USFANS_CATALOG, 5);
  assert.equal(trending.length, 5);
  assert.equal(trending[0].trendStatus, 'top-trending');
  assert.ok(trending[0].trendDeltaPct >= trending[1].trendDeltaPct);

  const kpis = computeCatalogKpis(SEED_USFANS_CATALOG);
  assert.equal(kpis.totalProducts, SEED_USFANS_CATALOG.length);
  assert.ok(kpis.uniqueBrands >= 6);
  assert.equal(kpis.furnitureCount, 1);
});

test('validateProductDraft rejects search URLs, missing name, and out-of-range rating', () => {
  const bad = validateProductDraft({
    name: '',
    brand: '',
    usfansUrl: 'https://www.usfans.com/search?keyword=north+face',
    referenceUrl: 'ftp://invalid',
    price: -5,
    rating: 6.2,
    monthlySales: -10,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.brand);
  assert.ok(bad.errors.usfansUrl.includes('direct product link'));
  assert.ok(bad.errors.referenceUrl);
  assert.ok(bad.errors.price);
  assert.ok(bad.errors.rating);
  assert.ok(bad.errors.monthlySales);

  const good = validateProductDraft({
    name: 'Maison Margiela GAT',
    brand: 'Maison Margiela',
    usfansUrl: 'https://www.usfans.com/product/2/1080234163325',
    referenceUrl: 'https://item.taobao.com/item.htm?id=1080234163325',
    imageUrl: '/api/img-proxy?url=https%3A%2F%2Fphoto.yupoo.com%2Fmvt-shop01%2Fsample.jpg',
    price: 62.8,
    rating: 4.9,
    monthlySales: 400,
  });
  assert.equal(good.valid, true);
});

test('Google Sheets serialization and parsing round-trip preserves QC Photos, Yupoo, images, and direct links', () => {
  const sample = SEED_USFANS_CATALOG.slice(0, 3);
  const values = productsToSheetValues(sample);
  assert.equal(values[0][3], 'Platform');
  assert.equal(values[0][4], 'Image URL');
  assert.equal(values[0][5], 'USFANS Link');
  assert.equal(values[0][6], 'Source Link');
  assert.equal(values[0][7], 'QC Photos Link');
  assert.equal(values[0][8], 'Seller Yupoo');

  const stringRows = values.map((row) => row.map((c) => String(c)));
  const parsed = parseSheetRowsToProducts(stringRows, 'footwear');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].name, sample[0].name);
  assert.equal(parsed[0].platform, sample[0].platform);
  assert.equal(parsed[0].imageUrl, sample[0].imageUrl);
  assert.equal(parsed[0].usfansUrl, sample[0].usfansUrl);
  assert.equal(parsed[0].referenceUrl, sample[0].referenceUrl);
  assert.equal(parsed[0].qcUrl, sample[0].qcUrl);
  assert.equal(parsed[0].yupooUrl, sample[0].yupooUrl);

  const csv = buildCsvContent(sample.slice(0, 1));
  assert.ok(csv.includes('Platform,Image URL,USFANS Link,Source Link,QC Photos Link,Seller Yupoo,Price (USD),Rating'));
  assert.equal(
    extractSpreadsheetIdFromInput(
      'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0'
    ),
    '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'
  );
  const parsedJson = extractJsonFromModelOutput<{ ok: boolean }>('```json\n{"ok":true}\n```');
  assert.equal(parsedJson?.ok, true);
});

test('buildAlphabeticalDictionary orders items A-Z, Z-A, and filters cleanly by letter and mode', () => {
  assert.equal(getAlphabetBucket('Stüssy Hoodie'), 'S');
  assert.equal(getAlphabetBucket('1996 Nuptse Jacket'), '#');

  const byName = buildAlphabeticalDictionary(SEED_USFANS_CATALOG, {
    mode: 'name',
    direction: 'asc',
  });
  assert.equal(byName.items.length, SEED_USFANS_CATALOG.length);
  for (let i = 1; i < byName.items.length; i++) {
    assert.ok(
      byName.items[i - 1].name.localeCompare(byName.items[i].name, 'en', { sensitivity: 'base' }) <= 0
    );
  }

  const byBrandM = buildAlphabeticalDictionary(SEED_USFANS_CATALOG, {
    mode: 'brand',
    letter: 'M',
    direction: 'asc',
  });
  assert.ok(byBrandM.items.length >= 1);
  assert.ok(byBrandM.items.every((p) => getAlphabetBucket(p.brand) === 'M'));

  const reverseOrder = buildAlphabeticalDictionary(SEED_USFANS_CATALOG, {
    mode: 'name',
    direction: 'desc',
  });
  assert.ok(
    reverseOrder.items[0].name.localeCompare(reverseOrder.items[reverseOrder.items.length - 1].name, 'en', {
      sensitivity: 'base',
    }) >= 0
  );
});

test('searchCatalogProducts handles natural-language stock questions, price filters, and non-existent brands', () => {
  const catalogPath = path.resolve(process.cwd(), 'public/usfans-catalog.json');
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CompactCatalogRow[];
  const hydrated = hydrateCompactCatalog(raw);

  const margiela = searchCatalogProducts(hydrated, 'Do you have Maison Margiela GAT?');
  assert.ok(margiela.totalMatches >= 1, `Expected >=1 Margiela GAT match, got ${margiela.totalMatches}`);
  assert.ok(margiela.matches[0].brand === 'Maison Margiela');

  const budgetJordan = searchCatalogProducts(hydrated, 'Jordan 4 under $70');
  assert.ok(budgetJordan.totalMatches >= 1);
  assert.equal(budgetJordan.extractedMaxPrice, 70);
  assert.ok(budgetJordan.matches.every((p) => p.price <= 70));

  const zara = searchCatalogProducts(hydrated, 'Do you have Zara jackets?');
  assert.equal(zara.totalMatches, 0, 'Zara query should return zero matches');
});

test('preValidateSuggestionInput enforces direct shopping links and luxury/streetwear standards', () => {
  const badSearch = preValidateSuggestionInput({
    name: 'Nike Tech Fleece',
    link: 'https://www.usfans.com/search?keyword=nike',
  });
  assert.equal(badSearch.ok, false);
  assert.equal(badSearch.linkValid, false);

  const badDomain = preValidateSuggestionInput({
    name: 'Ralph Lauren Polo',
    link: 'https://example.com/random-page',
  });
  assert.equal(badDomain.ok, false);
  assert.equal(badDomain.linkValid, false);

  const badZara = preValidateSuggestionInput({
    name: 'Zara Oversized Coat',
    link: 'https://weidian.com/item.html?itemID=7705353841',
  });
  assert.equal(badZara.ok, false);
  assert.equal(badZara.brandStandardMet, false);

  const allowedOldMoney = preValidateSuggestionInput({
    name: 'Loro Piana Summer Walk Loafer',
    link: 'https://weidian.com/item.html?itemID=7705353841',
  });
  assert.equal(allowedOldMoney.ok, true);
  assert.equal(allowedOldMoney.brandStandardMet, true);

  const badLoafer = preValidateSuggestionInput({
    name: 'Hugo Boss Formal Loafer',
    link: 'https://weidian.com/item.html?itemID=7705353841',
  });
  assert.equal(badLoafer.ok, false);
  assert.equal(badLoafer.brandStandardMet, false);

  const goodWeidian = preValidateSuggestionInput({
    name: 'Stone Island Soft Shell-R Jacket',
    link: 'https://weidian.com/item.html?itemID=7890123456',
  });
  assert.equal(goodWeidian.ok, true);
  assert.equal(goodWeidian.parsedLink?.platform, 'weidian');
  assert.equal(goodWeidian.parsedLink?.qcUrl, 'https://findqc.com/detail/WD/7890123456');

  const goodYupoo = preValidateSuggestionInput({
    name: 'Maison Margiela GAT Grey',
    link: 'https://mvt-shop01.x.yupoo.com/albums/215678901?uid=1',
  });
  assert.equal(goodYupoo.ok, true);
  assert.equal(goodYupoo.isYupooAlbum, true);
});

test('selectNewArrivals, selectFeaturedNewArrivals, and selectHeroNewArrivals surface newest clothing drops first', () => {
  const catalogPath = path.resolve(process.cwd(), 'public/usfans-catalog.json');
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CompactCatalogRow[];
  const hydrated = hydrateCompactCatalog(raw);

  const newest = selectNewArrivals(hydrated);
  assert.equal(newest.length, NEW_ARRIVALS_BATCH_SIZE);
  // Most recently added item in catalog JSON must appear first
  assert.equal(newest[0].id, hydrated[hydrated.length - 1].id);
  // Oldest item in the new arrivals batch must appear last
  assert.equal(newest[newest.length - 1].id, hydrated[hydrated.length - NEW_ARRIVALS_BATCH_SIZE].id);
  // RichBro and recent bulk sellers must be included in the new arrivals batch
  assert.ok(newest.some((p) => p.sourceSite === 'RichBro'));
  assert.ok(newest.some((p) => p.sourceSite === 'HuskyReps'));
  assert.ok(newest.some((p) => p.sourceSite === 'Taurus (deateath)'));
  assert.equal(new Set(newest.map((p) => p.id)).size, NEW_ARRIVALS_BATCH_SIZE);

  // Featured new arrivals spotlight picks 8 distinct items exclusively from newest batch with diverse brands
  const spotlight = selectFeaturedNewArrivals(hydrated, { limit: 8 });
  assert.equal(spotlight.length, 8);
  const newestIdSet = new Set(newest.map((p) => p.id));
  assert.ok(spotlight.every((p) => newestIdSet.has(p.id)));
  assert.ok(new Set(spotlight.map((p) => p.brand.toLowerCase())).size >= 6);

  // Category-filtered featured new arrivals strictly match the requested category
  const newOuterwear = selectFeaturedNewArrivals(hydrated, { category: 'outerwear', limit: 8 });
  assert.equal(newOuterwear.length, 8);
  assert.ok(newOuterwear.every((p) => p.category === 'outerwear' && newestIdSet.has(p.id)));

  // Hero showcase picks 3 studio-cutout items strictly from the newest arrivals across distinct brands
  const heroPicks = selectHeroNewArrivals(hydrated, 3);
  assert.equal(heroPicks.length, 3);
  assert.ok(heroPicks.every((p) => newestIdSet.has(p.id) && isTransparentCutoutImage(p.imageUrl)));
  assert.equal(new Set(heroPicks.map((p) => p.brand.toLowerCase())).size, 3);

  // Order-preserving sortField preserves newest-first order when asc and reverses when desc
  const preserved = filterAndSortProducts(newest, {
    sortField: 'order',
    sortDirection: 'asc',
  });
  assert.equal(preserved[0].id, newest[0].id);
  assert.equal(preserved[preserved.length - 1].id, newest[newest.length - 1].id);

  const reversedFromCatalog = filterAndSortProducts(hydrated.slice(-5), {
    sortField: 'order',
    sortDirection: 'desc',
  });
  assert.equal(reversedFromCatalog[0].id, hydrated[hydrated.length - 1].id);
});

test('selectPopularRightNow curates diverse popular sneakers, clothing, and accessories with strict category filtering', () => {
  const catalogPath = path.resolve(process.cwd(), 'public/usfans-catalog.json');
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CompactCatalogRow[];
  const hydrated = hydrateCompactCatalog(raw);

  const popularAll = selectPopularRightNow(hydrated, { category: 'all', limit: 7 });
  assert.equal(popularAll.length, 7);
  // Distinct items and distinct brands in the top showcase
  assert.equal(new Set(popularAll.map((p) => p.id)).size, 7);
  assert.ok(new Set(popularAll.map((p) => p.brand.toLowerCase())).size >= 6);
  // Balances footwear (sneakers) and clothing/outerwear
  assert.ok(popularAll.some((p) => p.category === 'footwear'));
  assert.ok(popularAll.some((p) => p.category === 'outerwear'));
  assert.ok(popularAll.some((p) => p.category === 'tops-hoodies'));
  assert.ok(popularAll.every((p) => Boolean(p.imageUrl)));

  const popularShoes = selectPopularRightNow(hydrated, { category: 'footwear', limit: 5 });
  assert.equal(popularShoes.length, 5);
  assert.ok(popularShoes.every((p) => p.category === 'footwear'));
  assert.ok(new Set(popularShoes.map((p) => p.brand.toLowerCase())).size >= 4);
});



