import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  SearchX,
  ShieldCheck,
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

interface GlobalSearchResultsViewProps {
  query: string;
  products: ProductItem[];
  onClearSearch: () => void;
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const PAGE_SIZE = 50;

export const GlobalSearchResultsView: React.FC<GlobalSearchResultsViewProps> = ({
  query,
  products,
  onClearSearch,
  onSelectCategoryTab,
  onOpenQcVault,
}) => {
  const [page, setPage] = useState(1);

  const searchResult = useMemo(
    () => searchCatalogProducts(products, query, { limit: 1500 }),
    [products, query]
  );

  const paginated = useMemo(
    () => paginateItems(searchResult.matches, page, PAGE_SIZE),
    [searchResult.matches, page]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E7DFD2] rounded-2xl px-5 py-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] tracking-tight">
            Search Results for “{query}”
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            Found{' '}
            <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
              {searchResult.totalMatches.toLocaleString()}
            </span>{' '}
            matching pieces across all sheets
            {typeof searchResult.extractedMaxPrice === 'number'
              ? ` · filtered under ${formatCurrency(searchResult.extractedMaxPrice)}`
              : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onClearSearch}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-xl cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear Search</span>
        </button>
      </div>

      {searchResult.totalMatches === 0 ? (
        <div className="bg-white border border-[#E7DFD2] rounded-2xl py-16 px-6 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#F3ECE1] text-[#8B5E34] flex items-center justify-center mx-auto">
            <SearchX className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl font-semibold text-[#1C1917]">
            No items found for “{query}”
          </h3>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            Try searching a brand name like Ralph Lauren, Maison Margiela, Jordan, Balenciaga, Rick Owens, or a price limit like “hoodie under $40”.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E7DFD2] rounded-2xl overflow-hidden shadow-[0_6px_24px_rgba(28,25,23,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#F8F4EC] border-b border-[#E7DFD2] text-xs font-semibold text-[#57534E]">
                  <th scope="col" className="py-3 pl-4 pr-3 w-16">
                    Photo
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Product
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Sheet
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Links &amp; QC
                  </th>
                  <th scope="col" className="py-3 pl-3 pr-4 text-right">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E9DD] text-sm">
                {paginated.slice.map((item) => (
                  <tr
                    key={item.id}
                    className="bg-white hover:bg-[#FCF9F4] transition-colors"
                  >
                    <td className="py-2 pl-4 pr-3">
                      <ProductThumbnail src={item.imageUrl} alt={item.name} size="sm" />
                    </td>
                    <td className="py-2 px-3">
                      <p className="font-medium text-[#1C1917] leading-snug">{item.name}</p>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectCategoryTab(item.category)}
                        className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:underline cursor-pointer"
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
                          className="inline-flex items-center gap-0.5 font-semibold text-[#1C1917] hover:text-[#8B5E34] hover:underline"
                        >
                          <span>USFANS</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onOpenQcVault(item)}
                          className="inline-flex items-center gap-1 font-semibold text-[#2F5D46] hover:text-[#1D3E2E] hover:underline cursor-pointer"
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
                            className="inline-flex items-center gap-0.5 text-[#78716C] hover:text-[#1C1917] hover:underline"
                          >
                            <span>
                              {item.sourceSite === 'AAAAJersey' ? 'Yupoo (pw)' : 'Yupoo'}
                            </span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-2 pl-3 pr-4 text-right font-mono font-medium text-[#1C1917] tabular-nums">
                      {formatCurrency(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {paginated.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#E7DFD2] bg-[#F8F4EC]/80 flex items-center justify-between text-xs text-[#57534E]">
              <span className="font-mono tabular-nums">
                Page {paginated.page} / {paginated.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={paginated.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E7DFD2] rounded-lg hover:bg-[#F3ECE1] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={paginated.page >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E7DFD2] rounded-lg hover:bg-[#F3ECE1] disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
