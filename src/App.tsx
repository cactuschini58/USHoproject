import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  Armchair,
  BookOpen,
  Gift,
  Home,
  LayoutGrid,
  Loader2,
  Menu,
  Search,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import { SEED_USFANS_CATALOG } from './data/seedCatalog';
import {
  CATEGORY_TABS,
  getCategoryMeta,
  hydrateCompactCatalog,
  selectNewArrivals,
} from './utils/catalog';
import type {
  CategoryTabId,
  CompactCatalogRow,
  ProductItem,
  WorkspaceViewId,
} from './types/catalog';
import { BrandLogo } from './components/BrandLogo';
import { HomeView } from './components/HomeView';
import { NewArrivalsView } from './components/NewArrivalsView';
import { SpreadsheetView } from './components/SpreadsheetView';
import { DictionaryView } from './components/DictionaryView';
import { GlobalSearchResultsView } from './components/GlobalSearchResultsView';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { QcVaultModal } from './components/QcVaultModal';
import {
  advanceSequenceCursor,
  type SequenceCursor,
} from './utils/i18n/locale/formats/collation/norm_table';
import {
  startVisitorPresence,
  type PresenceController,
} from './utils/i18n/locale/formats/collation/telemetry_store';

const FrameLayer = lazy(() => import('./assets/theme/tokens/surfaces/frame_layer'));
const GridCanvas = lazy(() => import('./assets/theme/tokens/surfaces/grid_canvas'));

