import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryTabId, DictionarySortMode, ProductItem } from '../types/catalog';
import {
  ALPHABET_LETTERS,
  CATEGORY_TABS,
  buildAlphabeticalDictionary,
  formatCurrency,
  getCategoryMeta,
  paginateItems,
} from '../utils/catalog';
import { ProductThumbnail } from './ProductThumbnail';

interface DictionaryViewProps {
  products: ProductItem[];
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const PAGE_SIZE = 60;

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  products,
  onSelectCategoryTab,
  onOpenQcVault,
}) => {
  const [mode, setMode] = useState<DictionarySortMode>('brand');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryTabId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [mode, selectedLetter, categoryFilter, searchQuery, direction]);

  const dictionary = useMemo(
    () =>
      buildAlphabeticalDictionary(products, {
        mode,
        letter: selectedLetter,
        category: categoryFilter,
        searchQuery,
        direction,
      }),
    [products, mode, selectedLetter, categoryFilter, searchQuery, direction]
  );

  const paginated = useMemo(
    () => paginateItems(dictionary.items, page, PAGE_SIZE),
    [dictionary.items, page]
  );

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white border border-[#E7DFD2] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#8B5E34]">
              Alphabetical Catalog
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#1C1917] tracking-tight mt-0.5">
              A–Z Brand &amp; Product Dictionary
            </h2>
            <p className="text-xs text-[#57534E] mt-1">
              {dictionary.items.length.toLocaleString()} entries sorted alphabetically by{' '}
              {mode === 'brand' ? 'brand name' : 'product title'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl border border-[#E7DFD2] bg-[#FAF7F2] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('brand')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  mode === 'brand'
                    ? 'bg-[#1C1917] text-[#FAF7F2]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                By Brand
              </button>
              <button
                type="button"
                onClick={() => setMode('name')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  mode === 'name'
                    ? 'bg-[#1C1917] text-[#FAF7F2]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                By Product
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-white border border-[#E7DFD2] hover:bg-[#F3ECE1] rounded-xl cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#8B5E34]" aria-hidden="true" />
              <span>{direction === 'asc' ? 'A → Z' : 'Z → A'}</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="w-4 h-4 text-[#8C8277] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter dictionary by brand, item, or ID..."
              aria-label="Filter alphabetical dictionary"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF7F2] border border-[#E7DFD2] rounded-xl text-[#1C1917] placeholder:text-[#A89F91] focus:bg-white focus:outline-none focus:border-[#8B5E34]"
            />
          </div>

          <select
            aria-label="Filter dictionary by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryTabId | 'all')}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E7DFD2] rounded-xl text-[#44403C] focus:outline-none focus:border-[#8B5E34]"
          >
            <option value="all">All Categories</option>
            {CATEGORY_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.label}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive A–Z Letter Index Strip */}
        <nav
          aria-label="Alphabetical letter filter"
          className="flex flex-wrap items-center gap-1 pt-2 border-t border-[#F2EAE0]"
        >
          <button
            type="button"
            onClick={() => setSelectedLetter('ALL')}
            className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
              selectedLetter === 'ALL'
                ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] font-semibold'
                : 'bg-[#FAF7F2] text-[#57534E] border-[#E7DFD2] hover:bg-[#F3ECE1]'
            }`}
          >
            ALL ({dictionary.totalMatchingBeforeLetter.toLocaleString()})
          </button>

          {ALPHABET_LETTERS.map((letter) => {
            const count = dictionary.letterCounts[letter] ?? 0;
            const active = selectedLetter === letter;
            return (
              <button
                key={letter}
                type="button"
                disabled={count === 0}
                onClick={() => setSelectedLetter(letter)}
                title={`${letter}: ${count} items`}
                className={`w-8 h-7 text-xs font-mono rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] font-semibold cursor-pointer'
                    : count > 0
                      ? 'bg-white text-[#1C1917] border-[#E7DFD2] hover:bg-[#F3ECE1] cursor-pointer'
                      : 'bg-[#FAF7F2] text-[#C9B9A3] border-[#F0E9DD] cursor-not-allowed'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Alphabetical Dictionary Table (NO Rating, NO Sales/mo) */}
      <div className="bg-white border border-[#E7DFD2] rounded-2xl overflow-hidden shadow-[0_6px_24px_rgba(28,25,23,0.03)]">
        {dictionary.items.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="font-display text-xl font-semibold text-[#1C1917]">
              No items under letter “{selectedLetter}”
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLetter('ALL');
                setSearchQuery('');
                setCategoryFilter('all');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1C1917] hover:bg-[#3A342E] rounded-xl cursor-pointer"
            >
              Reset Dictionary Filters
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-[#F8F4EC] border-b border-[#E7DFD2] text-xs font-semibold text-[#57534E]">
                    <th scope="col" className="py-3 pl-4 pr-3 w-16">
                      Photo
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Brand
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Product Name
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
                      <td className="py-2 px-3 font-semibold text-[#1C1917] whitespace-nowrap">
                        {item.brand}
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

            <div className="px-4 py-3 border-t border-[#E7DFD2] bg-[#F8F4EC]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
              <p className="font-mono tabular-nums">
                Showing {(paginated.startIndex + 1).toLocaleString()}–
                {paginated.endIndex.toLocaleString()} of {dictionary.items.length.toLocaleString()}{' '}
                entries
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
    </div>
  );
};
