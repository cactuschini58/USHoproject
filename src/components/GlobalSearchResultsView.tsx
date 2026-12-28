import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  LayoutGrid,
  SearchX,
  ShieldCheck,
  Table2,
  X,
} from 'lucide-react';
import type { CategoryTabId, ProductItem } from '../types/catalog';
import {
  formatCurrency,
  getCategoryMeta,
  paginateItems,
  searchCatalogProducts,
} from '../utils/catalog';
import { ProductThumbnail } from './ProductThumbnail';
import { ProductCard } from './ProductCard';

interface GlobalSearchResultsViewProps {
  query: string;
  products: ProductItem[];
  onClearSearch: () => void;
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const PAGE_SIZE_GALLERY = 36;
const PAGE_SIZE_SHEET = 50;

export const GlobalSearchResultsView: React.FC<GlobalSearchResultsViewProps> = ({
  query,
  products,
  onClearSearch,
  onSelectCategoryTab,
  onQuickView,
  onOpenQcVault,
}) => {
  const [viewMode, setViewMode] = useState<'gallery' | 'sheet'>('gallery');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, viewMode]);

  const searchResult = useMemo(
    () => searchCatalogProducts(products, query, { limit: 1500 }),
    [products, query]
  );

  const pageSize = viewMode === 'gallery' ? PAGE_SIZE_GALLERY : PAGE_SIZE_SHEET;
  const paginated = useMemo(
    () => paginateItems(searchResult.matches, page, pageSize),
    [searchResult.matches, page, pageSize]
  );

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] px-4 sm:px-6 py-4">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
            Search Results
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-[-0.02em] mt-0.5">
            Results for “{query}”
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA] mt-0.5">
            Found{' '}
            <span className="font-mono tabular-nums font-semibold text-white">
              {searchResult.totalMatches.toLocaleString()}
            </span>{' '}
            items across the archive
            {typeof searchResult.extractedMaxPrice === 'number'
              ? ` · under ${formatCurrency(searchResult.extractedMaxPrice)}`
              : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-black border border-[#222228]">
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
              onClick={() => setViewMode('sheet')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'sheet'
                  ? 'bg-white text-black'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sheet</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClearSearch}
            className="min-h-[40px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-black hover:bg-[#141418] border border-[#27272A] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {searchResult.totalMatches === 0 ? (
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] py-16 px-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-black border border-[#27272A] text-[#71717A] flex items-center justify-center mx-auto">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-2xl font-semibold text-white">
            No results for “{query}”
          </h3>
          <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
            Try searching a brand like Ralph Lauren, Maison Margiela, Jordan, Balenciaga, Rick Owens, or a price filter like “hoodie under $40”.
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'gallery' ? (
            <motion.div
              key={`search-gallery-${paginated.page}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-7"
            >
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
                {paginated.slice.map((item, idx) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    index={idx}
                    showCategory
                    onQuickView={onQuickView}
                    onOpenQcVault={onOpenQcVault}
                    onSelectCategory={onSelectCategoryTab}
                  />
                ))}
              </div>

              {paginated.totalPages > 1 && (
                <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] px-5 py-3 flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span className="font-mono font-semibold tabular-nums text-white">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={paginated.page <= 1}
                      onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                      className="min-h-[38px] rounded-xl inline-flex items-center gap-1 px-3.5 py-1.5 bg-black hover:bg-[#141418] border border-[#27272A] font-mono font-semibold text-white disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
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
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`search-sheet-${paginated.page}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#0D0D11] border-b border-[#222228] font-mono text-[11px] uppercase tracking-[0.06em] text-[#A1A1AA]">
                      <th scope="col" className="py-3.5 pl-4 pr-3 w-16">
                        Photo
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Product
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Category
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Links &amp; QC
                      </th>
                      <th scope="col" className="py-3.5 pl-3 pr-4 text-right">
                        Price
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D1D24] text-sm">
                    {paginated.slice.map((item) => (
                      <tr key={item.id} className="bg-black hover:bg-[#0F0F13] transition-colors">
                        <td className="py-2.5 pl-4 pr-3">
                          <ProductThumbnail
                            src={item.imageUrl}
                            alt={item.name}
                            size="sm"
                            onClick={() => onQuickView(item)}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => onQuickView(item)}
                            className="text-left group cursor-pointer"
                          >
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                              {item.brand}
                            </p>
                            <p className="font-medium text-[#E4E4E7] group-hover:text-white leading-snug transition-colors">
                              {item.name}
                            </p>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectCategoryTab(item.category)}
                            className="text-xs font-semibold text-[#A1A1AA] hover:text-white cursor-pointer"
                          >
                            {getCategoryMeta(item.category).label}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs">
                          <div className="flex items-center gap-3">
                            <a
                              href={item.usfansUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-mono font-semibold text-white hover:underline"
                            >
                              <span>USFANS</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenQcVault(item)}
                              className="inline-flex items-center gap-1 font-mono font-semibold text-[#34D399] hover:underline cursor-pointer"
                            >
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              <span>QC</span>
                              <FolderOpen className="w-3 h-3 opacity-75" aria-hidden="true" />
                            </button>
                            {item.yupooUrl && (
                              <a
                                href={item.yupooUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#71717A] hover:text-white hover:underline"
                              >
                                <span>
                                  {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw)' : 'Yupoo'}
                                </span>
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right font-mono font-semibold text-white tabular-nums">
                          {formatCurrency(item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {paginated.totalPages > 1 && (
                <div className="px-5 py-3 border-t border-[#1F1F26] bg-[#0A0A0D] flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span className="font-mono font-semibold tabular-nums text-white">
                    {paginated.page} / {paginated.totalPages}
                  </span>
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
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
