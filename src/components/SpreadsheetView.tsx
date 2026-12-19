import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  CategoryTabId,
  ProductItem,
  SortDirection,
  SortField,
  SourcePlatform,
} from '../types/catalog';
import {
  CATEGORY_TABS,
  VERIFIED_YUPOO_SELLERS,
  buildCsvContent,
  filterAndSortProducts,
  formatCurrency,
  formatPlatformLabel,
  formatShortUrl,
  getCategoryMeta,
  getTopBrands,
  paginateItems,
} from '../utils/catalog';
import { ProductThumbnail } from './ProductThumbnail';

interface SpreadsheetViewProps {
  activeCategory: CategoryTabId;
  products: ProductItem[];
  onSelectCategory: (tabId: CategoryTabId) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const PAGE_SIZE = 50;

export const SpreadsheetView: React.FC<SpreadsheetViewProps> = ({
  activeCategory,
  products,
  onSelectCategory,
  onOpenQcVault,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<SourcePlatform | 'all'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [previewItem, setPreviewItem] = useState<ProductItem | null>(null);

  const categoryMeta = getCategoryMeta(activeCategory);

  useEffect(() => {
    setPage(1);
    setBrandFilter('all');
  }, [activeCategory]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, platformFilter, brandFilter, sellerFilter, sortField, sortDirection]);

  const tabCounts = useMemo(() => {
    const map: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const p of products) {
      map[p.category] += 1;
    }
    return map;
  }, [products]);

  const tabProducts = useMemo(
    () => products.filter((p) => p.category === activeCategory),
    [products, activeCategory]
  );

  const topBrandsInTab = useMemo(() => getTopBrands(tabProducts, 50), [tabProducts]);

  const rows = useMemo(
    () =>
      filterAndSortProducts(tabProducts, {
        searchQuery,
        platform: platformFilter,
        brand: brandFilter,
        seller: sellerFilter !== 'all' ? sellerFilter : undefined,
        sortField,
        sortDirection,
      }),
    [tabProducts, searchQuery, platformFilter, brandFilter, sellerFilter, sortField, sortDirection]
  );

  const paginated = useMemo(
    () => paginateItems(rows, page, PAGE_SIZE),
    [rows, page]
  );

  const tabAvgPrice =
    rows.length > 0 ? rows.reduce((acc, r) => acc + r.price, 0) / rows.length : 0;

