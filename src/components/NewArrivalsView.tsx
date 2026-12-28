import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
      {/* Header & Integrated Filter Toolbar (Pure Black + Crisp White + Rounded — No Average Price, No Export CSV) */}
      <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
              Latest Drops · New In
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.025em] mt-0.5">
              New Arrivals
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
              Newest verified pieces across{' '}
              <span className="font-mono font-semibold tabular-nums text-white">
                {sellerOptions.length}
              </span>{' '}
              sellers ·{' '}
              <span className="font-mono font-semibold tabular-nums text-white">
                {rows.length.toLocaleString()}
              </span>{' '}
              items
            </p>
          </div>

          <div
            role="group"
            aria-label="View mode"
            className="inline-flex items-center p-1 rounded-xl bg-black border border-[#222228] shrink-0"
          >
            <button
              type="button"
              data-testid="new-view-mode-gallery"
              onClick={() => setViewMode('gallery')}
              className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'gallery'
                  ? 'bg-white text-black'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              data-testid="new-view-mode-sheet"
              onClick={() => setViewMode('sheet')}
              className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'sheet'
                  ? 'bg-white text-black'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sheet</span>
            </button>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div
          role="tablist"
          aria-label="Filter new arrivals by category"
          className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-[#1D1D24] pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[36px] rounded-xl px-4 py-1.5 text-xs whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-black text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
            }`}
          >
            <span>All New</span>
            <span
              className={`font-mono text-[10.5px] tabular-nums ${
                categoryFilter === 'all' ? 'text-black/65' : 'text-[#71717A]'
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
                className={`min-h-[36px] rounded-xl px-4 py-1.5 text-xs whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-black text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    isActive ? 'text-black/65' : 'text-[#71717A]'
                  }`}
                >
                  {categoryCounts[tab.id].toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-3 border-t border-[#1D1D24]">
          <div className="col-span-2 sm:flex-1 sm:min-w-[200px] sm:max-w-xs relative">
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search new drops, brand, or ID..."
              aria-label="Filter New Arrivals"
              className="w-full min-h-[40px] rounded-xl pl-10 pr-3 py-2 text-sm bg-black focus:bg-[#111115] border border-[#27272A] focus:border-white text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none transition-colors"
            />
          </div>

          <select
            aria-label="Filter by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold bg-black hover:bg-[#111115] border border-[#27272A] text-[#F5F5F5] focus:outline-none focus:border-white w-full sm:w-auto sm:max-w-[185px]"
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
            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold bg-black hover:bg-[#111115] border border-[#27272A] text-[#F5F5F5] focus:outline-none focus:border-white w-full sm:w-auto sm:max-w-[195px]"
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
            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold bg-black hover:bg-[#111115] border border-[#27272A] text-[#F5F5F5] focus:outline-none focus:border-white w-full sm:w-auto"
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
            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold bg-black hover:bg-[#111115] border border-[#27272A] text-[#F5F5F5] focus:outline-none focus:border-white w-full sm:w-auto"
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
              className="col-span-2 sm:col-span-1 min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold text-[#EF4444] bg-[#180A0A] hover:bg-[#2A1010] border border-[#451A1A] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Viewport */}
      {rows.length === 0 ? (
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] py-16 px-6 text-center space-y-3">
          <p className="font-display text-2xl font-semibold text-white">
            No new arrivals match these filters
          </p>
          <p className="text-sm text-[#A1A1AA]">
            Try clearing your search, category, brand, or seller filter.
          </p>
          {hasActiveFilters && (
            <div className="pt-2">
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[42px] rounded-xl px-5 py-2.5 text-xs font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors cursor-pointer"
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
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: VIEW_EASE }}
              className="space-y-7"
            >
              <div
                data-testid="new-arrivals-gallery-grid"
                className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7"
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

              <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#A1A1AA]">
                <p className="font-mono tabular-nums">
                  Showing {(paginated.startIndex + 1).toLocaleString()}–
                  {paginated.endIndex.toLocaleString()} of {rows.length.toLocaleString()} new items
                </p>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1 px-3.5 py-1.5 bg-black hover:bg-[#141418] border border-[#27272A] font-mono font-semibold text-white disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono font-semibold tabular-nums px-2 text-white">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() => handlePageChange(Math.min(paginated.totalPages, paginated.page + 1))}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1 px-3.5 py-1.5 bg-black hover:bg-[#141418] border border-[#27272A] font-mono font-semibold text-white disabled:opacity-35 cursor-pointer"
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
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: VIEW_EASE }}
              className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table
                  data-testid="new-arrivals-table"
                  className="w-full text-left border-collapse min-w-[920px]"
                >
                  <thead>
                    <tr className="bg-[#0D0D11] border-b border-[#222228] font-mono text-[11px] uppercase tracking-[0.06em] text-[#A1A1AA]">
                      <th scope="col" className="py-3.5 pl-4 pr-2 w-10 border-r border-[#1D1D24]">
                        #
                      </th>
                      <th scope="col" className="py-3.5 px-3 border-r border-[#1D1D24] min-w-[230px]">
                        <button
                          type="button"
                          onClick={() => toggleTableSort('name')}
                          className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                        >
                          <span>Product</span>
                          <ArrowUpDown className="w-3 h-3 text-[#71717A]" aria-hidden="true" />
                        </button>
                      </th>
                      <th scope="col" className="py-3.5 px-2.5 border-r border-[#1D1D24] w-20 text-center">
                        Photo
                      </th>
                      <th scope="col" className="py-3.5 px-3 border-r border-[#1D1D24] w-[170px]">
                        USFANS Link
                      </th>
                      <th scope="col" className="py-3.5 px-3 border-r border-[#1D1D24] w-[155px]">
                        Weidian / Taobao
                      </th>
                      <th scope="col" className="py-3.5 px-3 border-r border-[#1D1D24] w-[150px]">
                        QC Photos
                      </th>
                      <th scope="col" className="py-3.5 pl-3 pr-4 text-right w-28">
                        <button
                          type="button"
                          onClick={() => toggleTableSort('price')}
                          className="inline-flex items-center gap-1 hover:text-white ml-auto cursor-pointer"
                        >
                          <span>Price</span>
                          <ArrowUpDown className="w-3 h-3 text-[#71717A]" aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#1D1D24] text-sm">
                    {paginated.slice.map((item, idx) => {
                      const rowNumber = paginated.startIndex + idx + 1;
                      return (
                        <tr
                          key={item.id}
                          data-testid="new-arrivals-row"
                          className="bg-black transition-colors hover:bg-[#0F0F13]"
                        >
                          <td className="py-3 pl-4 pr-2 font-mono text-xs text-[#71717A] tabular-nums border-r border-[#18181D]">
                            {rowNumber}
                          </td>

                          <td className="py-3 px-3 border-r border-[#18181D]">
                            <button
                              type="button"
                              onClick={() => onQuickView(item)}
                              className="text-left group/row cursor-pointer"
                            >
                              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                                {item.brand} · {getCategoryMeta(item.category).label}
                              </div>
                              <div className="font-medium text-[#E4E4E7] group-hover/row:text-white leading-snug transition-colors">
                                {item.name}
                              </div>
                            </button>
                          </td>

                          <td className="py-2.5 px-2.5 border-r border-[#18181D] text-center">
                            <div className="flex justify-center">
                              <ProductThumbnail
                                src={item.imageUrl}
                                alt={item.name}
                                size="sm"
                                onClick={() => onQuickView(item)}
                              />
                            </div>
                          </td>

                          <td className="py-3 px-3 border-r border-[#18181D] font-mono text-xs">
                            <a
                              href={item.usfansUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-white hover:underline truncate max-w-[165px]"
                              title={item.usfansUrl}
                            >
                              <span className="truncate">{formatShortUrl(item.usfansUrl)}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          </td>

                          <td className="py-3 px-3 border-r border-[#18181D] font-mono text-xs">
                            {item.referenceUrl ? (
                              <a
                                href={item.referenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-white hover:underline truncate max-w-[150px]"
                                title={item.referenceUrl}
                              >
                                <span className="font-sans font-semibold text-[#F5F5F5]">
                                  {formatPlatformLabel(item.platform)}
                                </span>
                                <span className="truncate text-[#71717A]">
                                  {item.itemId
                                    ? `#${item.itemId.slice(-6)}`
                                    : formatShortUrl(item.referenceUrl)}
                                </span>
                                <ArrowUpRight className="w-3 h-3 shrink-0 text-[#71717A]" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[#52525B]">—</span>
                            )}
                          </td>

                          <td className="py-3 px-3 border-r border-[#18181D] text-xs whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenQcVault(item)}
                                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#34D399] hover:underline cursor-pointer"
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
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] hover:text-white hover:underline"
                                >
                                  <span>Yupoo Album</span>
                                  <ArrowUpRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </td>

                          <td className="py-3 pl-3 pr-4 text-right font-mono text-sm font-semibold text-white tabular-nums">
                            {formatCurrency(item.price)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 border-t border-[#1F1F26] bg-[#0A0A0D] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                <p className="font-mono tabular-nums">
                  Showing {(paginated.startIndex + 1).toLocaleString()}–
                  {paginated.endIndex.toLocaleString()} of {rows.length.toLocaleString()} new items
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1 px-3.5 py-1.5 bg-black border border-[#27272A] font-mono font-semibold text-white hover:bg-[#141418] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono font-semibold tabular-nums px-2 text-white">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() => handlePageChange(Math.min(paginated.totalPages, paginated.page + 1))}
                    className="min-h-[38px] rounded-xl inline-flex items-center gap-1 px-3.5 py-1.5 bg-black border border-[#27272A] font-mono font-semibold text-white hover:bg-[#141418] disabled:opacity-35 cursor-pointer"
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
