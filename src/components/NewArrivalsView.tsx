import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  LayoutGrid,
  Search,
  ShieldCheck,
  Table2,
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
  selectNewArrivals,
} from '../utils/catalog';
import { ProductThumbnail } from './ProductThumbnail';
import { ProductCard } from './ProductCard';

interface NewArrivalsViewProps {
  products: ProductItem[];
  onSelectCategory: (tabId: CategoryTabId) => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

type ViewMode = 'gallery' | 'sheet';
type SortPreset = 'newest' | 'trending' | 'price-asc' | 'price-desc' | 'name-asc';

const PAGE_SIZE_GALLERY = 36;
const PAGE_SIZE_SHEET = 50;
const VIEW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const NewArrivalsView: React.FC<NewArrivalsViewProps> = ({
  products,
  onSelectCategory,
  onQuickView,
  onOpenQcVault,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('gallery');
  const [categoryFilter, setCategoryFilter] = useState<CategoryTabId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<SourcePlatform | 'all'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [sortPreset, setSortPreset] = useState<SortPreset>('newest');
  const [sortField, setSortField] = useState<SortField>('order');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);

  const newArrivals = useMemo(() => selectNewArrivals(products), [products]);

  useEffect(() => {
    setPage(1);
    setBrandFilter('all');
  }, [categoryFilter]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, platformFilter, brandFilter, sellerFilter, sortField, sortDirection, viewMode]);

