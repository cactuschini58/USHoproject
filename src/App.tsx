import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Armchair,
  BookOpen,
  Home,
  Loader2,
  Menu,
  Search,
  Shirt,
  X,
} from 'lucide-react';
import { SEED_USFANS_CATALOG } from './data/seedCatalog';
import {
  CATEGORY_TABS,
  getCategoryMeta,
  hydrateCompactCatalog,
} from './utils/catalog';
import type {
  CategoryTabId,
  CompactCatalogRow,
  ProductItem,
  WorkspaceViewId,
} from './types/catalog';
import { HomeView } from './components/HomeView';
import { SpreadsheetView } from './components/SpreadsheetView';
import { DictionaryView } from './components/DictionaryView';
import { GlobalSearchResultsView } from './components/GlobalSearchResultsView';
import { QcVaultModal } from './components/QcVaultModal';

const SPRING_NAV = { type: 'spring' as const, stiffness: 460, damping: 36 };
const VIEW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function App() {
  const [products, setProducts] = useState<ProductItem[]>(SEED_USFANS_CATALOG);
  const [isHydratingCatalog, setIsHydratingCatalog] = useState(true);

  const [activeView, setActiveView] = useState<WorkspaceViewId>('home');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [qcVaultItem, setQcVaultItem] = useState<ProductItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    const catalogUrl = `${import.meta.env.BASE_URL}usfans-catalog.json?v=verified-v6`;
    fetch(catalogUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((catalogRows) => {
        if (cancelled) return;
        if (Array.isArray(catalogRows) && catalogRows.length > 0) {
          setProducts(hydrateCompactCatalog(catalogRows as CompactCatalogRow[]));
        }
      })
      .catch(() => {
        // Keep seed catalog visible on network failure
      })
      .finally(() => {
        if (!cancelled) setIsHydratingCatalog(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tabCounts = useMemo(() => {
    const counts: Record<CategoryTabId, number> = {
      'tops-hoodies': 0,
      'bottoms-denim': 0,
      outerwear: 0,
      footwear: 0,
      accessories: 0,
      furniture: 0,
    };
    for (const p of products) {
      counts[p.category] += 1;
    }
    return counts;
  }, [products]);

  const navigateToView = (view: WorkspaceViewId) => {
    setGlobalSearchQuery('');
    setActiveView(view);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isCategoryView = CATEGORY_TABS.some((t) => t.id === activeView);
  const isSearchingGlobally = globalSearchQuery.trim().length > 0;

  const currentBreadcrumb = useMemo(() => {
    if (isSearchingGlobally) return 'Search Results';
    if (activeView === 'home') return 'Home';
    if (activeView === 'dictionary') return 'A–Z Dictionary';
    return getCategoryMeta(activeView as CategoryTabId).label;
  }, [activeView, isSearchingGlobally]);

  const clothingTabs = CATEGORY_TABS.filter((t) => t.group === 'Clothing');
  const furnitureTab = CATEGORY_TABS.find((t) => t.id === 'furniture')!;

  const renderNavContent = (navPrefix: 'desktop' | 'mobile') => {
    const activePillId = `sidebarActiveNav-${navPrefix}`;

    const renderNavButton = ({
      id,
      label,
      icon,
      count,
      isActive,
    }: {
      id: WorkspaceViewId;
      label: string;
      icon: React.ReactNode;
      count?: string;
      isActive: boolean;
    }) => (
      <button
        key={id}
        type="button"
        onClick={() => navigateToView(id)}
        className={`relative w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer ${
          isActive
            ? 'text-[#1C1917] font-semibold'
            : 'text-[#57534E] hover:text-[#1C1917] hover:bg-white/60 font-medium'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId={activePillId}
            transition={SPRING_NAV}
            className="absolute inset-0 rounded-xl bg-white border border-[#E7DFD2] shadow-[0_2px_10px_rgba(28,25,23,0.04)]"
            aria-hidden="true"
          />
        )}
        <span className="relative z-10 flex items-center gap-2.5 truncate">
          {icon}
          <span className="truncate">{label}</span>
        </span>
        {count && (
          <span
            className={`relative z-10 font-mono text-[11px] tabular-nums ${
              isActive ? 'text-[#8B5E34]' : 'text-[#8C8277]'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );

    return (
      <div className="flex flex-col h-full bg-[#F3ECE1] text-[#1C1917]">
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#E5DAC8] shrink-0">
          <motion.button
            type="button"
            whileHover={{ x: 1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigateToView('home')}
            className="flex items-center gap-2.5 text-left group min-w-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl bg-[#1C1917] text-[#FAF7F2] font-display font-bold text-base flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:scale-105">
              U
            </span>
            <div className="min-w-0 leading-tight">
              <span className="block font-display text-base font-bold tracking-tight text-[#1C1917] whitespace-nowrap">
                USHop project
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8B5E34]">
                Curated Catalog
              </span>
            </div>
          </motion.button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Catalog navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div>
            <p className="px-3 text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C8277] mb-2">
              Discover
            </p>
            <div className="space-y-1">
              {renderNavButton({
                id: 'home',
                label: 'Home',
                isActive: !isSearchingGlobally && activeView === 'home',
                icon: (
                  <Home
                    className={`w-4 h-4 shrink-0 ${
                      !isSearchingGlobally && activeView === 'home'
                        ? 'text-[#8B5E34]'
                        : 'text-[#8C8277]'
                    }`}
                    aria-hidden="true"
                  />
                ),
              })}

              {renderNavButton({
                id: 'dictionary',
                label: 'A–Z Dictionary',
                count: 'A–Z',
                isActive: !isSearchingGlobally && activeView === 'dictionary',
                icon: (
                  <BookOpen
                    className={`w-4 h-4 shrink-0 ${
                      !isSearchingGlobally && activeView === 'dictionary'
                        ? 'text-[#8B5E34]'
                        : 'text-[#8C8277]'
                    }`}
                    aria-hidden="true"
                  />
                ),
              })}
            </div>
          </div>

          <div>
            <p className="px-3 text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C8277] mb-2">
              Catalog Sheets
            </p>
            <div className="space-y-1">
              {clothingTabs.map((tab) => {
                const active = !isSearchingGlobally && activeView === tab.id;
                return renderNavButton({
                  id: tab.id,
                  label: tab.label,
                  count: tabCounts[tab.id].toLocaleString(),
                  isActive: active,
                  icon: (
                    <Shirt
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#8B5E34]' : 'text-[#8C8277]'}`}
                      aria-hidden="true"
                    />
                  ),
                });
              })}
            </div>
          </div>

          <div>
            <p className="px-3 text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C8277] mb-2">
              Objects &amp; Living
            </p>
            {renderNavButton({
              id: 'furniture',
              label: furnitureTab.label,
              count: tabCounts.furniture.toLocaleString(),
              isActive: !isSearchingGlobally && activeView === 'furniture',
              icon: (
                <Armchair
                  className={`w-4 h-4 shrink-0 ${
                    !isSearchingGlobally && activeView === 'furniture'
                      ? 'text-[#8B5E34]'
                      : 'text-[#8C8277]'
                  }`}
                  aria-hidden="true"
                />
              ),
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-[#E5DAC8] bg-[#EDE4D5]/70 shrink-0">
          <p className="font-display text-sm font-semibold text-[#1C1917] truncate">
            USHop project
          </p>
          <p className="text-[11px] text-[#6B6258] font-mono tabular-nums mt-0.5">
            {products.length.toLocaleString()} products
          </p>
        </div>
      </div>
    );
  };

  const viewKey = isSearchingGlobally ? 'global-search' : activeView;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex">
        {/* Desktop Left Navigation Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#F3ECE1] border-r border-[#E5DAC8] sticky top-0 h-screen">
          {renderNavContent('desktop')}
        </aside>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-40 lg:hidden flex"
            >
              <div
                className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
                className="relative z-10 w-72 max-w-[85vw] bg-[#F3ECE1] h-full border-r border-[#E5DAC8] shadow-2xl"
              >
                {renderNavContent('mobile')}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Header */}
          <header className="sticky top-0 z-20 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7DFD2] min-h-16 px-4 sm:px-6 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 text-[#57534E] hover:text-[#1C1917] rounded-lg shrink-0 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => navigateToView('home')}
                  className="lg:hidden font-display text-lg font-bold text-[#1C1917] tracking-tight cursor-pointer"
                >
                  USHop project
                </button>
                <span className="lg:hidden text-[#C9B9A3]" aria-hidden="true">
                  /
                </span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h1
                    key={currentBreadcrumb}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: VIEW_EASE }}
                    className="font-display text-xl font-semibold text-[#1C1917] truncate tracking-tight"
                  >
                    {currentBreadcrumb}
                  </motion.h1>
                </AnimatePresence>
                {isHydratingCatalog && (
                  <Loader2
                    className="w-3.5 h-3.5 text-[#8B5E34] animate-spin shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            {/* Global Search Bar */}
            <div className="order-3 sm:order-2 w-full sm:flex-1 sm:max-w-lg relative">
              <Search
                className="w-4 h-4 text-[#8C8277] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder={`Search ${products.length.toLocaleString()} products, brands...`}
                aria-label="Search entire catalog"
                className="w-full pl-10 pr-8 py-2 text-sm bg-white border border-[#E7DFD2] rounded-xl text-[#1C1917] placeholder:text-[#A89F91] focus:outline-none focus:border-[#8B5E34] focus:ring-1 focus:ring-[#8B5E34] transition-all duration-150"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#8C8277] hover:text-[#1C1917] rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="order-2 sm:order-3 hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigateToView('dictionary')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F3ECE1] border border-[#E7DFD2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#8B5E34]" aria-hidden="true" />
                <span>A–Z Index</span>
              </button>
            </div>
          </header>

          {/* Main Viewport */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewKey}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: VIEW_EASE }}
              >
                {isSearchingGlobally ? (
                  <GlobalSearchResultsView
                    query={globalSearchQuery.trim()}
                    products={products}
                    onClearSearch={() => setGlobalSearchQuery('')}
                    onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                    onOpenQcVault={(item) => setQcVaultItem(item)}
                  />
                ) : (
                  <>
                    {activeView === 'home' && (
                      <HomeView
                        products={products}
                        onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                        onOpenDictionary={() => navigateToView('dictionary')}
                        onOpenQcVault={(item) => setQcVaultItem(item)}
                      />
                    )}

                    {activeView === 'dictionary' && (
                      <DictionaryView
                        products={products}
                        onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                        onOpenQcVault={(item) => setQcVaultItem(item)}
                      />
                    )}

                    {isCategoryView && (
                      <SpreadsheetView
                        activeCategory={activeView as CategoryTabId}
                        products={products}
                        onSelectCategory={(tabId) => navigateToView(tabId)}
                        onOpenQcVault={(item) => setQcVaultItem(item)}
                      />
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Authentic Per-Product QC Vault Modal */}
        <QcVaultModal item={qcVaultItem} onClose={() => setQcVaultItem(null)} />
      </div>
    </MotionConfig>
  );
}