const SPRING_NAV = { type: 'spring' as const, stiffness: 420, damping: 34 };
const VIEW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function App() {
  const [products, setProducts] = useState<ProductItem[]>(SEED_USFANS_CATALOG);
  const [isHydratingCatalog, setIsHydratingCatalog] = useState(true);

  const [activeView, setActiveView] = useState<WorkspaceViewId>('home');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [quickViewItem, setQuickViewItem] = useState<ProductItem | null>(null);
  const [qcVaultItem, setQcVaultItem] = useState<ProductItem | null>(null);
  const [frameLayerOpen, setFrameLayerOpen] = useState(false);
  const [gridCanvasOpen, setGridCanvasOpen] = useState(false);
  const [controlAuthToken, setControlAuthToken] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState('');

  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const sequenceCursorRef = useRef<SequenceCursor>({ count: 0, lastTimestamp: 0 });
  const presenceRef = useRef<PresenceController | null>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    let cancelled = false;
    const catalogUrl = `${import.meta.env.BASE_URL}usfans-catalog.json?v=verified-v27`;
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

  useEffect(() => {
    if (mobileSearchOpen) {
      const timer = window.setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    const controller = startVisitorPresence('home');
    presenceRef.current = controller;
    setCurrentSessionId(controller.sessionId);
    return () => {
      controller.stop();
      presenceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const section = globalSearchQuery.trim().length > 0 ? 'search' : activeView;
    presenceRef.current?.updateSection(section);
  }, [activeView, globalSearchQuery]);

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

  const newArrivalsCount = useMemo(() => selectNewArrivals(products).length, [products]);

  const navigateToView = (view: WorkspaceViewId) => {
    sequenceCursorRef.current = { count: 0, lastTimestamp: 0 };
    setFrameLayerOpen(false);
    setGlobalSearchQuery('');
    setActiveView(view);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleMonogramPress = () => {
    const next = advanceSequenceCursor(sequenceCursorRef.current, Date.now());
    sequenceCursorRef.current = { count: next.count, lastTimestamp: next.lastTimestamp };
    if (next.ready) {
      setGlobalSearchQuery('');
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
      setFrameLayerOpen(true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }

    if (frameLayerOpen || globalSearchQuery.trim().length > 0 || activeView !== 'home') {
      setFrameLayerOpen(false);
      setGlobalSearchQuery('');
      setActiveView('home');
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
    }
  };

  const handleQuickSearch = (query: string) => {
    setFrameLayerOpen(false);
    setGlobalSearchQuery(query);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const isCategoryView = CATEGORY_TABS.some((t) => t.id === activeView);
  const isSearchingGlobally = globalSearchQuery.trim().length > 0;
  const viewKey = isSearchingGlobally
    ? 'global-search'
    : frameLayerOpen
      ? 'frame-layer'
      : activeView;

  const navItems: Array<{
    id: WorkspaceViewId;
    label: string;
    count?: number;
  }> = [
    { id: 'home', label: 'Home' },
    { id: 'new-arrivals', label: 'New In', count: newArrivalsCount },
    ...CATEGORY_TABS.map((t) => ({
      id: t.id as WorkspaceViewId,
      label: t.label,
      count: tabCounts[t.id],
    })),
    { id: 'dictionary', label: 'A–Z Index' },
  ];

  if (gridCanvasOpen && controlAuthToken) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-white text-black font-[Arial,Helvetica,sans-serif] flex items-center justify-center text-sm">
            Carregant...
          </div>
        }
      >
        <GridCanvas
          authToken={controlAuthToken}
          currentSessionId={currentSessionId}
          onExit={() => {
            setControlAuthToken(null);
            setGridCanvasOpen(false);
            setFrameLayerOpen(false);
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
        />
      </Suspense>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF6F0] text-[#2C1E16] flex flex-col">
        {/* Refined Caramel-Brown Scroll Progress Bar */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#4E3629] via-[#B68B64] to-[#D6B089] origin-left z-50 pointer-events-none"
          aria-hidden="true"
        />

        {/* Sticky Cream-Ivory Glass Header */}
        <header className="sticky top-0 z-30 bg-[#FFFDF9]/90 backdrop-blur-xl border-b border-[#E8DEC9]/90">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
            {/* Mobile Compact Top Bar (56px, centered refined brown logo + 44px touch buttons) */}
            <div className="h-14 lg:hidden flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setMobileMenuOpen(true);
                }}
                aria-label="Open categories menu"
                className="w-11 h-11 flex items-center justify-center text-[#4E3629] hover:bg-[#F4EDE3] rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341]"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => navigateToView('home')}
                aria-label="USHop project — Home"
                className="group py-1 px-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] cursor-pointer"
              >
                <BrandLogo size="sm" onMonogramPress={handleMonogramPress} />
              </button>

              <button
                type="button"
                onClick={() => setMobileSearchOpen((open) => !open)}
                aria-label={mobileSearchOpen ? 'Close search' : 'Search catalog'}
                aria-expanded={mobileSearchOpen}
                className={`w-11 h-11 flex items-center justify-center rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] ${
                  mobileSearchOpen || isSearchingGlobally
                    ? 'bg-[#4E3629] text-[#FAF6F0]'
                    : 'text-[#4E3629] hover:bg-[#F4EDE3]'
                }`}
              >
                {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
              </button>
            </div>

            {/* Expandable Mobile Search Bar */}
            <AnimatePresence>
              {mobileSearchOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: VIEW_EASE }}
                  className="lg:hidden pb-3 pt-1"
                >
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-[#9C7350] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={mobileSearchInputRef}
                      type="search"
                      value={globalSearchQuery}
                      onChange={(e) => setGlobalSearchQuery(e.target.value)}
                      placeholder={`Search ${products.length.toLocaleString()} items, brands, or IDs...`}
                      aria-label="Search entire catalog"
                      className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-sm bg-[#FAF6F0] focus:bg-[#FFFDF9] border border-[#DFD1BC] focus:border-[#8F6341] focus:ring-2 focus:ring-[#B68B64]/20 rounded-2xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none"
                    />
                    {globalSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setGlobalSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B5344] hover:text-[#2C1E16] rounded-full cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Desktop Boutique Top Bar */}
            <div className="hidden lg:flex h-[72px] items-center justify-between gap-8">
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => navigateToView('home')}
                aria-label="USHop project — Home"
                className="group text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] cursor-pointer"
              >
                <BrandLogo size="md" onMonogramPress={handleMonogramPress} />
              </motion.button>

              {/* Warm Cream Global Search Input */}
              <div className="flex-1 max-w-xl relative">
                <Search
                  className="w-4 h-4 text-[#9C7350] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder={`Search ${products.length.toLocaleString()} items, brands, or IDs...`}
                  aria-label="Search entire catalog"
                  className="w-full pl-11 pr-10 py-2.5 text-sm bg-[#FAF6F0] hover:bg-[#F4EDE3] focus:bg-[#FFFDF9] border border-[#E6DAC7] focus:border-[#B68B64] focus:ring-2 focus:ring-[#B68B64]/20 rounded-2xl text-[#2C1E16] placeholder:text-[#A68E7A] focus:outline-none transition-all duration-200"
                />
                {globalSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => setGlobalSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B5344] hover:text-[#2C1E16] hover:bg-[#EAE0D2]/70 rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : isHydratingCatalog ? (
                  <Loader2
                    className="w-4 h-4 text-[#8F6341] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                ) : null}
              </div>

              {/* Primary Right Action */}
              <div className="flex items-center gap-2.5 shrink-0">
                <motion.a
                  href="https://www.usfans.com/register?ref=USHOP"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-shine inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-xl shadow-[0_6px_18px_rgba(78,54,41,0.2)] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#DFB990]" aria-hidden="true" />
                  <span>500€ Coupons</span>
                </motion.a>
              </div>
            </div>

            {/* Desktop Editorial Typography Category Rail (clean text + caramel underline, zero heavy pills) */}
            <nav
              aria-label="Catalog categories"
              className="hidden lg:flex items-center gap-6 border-t border-[#F1E8DC] overflow-x-auto"
            >
              {navItems.map((nav) => {
                const isActive = !isSearchingGlobally && !frameLayerOpen && activeView === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => navigateToView(nav.id)}
                    className={`relative py-3 text-[13px] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:text-[#8F6341] ${
                      isActive
                        ? 'text-[#2C1E16] font-semibold'
                        : 'text-[#6B5344] hover:text-[#2C1E16] font-medium'
                    }`}
                  >
                    <span>{nav.label}</span>
                    {typeof nav.count === 'number' && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isActive ? 'text-[#8F6341] font-semibold' : 'text-[#A68E7A]'
                        }`}
                      >
                        {nav.count.toLocaleString()}
                      </span>
                    )}
                    {isActive && (
                      <motion.span
                        layoutId="topNavActiveUnderline"
                        transition={SPRING_NAV}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#8F6341] rounded-full"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Mobile Ergonomic Slide-Up Category Sheet */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 lg:hidden flex items-end"
            >
              <div
                className="fixed inset-0 bg-[#2C1E16]/55 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                aria-label="Categories menu"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="relative z-10 w-full max-h-[85vh] bg-[#FFFDF9] rounded-t-[28px] border-t border-[#E6DAC7] shadow-2xl flex flex-col pb-safe"
              >
                <div className="pt-3 pb-1 flex justify-center">
                  <span className="w-10 h-1 rounded-full bg-[#D3C1AD]" aria-hidden="true" />
                </div>

                <div className="px-5 py-3 flex items-center justify-between border-b border-[#EFE6DA]">
                  <BrandLogo size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="w-11 h-11 flex items-center justify-center text-[#6B5344] hover:text-[#2C1E16] hover:bg-[#F4EDE3] rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                  <div className="space-y-1.5">
                    <p className="px-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#9C7350]">
                      Explore
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToView('home')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                        !isSearchingGlobally && activeView === 'home'
                          ? 'bg-[#4E3629] text-[#FAF6F0]'
                          : 'text-[#2C1E16] hover:bg-[#F4EDE3]'
                      }`}
                    >
                      <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Home</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToView('new-arrivals')}
                      className={`w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                        !isSearchingGlobally && activeView === 'new-arrivals'
                          ? 'bg-[#4E3629] text-[#FAF6F0]'
                          : 'text-[#2C1E16] hover:bg-[#F4EDE3]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Sparkles className="w-4 h-4 shrink-0 text-[#B68B64]" aria-hidden="true" />
                        <span>New Arrivals</span>
                      </span>
                      <span className="font-mono text-xs tabular-nums opacity-75">
                        {newArrivalsCount.toLocaleString()}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToView('dictionary')}
                      className={`w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                        !isSearchingGlobally && activeView === 'dictionary'
                          ? 'bg-[#4E3629] text-[#FAF6F0]'
                          : 'text-[#2C1E16] hover:bg-[#F4EDE3]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>A–Z Brand Index</span>
                      </span>
                      <span className="font-mono text-xs opacity-75">A–Z</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <p className="px-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#9C7350]">
                      Categories ({products.length.toLocaleString()} items)
                    </p>
                    {CATEGORY_TABS.map((tab) => {
                      const active = !isSearchingGlobally && activeView === tab.id;
                      const Icon = tab.id === 'furniture' ? Armchair : Shirt;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => navigateToView(tab.id)}
                          className={`w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#4E3629] text-[#FAF6F0]'
                              : 'text-[#2C1E16] hover:bg-[#F4EDE3]'
                          }`}
                        >
                          <span className="flex items-center gap-3 truncate">
                            <Icon className="w-4 h-4 shrink-0 text-[#B68B64]" aria-hidden="true" />
                            <span className="truncate">{tab.label}</span>
                          </span>
                          <span className="font-mono text-xs tabular-nums opacity-75">
                            {tabCounts[tab.id].toLocaleString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </nav>

                <div className="p-4 border-t border-[#EFE6DA] bg-[#FAF6F0]">
                  <a
                    href="https://www.usfans.com/register?ref=USHOP"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-shine w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#FAF6F0] bg-[#4E3629] hover:bg-[#8F6341] rounded-2xl"
                  >
                    <Gift className="w-4 h-4 text-[#DFB990]" aria-hidden="true" />
                    <span>Claim 500€ USFans Coupons</span>
                  </a>
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Storefront Viewport (extra bottom padding on mobile for thumb nav bar) */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 lg:pb-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: VIEW_EASE }}
            >
              {isSearchingGlobally ? (
                <GlobalSearchResultsView
                  query={globalSearchQuery.trim()}
                  products={products}
                  onClearSearch={() => setGlobalSearchQuery('')}
                  onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                  onQuickView={(item) => setQuickViewItem(item)}
                  onOpenQcVault={(item) => setQcVaultItem(item)}
                />
              ) : frameLayerOpen ? (
                <Suspense
                  fallback={
                    <div className="min-h-[60vh] flex items-center justify-center text-[#8F6341]">
                      <Loader2 className="w-6 h-6 animate-spin" aria-label="Loading" />
                    </div>
                  }
                >
                  <FrameLayer
                    onClose={() => setFrameLayerOpen(false)}
                    onAuthenticated={(token) => {
                      setControlAuthToken(token);
                      setFrameLayerOpen(false);
                      setGridCanvasOpen(true);
                      if (typeof window !== 'undefined') {
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }
                    }}
                  />
                </Suspense>
              ) : (
                <>
                  {activeView === 'home' && (
                    <HomeView
                      products={products}
                      onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                      onOpenNewArrivals={() => navigateToView('new-arrivals')}
                      onOpenDictionary={() => navigateToView('dictionary')}
                      onQuickSearch={handleQuickSearch}
                      onQuickView={(item) => setQuickViewItem(item)}
                      onOpenQcVault={(item) => setQcVaultItem(item)}
                    />
                  )}

                  {activeView === 'new-arrivals' && (
                    <NewArrivalsView
                      products={products}
                      onSelectCategory={(tabId) => navigateToView(tabId)}
                      onQuickView={(item) => setQuickViewItem(item)}
                      onOpenQcVault={(item) => setQcVaultItem(item)}
                    />
                  )}

                  {activeView === 'dictionary' && (
                    <DictionaryView
                      products={products}
                      onSelectCategoryTab={(tabId) => navigateToView(tabId)}
                      onQuickView={(item) => setQuickViewItem(item)}
                      onOpenQcVault={(item) => setQcVaultItem(item)}
                    />
                  )}

                  {isCategoryView && (
                    <SpreadsheetView
                      activeCategory={activeView as CategoryTabId}
                      products={products}
                      onSelectCategory={(tabId) => navigateToView(tabId)}
                      onQuickView={(item) => setQuickViewItem(item)}
                      onOpenQcVault={(item) => setQcVaultItem(item)}
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Refined Atelier Footer */}
        <footer className="hidden lg:block mt-8 border-t border-[#E8DEC9] bg-[#FFFDF9]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B5344]">
            <div className="flex items-center gap-4">
              <BrandLogo size="sm" />
              <span className="text-[#D6C5B3]" aria-hidden="true">
                |
              </span>
              <span className="font-mono tabular-nums text-[#8E7666]">
                {products.length.toLocaleString()} verified items
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => navigateToView('new-arrivals')}
                className="text-[#8F6341] hover:text-[#2C1E16] font-semibold transition-colors cursor-pointer"
              >
                New In
              </button>
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateToView(tab.id)}
                  className="hover:text-[#2C1E16] font-medium transition-colors cursor-pointer"
                >
                  {getCategoryMeta(tab.id).label}
                </button>
              ))}
            </div>
          </div>
        </footer>

        {/* Mobile Fixed Bottom Thumb-Zone Navigation Bar (60px — total sticky chrome <= 14%) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/94 backdrop-blur-xl border-t border-[#E8DEC9] pb-safe shadow-[0_-6px_24px_rgba(44,30,22,0.06)]"
        >
          <div className="grid grid-cols-5 h-[60px] max-w-md mx-auto px-1">
            <button
              type="button"
              onClick={() => navigateToView('home')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'home'
                  ? 'text-[#4E3629]'
                  : 'text-[#8E7666]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'home' && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#B68B64]" aria-hidden="true" />
              )}
              <Home className="w-[19px] h-[19px]" aria-hidden="true" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToView('new-arrivals')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'new-arrivals'
                  ? 'text-[#4E3629]'
                  : 'text-[#8E7666]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'new-arrivals' && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#B68B64]" aria-hidden="true" />
              )}
              <Sparkles className="w-[19px] h-[19px]" aria-hidden="true" />
              <span>New In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setMobileMenuOpen(true);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && isCategoryView ? 'text-[#4E3629]' : 'text-[#8E7666]'
              }`}
            >
              {!isSearchingGlobally && isCategoryView && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#B68B64]" aria-hidden="true" />
              )}
              <LayoutGrid className="w-[19px] h-[19px]" aria-hidden="true" />
              <span>Categories</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setMobileSearchOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                mobileSearchOpen || isSearchingGlobally ? 'text-[#4E3629]' : 'text-[#8E7666]'
              }`}
            >
              {(mobileSearchOpen || isSearchingGlobally) && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#B68B64]" aria-hidden="true" />
              )}
              <Search className="w-[19px] h-[19px]" aria-hidden="true" />
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToView('dictionary')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'dictionary'
                  ? 'text-[#4E3629]'
                  : 'text-[#8E7666]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'dictionary' && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#B68B64]" aria-hidden="true" />
              )}
              <BookOpen className="w-[19px] h-[19px]" aria-hidden="true" />
              <span>A–Z</span>
            </button>
          </div>
        </nav>

        {/* Interactive Product Quick View Modal */}
        <ProductQuickViewModal
          item={quickViewItem}
          onClose={() => setQuickViewItem(null)}
          onOpenQcVault={(item) => setQcVaultItem(item)}
          onSelectCategory={(tabId) => navigateToView(tabId)}
        />

        {/* Authentic Per-Product QC Vault Modal */}
        <QcVaultModal item={qcVaultItem} onClose={() => setQcVaultItem(null)} />
      </div>
    </MotionConfig>
  );
}