  const toggleSort = (field: 'name' | 'price') => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ushop-${activeCategory}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    platformFilter !== 'all' ||
    brandFilter !== 'all' ||
    sellerFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Category Tabs Bar */}
      <div
        role="tablist"
        aria-label="Product category tabs"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#E7DFD2] pb-px"
      >
        {CATEGORY_TABS.map((tab) => {
          const isActive = tab.id === activeCategory;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(tab.id)}
              className={`relative px-3.5 py-2.5 text-sm whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 rounded-t-xl cursor-pointer ${
                isActive
                  ? 'text-[#1C1917] font-semibold bg-white'
                  : 'text-[#6B6258] hover:text-[#1C1917] hover:bg-[#F3ECE1]/70 font-medium'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-xs text-[#8C8277] tabular-nums">
                {tabCounts[tab.id].toLocaleString()}
              </span>
              {isActive && (
                <motion.span
                  layoutId="sheetActiveTabUnderline"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1C1917]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Sheet Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-3xl font-semibold text-[#1C1917] tracking-tight">
              {categoryMeta.label}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              {categoryMeta.description} ·{' '}
              <span className="font-mono tabular-nums text-[#1C1917]">
                {rows.length.toLocaleString()}
              </span>{' '}
              items · Avg{' '}
              <span className="font-mono tabular-nums text-[#1C1917]">
                {formatCurrency(tabAvgPrice)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#E7DFD2] hover:bg-[#F3ECE1] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              className="w-4 h-4 text-[#8C8277] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brand, item, ID..."
              aria-label={`Filter ${categoryMeta.label}`}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7DFD2] rounded-xl text-[#1C1917] placeholder:text-[#A89F91] focus:outline-none focus:border-[#8B5E34]"
            />
          </div>

          <select
            aria-label="Filter by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E7DFD2] rounded-xl text-[#44403C] focus:outline-none focus:border-[#8B5E34] max-w-[175px]"
          >
            <option value="all">All Brands ({topBrandsInTab.length}+)</option>
            {topBrandsInTab.map((entry) => (
              <option key={entry.brand} value={entry.brand}>
                {entry.brand} ({entry.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by seller"
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E7DFD2] rounded-xl text-[#44403C] focus:outline-none focus:border-[#8B5E34] max-w-[175px]"
          >
            <option value="all">All Sellers</option>
            {VERIFIED_YUPOO_SELLERS.filter((s) =>
              products.some((p) => p.sourceSite === s.id)
            ).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by marketplace"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as SourcePlatform | 'all')}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E7DFD2] rounded-xl text-[#44403C] focus:outline-none focus:border-[#8B5E34]"
          >
            <option value="all">All Markets</option>
            <option value="weidian">Weidian</option>
            <option value="taobao">Taobao</option>
            <option value="1688">1688</option>
          </select>
        </div>
      </div>

      {/* Spreadsheet Grid (Clean Warm White — NO Rating, NO Sales/mo) */}
      <div className="bg-white border border-[#E7DFD2] rounded-2xl overflow-hidden shadow-[0_6px_24px_rgba(28,25,23,0.03)]">
        {rows.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="font-display text-xl font-semibold text-[#1C1917]">
              No matching products in {categoryMeta.label}
            </p>
            <p className="text-sm text-[#57534E] mt-1">
              {hasActiveFilters
                ? 'Try clearing your search, brand, or marketplace filter.'
                : 'Try switching to another category tab to browse more finds.'}
            </p>
            {hasActiveFilters && (
              <div className="mt-5 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPlatformFilter('all');
                    setBrandFilter('all');
                    setSellerFilter('all');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] hover:bg-[#3A342E] rounded-xl cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table
                data-testid="spreadsheet-table"
                className="w-full text-left border-collapse min-w-[920px]"
              >
                <thead>
                  <tr className="bg-[#F8F4EC] border-b border-[#E7DFD2] text-xs font-semibold text-[#57534E]">
                    <th
                      scope="col"
                      className="py-3 pl-4 pr-2 w-10 font-mono border-r border-[#EFE8DC]"
                    >
                      #
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-3 border-r border-[#EFE8DC] min-w-[220px]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[#1C1917] cursor-pointer"
                      >
                        <span>Product</span>
                        <ArrowUpDown className="w-3 h-3 text-[#8C8277]" aria-hidden="true" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-2.5 border-r border-[#EFE8DC] w-20 text-center"
                    >
                      Photo
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-3 border-r border-[#EFE8DC] w-[170px]"
                    >
                      USFANS Link
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-3 border-r border-[#EFE8DC] w-[155px]"
                    >
                      Weidian / Taobao
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-3 border-r border-[#EFE8DC] w-[150px]"
                    >
                      QC Photos
                    </th>
                    <th
                      scope="col"
                      className="py-3 pl-3 pr-4 text-right w-28"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort('price')}
                        className="inline-flex items-center gap-1 hover:text-[#1C1917] ml-auto cursor-pointer"
                      >
                        <span>Price</span>
                        <ArrowUpDown className="w-3 h-3 text-[#8C8277]" aria-hidden="true" />
                      </button>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0E9DD] text-sm">
                  {paginated.slice.map((item, idx) => {
                    const rowNumber = paginated.startIndex + idx + 1;

                    return (
                      <tr
                        key={item.id}
                        data-testid="spreadsheet-row"
                        className="bg-white transition-colors hover:bg-[#FCF9F4]"
                      >
                        <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-[#8C8277] tabular-nums border-r border-[#F2EAE0]">
                          {rowNumber}
                        </td>

                        <td className="py-2.5 px-3 border-r border-[#F2EAE0]">
                          <div className="font-medium text-[#1C1917] leading-snug">
                            {item.name}
                          </div>
                        </td>

                        <td className="py-2 px-2.5 border-r border-[#F2EAE0] text-center">
                          <div className="flex justify-center">
                            <ProductThumbnail
                              src={item.imageUrl}
                              alt={item.name}
                              size="sm"
                              onClick={() => setPreviewItem(item)}
                            />
                          </div>
                        </td>

                        <td className="py-2.5 px-3 border-r border-[#F2EAE0] font-mono text-xs">
                          <a
                            href={item.usfansUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1C1917] hover:text-[#8B5E34] hover:underline truncate max-w-[165px]"
                            title={item.usfansUrl}
                          >
                            <span className="truncate">{formatShortUrl(item.usfansUrl)}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0 text-[#A89F91]" aria-hidden="true" />
                          </a>
                        </td>

                        <td className="py-2.5 px-3 border-r border-[#F2EAE0] font-mono text-xs">
                          {item.referenceUrl ? (
                            <a
                              href={item.referenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#1C1917] hover:underline truncate max-w-[150px]"
                              title={item.referenceUrl}
                            >
                              <span className="font-sans font-semibold text-[#6B6258]">
                                {formatPlatformLabel(item.platform)}
                              </span>
                              <span className="truncate text-[#78716C]">
                                {item.itemId ? `#${item.itemId.slice(-6)}` : formatShortUrl(item.referenceUrl)}
                              </span>
                              <ArrowUpRight className="w-3 h-3 shrink-0 text-[#A89F91]" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="text-[#A89F91]">—</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 border-r border-[#F2EAE0] text-xs whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenQcVault(item)}
                              data-testid="open-qc-vault-btn"
                              className="inline-flex items-center gap-1.5 font-semibold text-[#2F5D46] hover:text-[#1D3E2E] hover:underline cursor-pointer"
                              title={`Open QC photos for ${item.name}`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Open QC</span>
                              <FolderOpen className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                            </button>
                            {item.yupooUrl && (
                              <a
                                href={item.yupooUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C] hover:text-[#1C1917] hover:underline"
                              >
                                <span>
                                  {item.sourceSite === 'AAAAJersey'
                                    ? 'Yupoo (pw: aaaajersey)'
                                    : 'Yupoo Album'}
                                </span>
                                <ArrowUpRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 pl-3 pr-4 text-right font-mono text-sm font-medium text-[#1C1917] tabular-nums">
                          {formatCurrency(item.price)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-[#E7DFD2] bg-[#F8F4EC]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
              <p className="font-mono tabular-nums">
                Showing {(paginated.startIndex + 1).toLocaleString()}–
                {paginated.endIndex.toLocaleString()} of {rows.length.toLocaleString()} products
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={paginated.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E7DFD2] rounded-lg text-[#1C1917] hover:bg-[#F3ECE1] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <span className="font-mono tabular-nums px-2 text-[#1C1917]">
                  Page {paginated.page} / {paginated.totalPages}
                </span>
                <button
                  type="button"
                  disabled={paginated.page >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E7DFD2] rounded-lg text-[#1C1917] hover:bg-[#F3ECE1] disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Product Studio Photo Lightbox */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-photo-title"
            onClick={() => setPreviewItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className="bg-white border border-[#E7DFD2] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-[#E7DFD2] bg-[#FAF7F2] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3
                    id="preview-photo-title"
                    className="font-display text-base font-bold text-[#1C1917] truncate"
                  >
                    {previewItem.name}
                  </h3>
                  <p className="text-xs font-mono text-[#6B6258] mt-0.5">
                    {formatCurrency(previewItem.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="Close photo preview"
                  className="p-1.5 text-[#78716C] hover:text-[#1C1917] rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-white p-6 flex items-center justify-center max-h-[60vh]">
                {previewItem.imageUrl ? (
                  <img
                    src={previewItem.imageUrl}
                    alt={previewItem.name}
                    referrerPolicy="no-referrer"
                    className="max-h-[50vh] w-auto object-contain rounded-lg"
                  />
                ) : (
                  <p className="text-sm text-[#6B6258] py-10">No product image attached yet.</p>
                )}
              </div>
              <div className="px-5 py-3.5 bg-[#FAF7F2] border-t border-[#E7DFD2] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={previewItem.usfansUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1C1917] hover:text-[#8B5E34] hover:underline"
                  >
                    <span>Open on USFANS</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewItem;
                      setPreviewItem(null);
                      onOpenQcVault(target);
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#2F5D46] hover:text-[#1D3E2E] hover:underline cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open QC Photos</span>
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {previewItem.yupooUrl && (
                    <a
                      href={previewItem.yupooUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#57534E] hover:text-[#1C1917] hover:underline"
                    >
                      <span>
                        {previewItem.sourceSite === 'AAAAJersey'
                          ? 'Yupoo (pw: aaaajersey)'
                          : 'Yupoo Album'}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
