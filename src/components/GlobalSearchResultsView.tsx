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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] px-5 sm:px-6 py-4 shadow-[0_4px_20px_rgba(44,30,22,0.03)]">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#2C1E16] tracking-tight">
            Results for “{query}”
          </h2>
          <p className="text-xs sm:text-sm text-[#6B5344] mt-0.5">
            Found{' '}
            <span className="font-mono tabular-nums font-semibold text-[#8F6341]">
              {searchResult.totalMatches.toLocaleString()}
            </span>{' '}
            items across the catalog
            {typeof searchResult.extractedMaxPrice === 'number'
              ? ` · under ${formatCurrency(searchResult.extractedMaxPrice)}`
              : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-2xl bg-[#F4EDE3] border border-[#E6DAC7]">
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'gallery'
                  ? 'bg-[#4E3629] text-[#FAF6F0] shadow-xs'
                  : 'text-[#6B5344] hover:text-[#2C1E16]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sheet')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'sheet'
                  ? 'bg-[#4E3629] text-[#FAF6F0] shadow-xs'
                  : 'text-[#6B5344] hover:text-[#2C1E16]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sheet</span>
            </button>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onClearSearch}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </motion.button>
        </div>
      </div>

      {searchResult.totalMatches === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] py-16 px-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F4EDE3] text-[#8F6341] flex items-center justify-center mx-auto">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-3xl font-semibold text-[#2C1E16]">
            No results for “{query}”
          </h3>
          <p className="text-sm text-[#6B5344] max-w-md mx-auto">
            Try searching a brand like Ralph Lauren, Maison Margiela, Jordan, Balenciaga, Rick Owens, or a price filter like “hoodie under $40”.
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'gallery' ? (
            <motion.div
              key={`search-gallery-${paginated.page}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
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
                <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-2xl px-5 py-3.5 flex items-center justify-between text-xs text-[#6B5344]">
                  <span className="font-mono font-semibold tabular-nums text-[#2C1E16]">
                    {paginated.page} / {paginated.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={paginated.page <= 1}
                      onClick={() => handlePageChange(Math.max(1, paginated.page - 1))}
                      className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Previous</span>
                    </button>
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
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`search-sheet-${paginated.page}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] overflow-hidden shadow-[0_6px_24px_rgba(44,30,22,0.03)]"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#F6EFE6] border-b border-[#E8DEC9] text-xs font-semibold text-[#6B5344]">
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
                  <tbody className="divide-y divide-[#F1E8DC] text-sm">
                    {paginated.slice.map((item) => (
                      <tr
                        key={item.id}
                        className="bg-[#FFFDF9] hover:bg-[#FAF4EC] transition-colors"
                      >
                        <td className="py-2 pl-4 pr-3">
                          <ProductThumbnail
                            src={item.imageUrl}
                            alt={item.name}
                            size="sm"
                            onClick={() => onQuickView(item)}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onQuickView(item)}
                            className="text-left group cursor-pointer"
                          >
                            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8F6341]">
                              {item.brand}
                            </p>
                            <p className="font-semibold text-[#2C1E16] group-hover:text-[#8F6341] transition-colors leading-snug">
                              {item.name}
                            </p>
                          </button>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectCategoryTab(item.category)}
                            className="text-xs font-semibold text-[#6B5344] hover:text-[#8F6341] hover:underline cursor-pointer"
                          >
                            {getCategoryMeta(item.category).label}
                          </button>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-xs">
                          <div className="flex items-center gap-3">
                            <a
                              href={item.usfansUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-semibold text-[#4E3629] hover:text-[#8F6341] hover:underline"
                            >
                              <span>USFANS</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenQcVault(item)}
                              className="inline-flex items-center gap-1 font-semibold text-[#2D5A43] hover:text-[#234835] hover:underline cursor-pointer"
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
                                className="inline-flex items-center gap-0.5 text-[#8E7666] hover:text-[#2C1E16] hover:underline"
                              >
                                <span>
                                  {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw)' : 'Yupoo'}
                                </span>
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-2 pl-3 pr-4 text-right font-mono font-semibold text-[#2C1E16] tabular-nums">
                          {formatCurrency(item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {paginated.totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-[#E8DEC9] bg-[#FAF6F0] flex items-center justify-between text-xs text-[#6B5344]">
                  <span className="font-mono font-semibold tabular-nums text-[#2C1E16]">
                    {paginated.page} / {paginated.totalPages}
                  </span>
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
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
