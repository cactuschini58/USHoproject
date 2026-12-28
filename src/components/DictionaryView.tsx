import React, { useEffect, useMemo, useState } from 'react';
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
import { ProductCard } from './ProductCard';

interface DictionaryViewProps {
  products: ProductItem[];
  onSelectCategoryTab: (tabId: CategoryTabId) => void;
  onQuickView: (item: ProductItem) => void;
  onOpenQcVault: (item: ProductItem) => void;
}

const PAGE_SIZE_SHEET = 60;
const PAGE_SIZE_GALLERY = 36;

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  products,
  onSelectCategoryTab,
  onQuickView,
  onOpenQcVault,
}) => {
  const [viewMode, setViewMode] = useState<'sheet' | 'gallery'>('gallery');
  const [mode, setMode] = useState<DictionarySortMode>('brand');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryTabId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [mode, selectedLetter, categoryFilter, searchQuery, direction, viewMode]);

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

  const pageSize = viewMode === 'gallery' ? PAGE_SIZE_GALLERY : PAGE_SIZE_SHEET;
  const paginated = useMemo(
    () => paginateItems(dictionary.items, page, pageSize),
    [dictionary.items, page, pageSize]
  );

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
              Alphabetical Archive
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.025em] mt-0.5">
              A–Z Brand &amp; Product Index
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
              <span className="font-mono font-semibold text-white">
                {dictionary.items.length.toLocaleString()}
              </span>{' '}
              entries sorted by {mode === 'brand' ? 'brand' : 'product name'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl border border-[#222228] bg-black p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode('brand')}
                className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold text-xs transition-colors cursor-pointer ${
                  mode === 'brand'
                    ? 'bg-white text-black'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                By Brand
              </button>
              <button
                type="button"
                onClick={() => setMode('name')}
                className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold text-xs transition-colors cursor-pointer ${
                  mode === 'name'
                    ? 'bg-white text-black'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                By Product
              </button>
            </div>

            <div className="inline-flex rounded-xl border border-[#222228] bg-black p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
                className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
              onClick={() => setDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[40px] rounded-xl inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-semibold text-white bg-black hover:bg-[#141418] border border-[#27272A] cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              <span>{direction === 'asc' ? 'A → Z' : 'Z → A'}</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by brand, item, or ID..."
              aria-label="Filter alphabetical dictionary"
              className="w-full min-h-[40px] rounded-xl pl-10 pr-3 py-2 text-sm bg-black focus:bg-[#111115] border border-[#27272A] focus:border-white text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none transition-colors"
            />
          </div>

          <select
            aria-label="Filter dictionary by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryTabId | 'all')}
            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold bg-black hover:bg-[#111115] border border-[#27272A] text-[#F5F5F5] focus:outline-none focus:border-white"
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
          className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#1D1D24]"
        >
          <button
            type="button"
            onClick={() => setSelectedLetter('ALL')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-mono border transition-colors cursor-pointer ${
              selectedLetter === 'ALL'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-black text-[#A1A1AA] border-[#222228] hover:border-white/50 hover:text-white font-medium'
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
                className={`min-w-[32px] h-[32px] rounded-lg text-xs font-mono border transition-colors ${
                  active
                    ? 'bg-white text-black border-white font-semibold cursor-pointer'
                    : count > 0
                      ? 'bg-black text-[#F5F5F5] border-[#222228] hover:border-white hover:text-white font-medium cursor-pointer'
                      : 'bg-[#070709] text-[#3F3F46] border-[#18181B] cursor-not-allowed'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Results Area */}
      {dictionary.items.length === 0 ? (
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] py-14 px-6 text-center">
          <p className="font-display text-2xl font-semibold text-white">
            No items under “{selectedLetter}”
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLetter('ALL');
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-4 min-h-[42px] rounded-xl px-5 py-2.5 text-xs font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'gallery' ? (
        <div className="space-y-7">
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

          <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#A1A1AA]">
            <p className="font-mono tabular-nums">
              Showing {(paginated.startIndex + 1).toLocaleString()}–
              {paginated.endIndex.toLocaleString()} of {dictionary.items.length.toLocaleString()}{' '}
              entries
            </p>
            <div className="flex items-center justify-between sm:justify-end gap-2">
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
        </div>
      ) : (
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#1F1F26] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#0D0D11] border-b border-[#222228] font-mono text-[11px] uppercase tracking-[0.06em] text-[#A1A1AA]">
                  <th scope="col" className="py-3.5 pl-4 pr-3 w-16">
                    Photo
                  </th>
                  <th scope="col" className="py-3.5 px-3">
                    Brand
                  </th>
                  <th scope="col" className="py-3.5 px-3">
                    Product Name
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
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold uppercase text-white whitespace-nowrap">
                      {item.brand}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onQuickView(item)}
                        className="text-left font-medium text-[#E4E4E7] hover:text-white transition-colors leading-snug cursor-pointer"
                      >
                        {item.name}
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

          <div className="px-5 py-3 border-t border-[#1F1F26] bg-[#0A0A0D] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#A1A1AA]">
            <p className="font-mono tabular-nums">
              Showing {(paginated.startIndex + 1).toLocaleString()}–
              {paginated.endIndex.toLocaleString()} of {dictionary.items.length.toLocaleString()}{' '}
              entries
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
        </div>
      )}
    </div>
  );
};
