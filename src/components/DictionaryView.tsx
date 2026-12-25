import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
      <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] p-5 sm:p-6 shadow-[0_4px_20px_rgba(44,30,22,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#9C7350]">
              Alphabetical Catalog
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] tracking-tight mt-0.5">
              A–Z Brand &amp; Product Index
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5344] mt-1">
              <span className="font-mono font-semibold text-[#2C1E16]">
                {dictionary.items.length.toLocaleString()}
              </span>{' '}
              entries sorted by {mode === 'brand' ? 'brand' : 'product name'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl border border-[#E6DAC7] bg-[#F4EDE3] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('brand')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  mode === 'brand'
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
                    : 'text-[#6B5344] hover:text-[#2C1E16]'
                }`}
              >
                By Brand
              </button>
              <button
                type="button"
                onClick={() => setMode('name')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  mode === 'name'
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
                    : 'text-[#6B5344] hover:text-[#2C1E16]'
                }`}
              >
                By Product
              </button>
            </div>

            <div className="inline-flex rounded-xl border border-[#E6DAC7] bg-[#F4EDE3] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'gallery'
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
                    : 'text-[#6B5344] hover:text-[#2C1E16]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Gallery</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'sheet'
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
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
              onClick={() => setDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#4E3629] bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E5D7C3] rounded-xl cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#8F6341]" aria-hidden="true" />
              <span>{direction === 'asc' ? 'A → Z' : 'Z → A'}</span>
            </motion.button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="w-4 h-4 text-[#9C7350] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by brand, item, or ID..."
              aria-label="Filter alphabetical dictionary"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border border-[#E6DAC7] focus:border-[#B68B64] focus:ring-2 focus:ring-[#B68B64]/20 rounded-xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none transition-all"
            />
          </div>

          <select
            aria-label="Filter dictionary by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryTabId | 'all')}
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#FAF6F0] hover:bg-[#F2E9DD] border border-[#E6DAC7] rounded-xl text-[#4E3629] focus:outline-none focus:border-[#B68B64]"
          >
            <option value="all">All Categories</option>
            {CATEGORY_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.label}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive A–Z Letter Index Strip (touch-friendly sizing) */}
        <nav
          aria-label="Alphabetical letter filter"
          className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#F1E8DC]"
        >
          <button
            type="button"
            onClick={() => setSelectedLetter('ALL')}
            className={`min-h-[34px] px-3 py-1 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
              selectedLetter === 'ALL'
                ? 'bg-[#4E3629] text-[#FAF6F0] border-[#4E3629] font-semibold shadow-2xs'
                : 'bg-[#FAF6F0] text-[#6B5344] border-[#E6DAC7] hover:bg-[#F2E9DD] font-medium'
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
                className={`min-w-[34px] h-[34px] text-xs font-mono rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#8F6341] text-[#FFFDF9] border-[#8F6341] font-semibold cursor-pointer shadow-2xs'
                    : count > 0
                      ? 'bg-[#FFFDF9] text-[#2C1E16] border-[#E6DAC7] hover:border-[#B68B64] hover:text-[#8F6341] font-medium cursor-pointer'
                      : 'bg-[#FAF6F0] text-[#D3C1AD] border-[#F1E8DC] cursor-not-allowed'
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
        <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] py-14 px-6 text-center">
          <p className="font-display text-3xl font-semibold text-[#2C1E16]">
            No items under “{selectedLetter}”
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLetter('ALL');
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-4 min-h-[44px] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-xl transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'gallery' ? (
        <div className="space-y-6">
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

          <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6B5344]">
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
                className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#FAF6F0] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] hover:bg-[#F2E9DD] disabled:opacity-40 cursor-pointer"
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
                className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#FAF6F0] border border-[#E5D7C3] rounded-xl font-semibold text-[#2C1E16] hover:bg-[#F2E9DD] disabled:opacity-40 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFDF9] border border-[#E8DEC9] rounded-[26px] overflow-hidden shadow-[0_6px_24px_rgba(44,30,22,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#F6EFE6] border-b border-[#E8DEC9] text-xs font-semibold text-[#6B5344]">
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
                    <td className="py-2 px-3 font-semibold text-[#8F6341] whitespace-nowrap">
                      {item.brand}
                    </td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => onQuickView(item)}
                        className="text-left font-semibold text-[#2C1E16] hover:text-[#8F6341] transition-colors leading-snug cursor-pointer"
                      >
                        {item.name}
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

          <div className="px-5 py-3.5 border-t border-[#E8DEC9] bg-[#FAF6F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6B5344]">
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
        </div>
      )}
    </div>
  );
};