  const applySortPreset = (preset: SortPreset) => {
    setSortPreset(preset);
    if (preset === 'newest') {
      setSortField('order');
      setSortDirection('asc');
    } else if (preset === 'trending') {
      setSortField('monthlySales');
      setSortDirection('desc');
    } else if (preset === 'price-asc') {
      setSortField('price');
      setSortDirection('asc');
    } else if (preset === 'price-desc') {
      setSortField('price');
      setSortDirection('desc');
    } else {
      setSortField('name');
      setSortDirection('asc');
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const item of newArrivals) {
      counts[item.category] += 1;
    }
    return counts;
  }, [newArrivals]);

  const activeCategoryTabs = useMemo(
    () => CATEGORY_TABS.filter((tab) => categoryCounts[tab.id] > 0),
    [categoryCounts]
  );

  const sellerOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of newArrivals) {
      if (!item.sourceSite) continue;
      counts.set(item.sourceSite, (counts.get(item.sourceSite) ?? 0) + 1);
    }
    return VERIFIED_YUPOO_SELLERS.filter((s) => counts.has(s.id))
      .map((s) => ({ id: s.id, name: s.name, count: counts.get(s.id) ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [newArrivals]);

  const scopedProducts = useMemo(
    () =>
      categoryFilter === 'all'
        ? newArrivals
        : newArrivals.filter((item) => item.category === categoryFilter),
    [newArrivals, categoryFilter]
  );

  const topBrandsInScope = useMemo(() => getTopBrands(scopedProducts, 60), [scopedProducts]);

  const rows = useMemo(
    () =>
      filterAndSortProducts(scopedProducts, {
        searchQuery,
        platform: platformFilter,
        brand: brandFilter,
        seller: sellerFilter !== 'all' ? sellerFilter : undefined,
        sortField,
        sortDirection,
      }),
    [scopedProducts, searchQuery, platformFilter, brandFilter, sellerFilter, sortField, sortDirection]
  );

  const pageSize = viewMode === 'gallery' ? PAGE_SIZE_GALLERY : PAGE_SIZE_SHEET;
  const paginated = useMemo(() => paginateItems(rows, page, pageSize), [rows, page, pageSize]);

  const avgPrice = rows.length > 0 ? rows.reduce((acc, r) => acc + r.price, 0) / rows.length : 0;

  const toggleTableSort = (field: 'name' | 'price') => {
    if (sortField === field) {
      const nextDir = sortDirection === 'asc' ? 'desc' : 'asc';
      setSortDirection(nextDir);
      if (field === 'price') setSortPreset(nextDir === 'asc' ? 'price-asc' : 'price-desc');
    } else {
      setSortField(field);
      setSortDirection('asc');
      setSortPreset(field === 'price' ? 'price-asc' : 'name-asc');
    }
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ushop-new-arrivals.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearAllFilters = () => {
    setCategoryFilter('all');
    setSearchQuery('');
    setPlatformFilter('all');
    setBrandFilter('all');
    setSellerFilter('all');
  };

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    Boolean(searchQuery) ||
    platformFilter !== 'all' ||
    brandFilter !== 'all' ||
    sellerFilter !== 'all';

  return (
    <div data-testid="new-arrivals-view" className="space-y-5 sm:space-y-6">
      {/* Editorial Header & Integrated Filter Toolbar */}
      <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] p-5 sm:p-6 shadow-[0_4px_20px_rgba(44,30,22,0.03)] space-y-4">
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9C7350]">
              Latest Drops · New In
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-tight mt-0.5">
              New Arrivals
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5344] mt-1">
              Newest verified clothing, outerwear, denim, footwear &amp; accessories across{' '}
              <span className="font-mono font-semibold tabular-nums text-[#2C1E16]">
                {sellerOptions.length}
              </span>{' '}
              sellers ·{' '}
              <span className="font-mono font-semibold tabular-nums text-[#2C1E16]">
                {rows.length.toLocaleString()}
              </span>{' '}
              items · Avg{' '}
              <span className="font-mono font-semibold tabular-nums text-[#8F6341]">
                {formatCurrency(avgPrice)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Animated Gallery | Sheet Switcher */}
            <div
              role="group"
              aria-label="View mode"
              className="inline-flex items-center p-1 rounded-2xl bg-[#F4EDE3] border border-[#E6DAC7]"
            >
              <button
                type="button"
                data-testid="new-view-mode-gallery"
                onClick={() => setViewMode('gallery')}
                className={`relative min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewMode === 'gallery' ? 'text-[#FAF6F0]' : 'text-[#6B5344] hover:text-[#2C1E16]'
                }`}
              >
                {viewMode === 'gallery' && (
                  <motion.span
                    layoutId="newArrivalsViewModeToggle"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[#4E3629] shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <LayoutGrid className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                <span className="relative z-10">Gallery</span>
              </button>
              <button
                type="button"
                data-testid="new-view-mode-sheet"
                onClick={() => setViewMode('sheet')}
                className={`relative min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewMode === 'sheet' ? 'text-[#FAF6F0]' : 'text-[#6B5344] hover:text-[#2C1E16]'
                }`}
              >
                {viewMode === 'sheet' && (
                  <motion.span
                    layoutId="newArrivalsViewModeToggle"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[#4E3629] shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <Table2 className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                <span className="relative z-10">Sheet</span>
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleExportCsv}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#8F6341]" aria-hidden="true" />
              <span>Export CSV</span>
            </motion.button>
          </div>
        </div>

        {/* Category Filter Strip inside New Arrivals */}
        <div
          role="tablist"
          aria-label="Filter new arrivals by category"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pt-2 border-t border-[#F1E8DC] pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#4E3629] text-[#FAF6F0] border-[#4E3629] font-semibold'
                : 'bg-[#FAF6F0] text-[#6B5344] border-[#E6DAC7] hover:border-[#C29B75] hover:text-[#2C1E16] font-medium'
            }`}
          >
            <span>All New</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                categoryFilter === 'all' ? 'text-[#DFB990]' : 'text-[#A68E7A]'
              }`}
            >
              {newArrivals.length.toLocaleString()}
            </span>
          </button>

          {activeCategoryTabs.map((tab) => {
            const isActive = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setCategoryFilter(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#4E3629] text-[#FAF6F0] border-[#4E3629] font-semibold'
                    : 'bg-[#FAF6F0] text-[#6B5344] border-[#E6DAC7] hover:border-[#C29B75] hover:text-[#2C1E16] font-medium'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-[#DFB990]' : 'text-[#A68E7A]'
                  }`}
                >
                  {categoryCounts[tab.id].toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Touch-Friendly Filters Row */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-2.5 border-t border-[#F1E8DC]">
          <div className="col-span-2 sm:flex-1 sm:min-w-[200px] sm:max-w-xs relative">
            <Search
              className="w-4 h-4 text-[#9C7350] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search new drops, brand, or ID..."
              aria-label="Filter New Arrivals"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border border-[#E6DAC7] focus:border-[#B68B64] focus:ring-2 focus:ring-[#B68B64]/20 rounded-xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none transition-all"
            />
          </div>

          <select
            aria-label="Filter by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E6DAC7] rounded-xl text-[#4E3629] focus:outline-none focus:border-[#B68B64] w-full sm:w-auto sm:max-w-[185px]"
          >
            <option value="all">All Brands ({topBrandsInScope.length})</option>
            {topBrandsInScope.map((entry) => (
              <option key={entry.brand} value={entry.brand}>
                {entry.brand} ({entry.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by seller"
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E6DAC7] rounded-xl text-[#4E3629] focus:outline-none focus:border-[#B68B64] w-full sm:w-auto sm:max-w-[195px]"
          >
            <option value="all">All Sellers ({sellerOptions.length})</option>
            {sellerOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by marketplace"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as SourcePlatform | 'all')}
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E6DAC7] rounded-xl text-[#4E3629] focus:outline-none focus:border-[#B68B64] w-full sm:w-auto"
          >
            <option value="all">All Markets</option>
            <option value="weidian">Weidian</option>
            <option value="taobao">Taobao</option>
            <option value="1688">1688</option>
          </select>

          <select
            aria-label="Sort new arrivals"
            value={sortPreset}
            onChange={(e) => applySortPreset(e.target.value as SortPreset)}
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E6DAC7] rounded-xl text-[#2C1E16] focus:outline-none focus:border-[#B68B64] w-full sm:w-auto"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="trending">Sort: Best Sellers</option>
            <option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option>
            <option value="name-asc">Name: A → Z</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#9E3D2A] bg-[#FDF1EE] hover:bg-[#F9E2DC] rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Viewport */}
      {rows.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] py-16 px-6 text-center space-y-3">
          <p className="font-display text-3xl font-semibold text-[#2C1E16]">
            No new arrivals match these filters
          </p>
          <p className="text-sm text-[#6B5344]">
            Try clearing your search, category, brand, or seller filter.
          </p>
          {hasActiveFilters && (
            <div className="pt-2">
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[44px] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-xl transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'gallery' ? (
            <motion.div
              key={`new-gallery-${categoryFilter}-${paginated.page}-${sortPreset}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: VIEW_EASE }}
              className="space-y-6"
            >
              <div
                data-testid="new-arrivals-gallery-grid"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
              >
                {paginated.slice.map((item, idx) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    index={idx}
                    showCategory
                    onQuickView={onQuickView}
                    onOpenQcVault={onOpenQcVault}
                    onSelectCategory={onSelectCategory}
                  />
                ))}
              </div>

              {/* Pagination Bar */}
              <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6B5344]">
                <p className="font-mono tabular-nums">
                  Showing {(paginated.startIndex + 1).toLocaleString()}–
                  {paginated.endIndex.toLocaleString()} of {rows.length.toLocaleString()} new items
                </p>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                    className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <span className="font-mono font-semibold tabular-nums px-2.5 text-[#2C1E16]">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() => handlePageChange(Math.min(paginated.totalPages, paginated.page + 1))}
                    className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`new-sheet-${categoryFilter}-${paginated.page}-${sortPreset}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: VIEW_EASE }}
              className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] overflow-hidden shadow-[0_6px_24px_rgba(44,30,22,0.03)]"
            >
              <div className="overflow-x-auto">
                <table
                  data-testid="new-arrivals-table"
                  className="w-full text-left border-collapse min-w-[920px]"
                >
                  <thead>
                    <tr className="bg-[#F6EFE6] border-b border-[#E8DEC9] text-xs font-semibold text-[#6B5344]">
                      <th
                        scope="col"
                        className="py-3.5 pl-4 pr-2 w-10 font-mono border-r border-[#EAE0D2]"
                      >
                        #
                      </th>
                      <th
                        scope="col"
                        className="py-3.5 px-3 border-r border-[#EAE0D2] min-w-[230px]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleTableSort('name')}
                          className="inline-flex items-center gap-1 hover:text-[#2C1E16] cursor-pointer"
                        >
                          <span>Product</span>
                          <ArrowUpDown className="w-3 h-3 text-[#A68E7A]" aria-hidden="true" />
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="py-3.5 px-2.5 border-r border-[#EAE0D2] w-20 text-center"
                      >
                        Photo
                      </th>
                      <th
                        scope="col"
                        className="py-3.5 px-3 border-r border-[#EAE0D2] w-[170px]"
                      >
                        USFANS Link
                      </th>
                      <th
                        scope="col"
                        className="py-3.5 px-3 border-r border-[#EAE0D2] w-[155px]"
                      >
                        Weidian / Taobao
                      </th>
                      <th
                        scope="col"
                        className="py-3.5 px-3 border-r border-[#EAE0D2] w-[150px]"
                      >
                        QC Photos
                      </th>
                      <th scope="col" className="py-3.5 pl-3 pr-4 text-right w-28">
                        <button
                          type="button"
                          onClick={() => toggleTableSort('price')}
                          className="inline-flex items-center gap-1 hover:text-[#2C1E16] ml-auto cursor-pointer"
                        >
                          <span>Price</span>
                          <ArrowUpDown className="w-3 h-3 text-[#A68E7A]" aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F1E8DC] text-sm">
                    {paginated.slice.map((item, idx) => {
                      const rowNumber = paginated.startIndex + idx + 1;
                      return (
                        <tr
                          key={item.id}
                          data-testid="new-arrivals-row"
                          className="bg-[#FFFDF9] transition-colors hover:bg-[#FAF4EC]"
                        >
                          <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-[#A68E7A] tabular-nums border-r border-[#F1E8DC]">
                            {rowNumber}
                          </td>

                          <td className="py-2.5 px-3 border-r border-[#F1E8DC]">
                            <button
                              type="button"
                              onClick={() => onQuickView(item)}
                              className="text-left group/row cursor-pointer"
                            >
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8F6341]">
                                {item.brand} · {getCategoryMeta(item.category).label}
                              </div>
                              <div className="font-semibold text-[#2C1E16] group-hover/row:text-[#8F6341] transition-colors leading-snug">
                                {item.name}
                              </div>
                            </button>
                          </td>

                          <td className="py-2 px-2.5 border-r border-[#F1E8DC] text-center">
                            <div className="flex justify-center">
                              <ProductThumbnail
                                src={item.imageUrl}
                                alt={item.name}
                                size="sm"
                                onClick={() => onQuickView(item)}
                              />
                            </div>
                          </td>

                          <td className="py-2.5 px-3 border-r border-[#F1E8DC] font-mono text-xs">
                            <a
                              href={item.usfansUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#4E3629] hover:text-[#8F6341] hover:underline truncate max-w-[165px]"
                              title={item.usfansUrl}
                            >
                              <span className="truncate">{formatShortUrl(item.usfansUrl)}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0 text-[#B68B64]" aria-hidden="true" />
                            </a>
                          </td>

                          <td className="py-2.5 px-3 border-r border-[#F1E8DC] font-mono text-xs">
                            {item.referenceUrl ? (
                              <a
                                href={item.referenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#6B5344] hover:text-[#2C1E16] hover:underline truncate max-w-[150px]"
                                title={item.referenceUrl}
                              >
                                <span className="font-sans font-semibold text-[#4E3629]">
                                  {formatPlatformLabel(item.platform)}
                                </span>
                                <span className="truncate text-[#8E7666]">
                                  {item.itemId
                                    ? `#${item.itemId.slice(-6)}`
                                    : formatShortUrl(item.referenceUrl)}
                                </span>
                                <ArrowUpRight className="w-3 h-3 shrink-0 text-[#B68B64]" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[#A68E7A]">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 border-r border-[#F1E8DC] text-xs whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenQcVault(item)}
                                className="inline-flex items-center gap-1.5 font-semibold text-[#2D5A43] hover:text-[#234835] hover:underline cursor-pointer"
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
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8E7666] hover:text-[#2C1E16] hover:underline"
                                >
                                  <span>Yupoo Album</span>
                                  <ArrowUpRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 pl-3 pr-4 text-right font-mono text-sm font-semibold text-[#2C1E16] tabular-nums">
                            {formatCurrency(item.price)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3.5 border-t border-[#E8DEC9] bg-[#FAF6F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6B5344]">
                <p className="font-mono tabular-nums">
                  Showing {(paginated.startIndex + 1).toLocaleString()}–
                  {paginated.endIndex.toLocaleString()} of {rows.length.toLocaleString()} new items
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 bg-[#FFFDF9] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] hover:bg-[#F2E9DD] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <span className="font-mono font-semibold tabular-nums px-2 text-[#2C1E16]">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() => handlePageChange(Math.min(paginated.totalPages, paginated.page + 1))}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 bg-[#FFFDF9] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] hover:bg-[#F2E9DD] disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
