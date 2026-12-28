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
  ArrowUpRight,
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

const USFANS_COUPON_URL = 'https://www.usfans.com/register?ref=USHOP';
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
    stiffness: 240,
    damping: 32,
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

  const sidebarItems: Array<{
    id: WorkspaceViewId;
    index: string;
    label: string;
    count?: number;
    highlight?: boolean;
  }> = [
    { id: 'home', index: '00', label: 'Overview' },
    { id: 'new-arrivals', index: '01', label: 'New Drops', count: newArrivalsCount, highlight: true },
    ...CATEGORY_TABS.map((t, i) => ({
      id: t.id as WorkspaceViewId,
      index: `0${i + 2}`,
      label: t.label,
      count: tabCounts[t.id],
    })),
    { id: 'dictionary', index: '08', label: 'A–Z Index' },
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
      <div className="min-h-screen bg-black text-[#F5F5F2] flex flex-col lg:flex-row">
        {/* Razor-Thin Pure White Scroll Indicator */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-white origin-left z-50 pointer-events-none"
          aria-hidden="true"
        />

        {/* DESKTOP PERSISTENT LEFT ARCHITECTURAL INDEX SIDEBAR (Pure Black) */}
        <aside
          aria-label="Primary catalog sidebar"
          className="hidden lg:flex lg:flex-col lg:w-[252px] xl:w-[268px] shrink-0 bg-black border-r border-[#1F1F24] sticky top-0 h-screen overflow-y-auto justify-between z-30"
        >
          <div>
            {/* Brand Lockup Cell */}
            <div className="h-16 px-5 border-b border-[#1F1F24] flex items-center">
              <button
                type="button"
                onClick={() => navigateToView('home')}
                aria-label="USHop project — Home"
                className="group text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                <BrandLogo size="md" onMonogramPress={handleMonogramPress} />
              </button>
            </div>

            {/* Numbered Editorial Navigation Index */}
            <nav aria-label="Catalog categories" className="py-4 px-3 space-y-1">
              <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#71717A]">
                Archive Index
              </p>
              {sidebarItems.map((nav) => {
                const isActive = !isSearchingGlobally && !frameLayerOpen && activeView === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => navigateToView(nav.id)}
                    className={`w-full min-h-[38px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white ${
                      isActive
                        ? 'bg-white text-black font-semibold'
                        : 'bg-transparent text-[#D4D4D8] hover:bg-[#121216] hover:text-white font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-[10px] tabular-nums shrink-0 ${
                          isActive ? 'text-black/70 font-bold' : 'text-[#52525B]'
                        }`}
                      >
                        {nav.index}.
                      </span>
                      <span className="text-[13px] truncate">{nav.label}</span>
                    </span>

                    {typeof nav.count === 'number' && (
                      <span
                        className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                          isActive
                            ? 'text-black font-bold'
                            : nav.highlight
                              ? 'text-white font-bold'
                              : 'text-[#71717A]'
                        }`}
                      >
                        {nav.count.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Rounded Monochrome USFans Offer Card */}
          <div className="p-3.5 border-t border-[#1F1F24]">
            <div className="p-4 rounded-2xl bg-[#0B0B0F] border border-[#1E1E24] space-y-3">
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white font-bold">
                  USFans Offer
                </p>
                <p className="font-display text-xl font-semibold text-white tracking-tight leading-tight">
                  500€ Shipping Coupons
                </p>
                <p className="text-[11.5px] text-[#A1A1AA] leading-snug">
                  {products.length.toLocaleString()} verified items with direct USFans links.
                </p>
              </div>
              <a
                href={USFANS_COUPON_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] rounded-xl inline-flex items-center justify-between px-3.5 py-2 bg-white hover:bg-[#E4E4E7] text-black text-xs font-bold uppercase tracking-[0.06em] transition-colors"
              >
                <span>Claim 500€</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </aside>

        {/* RIGHT FLUID WORKSPACE (Pure Black) */}
        <div className="flex-1 min-w-0 flex flex-col bg-black">
          {/* STICKY TOP BAR — Mobile (52px) & Desktop Command Bar (64px) */}
          <header className="sticky top-0 z-30 bg-black border-b border-[#1F1F24]">
            {/* Mobile Compact Top Bar (52px) */}
            <div className="h-[52px] lg:hidden px-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setMobileMenuOpen(true);
                }}
                aria-label="Open categories menu"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#F5F5F5] hover:bg-[#141418] border border-transparent hover:border-[#27272A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => navigateToView('home')}
                aria-label="USHop project — Home"
                className="group py-1 px-2 rounded-xl focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white cursor-pointer"
              >
                <BrandLogo size="sm" onMonogramPress={handleMonogramPress} />
              </button>

              <button
                type="button"
                onClick={() => setMobileSearchOpen((open) => !open)}
                aria-label={mobileSearchOpen ? 'Close search' : 'Search catalog'}
                aria-expanded={mobileSearchOpen}
                className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white ${
                  mobileSearchOpen || isSearchingGlobally
                    ? 'bg-white text-black border-white'
                    : 'bg-[#0A0A0D] text-[#F5F5F5] border-[#222228] hover:border-white/50'
                }`}
              >
                {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </button>
            </div>

            {/* Mobile Expandable Flat Search Drawer */}
            <AnimatePresence>
              {mobileSearchOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: VIEW_EASE }}
                  className="lg:hidden px-3 pb-3 pt-1.5 bg-black border-t border-[#18181B]"
                >
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={mobileSearchInputRef}
                      type="search"
                      value={globalSearchQuery}
                      onChange={(e) => setGlobalSearchQuery(e.target.value)}
                      placeholder={`Search ${products.length.toLocaleString()} items, brands, or IDs...`}
                      aria-label="Search entire catalog"
                      className="w-full min-h-[42px] pl-10 pr-10 py-2 rounded-xl text-sm bg-[#0D0D11] focus:bg-[#141418] border border-[#27272A] focus:border-white text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none"
                    />
                    {globalSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setGlobalSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Desktop Command Header (64px) — 3 Clean Zones */}
            <div className="hidden lg:flex h-16 px-6 xl:px-8 items-center justify-between gap-8">
              {/* Zone 1: Instant Catalog Search */}
              <div className="flex-1 max-w-xl relative">
                <Search
                  className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder={`Search ${products.length.toLocaleString()} pieces, brands, sellers, or IDs...`}
                  aria-label="Search entire catalog"
                  className="w-full h-10 pl-10 pr-10 rounded-xl text-sm bg-[#0A0A0D] hover:bg-[#111115] focus:bg-[#111115] border border-[#222228] focus:border-white text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none transition-colors"
                />
                {globalSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => setGlobalSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : isHydratingCatalog ? (
                  <Loader2
                    className="w-4 h-4 text-[#71717A] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                ) : null}
              </div>

              {/* Zone 2: Unboxed Archive Summary */}
              <div className="hidden xl:flex items-center gap-3 font-mono text-[11px] text-[#71717A] whitespace-nowrap shrink-0">
                <span className="text-white font-semibold tabular-nums">
                  {products.length.toLocaleString()}
                </span>
                <span>Verified Pieces</span>
                <span className="text-[#27272A]" aria-hidden="true">
                  /
                </span>
                <span className="text-white font-semibold tabular-nums">
                  {newArrivalsCount.toLocaleString()}
                </span>
                <span>New Drops</span>
              </div>

              {/* Zone 3: Single Primary Action */}
              <div className="flex items-center shrink-0">
                <a
                  href={USFANS_COUPON_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] rounded-xl inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black bg-white hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>500€ Coupons</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </header>

          {/* Mobile Slide-Up Dark Category Sheet */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="fixed inset-0 z-50 lg:hidden flex items-end"
              >
                <div
                  className="fixed inset-0 bg-black/80"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <motion.aside
                  aria-label="Categories menu"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  className="relative z-10 w-full max-h-[85vh] rounded-t-3xl bg-[#0A0A0D] border-t border-[#27272A] flex flex-col pb-safe overflow-hidden"
                >
                  <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#222228]">
                    <BrandLogo size="sm" />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close menu"
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white border border-[#222228] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                    <div className="space-y-1">
                      <p className="px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#71717A]">
                        Navigate
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateToView('home')}
                        className={`w-full min-h-[44px] rounded-xl flex items-center gap-3 px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                          !isSearchingGlobally && activeView === 'home'
                            ? 'bg-white text-black'
                            : 'text-[#F5F5F5] hover:bg-[#141418]'
                        }`}
                      >
                        <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Overview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToView('new-arrivals')}
                        className={`w-full min-h-[44px] rounded-xl flex items-center justify-between px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                          !isSearchingGlobally && activeView === 'new-arrivals'
                            ? 'bg-white text-black'
                            : 'text-[#F5F5F5] hover:bg-[#141418]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Sparkles
                            className={`w-4 h-4 shrink-0 ${
                              !isSearchingGlobally && activeView === 'new-arrivals'
                                ? 'text-black'
                                : 'text-white'
                            }`}
                            aria-hidden="true"
                          />
                          <span>New Drops</span>
                        </span>
                        <span className="font-mono text-xs tabular-nums">
                          {newArrivalsCount.toLocaleString()}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToView('dictionary')}
                        className={`w-full min-h-[44px] rounded-xl flex items-center justify-between px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                          !isSearchingGlobally && activeView === 'dictionary'
                            ? 'bg-white text-black'
                            : 'text-[#F5F5F5] hover:bg-[#141418]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>A–Z Brand Index</span>
                        </span>
                        <span className="font-mono text-xs">A–Z</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <p className="px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#71717A]">
                        Departments ({products.length.toLocaleString()})
                      </p>
                      {CATEGORY_TABS.map((tab, idx) => {
                        const active = !isSearchingGlobally && activeView === tab.id;
                        const Icon = tab.id === 'furniture' ? Armchair : Shirt;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => navigateToView(tab.id)}
                            className={`w-full min-h-[44px] rounded-xl flex items-center justify-between px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-white text-black'
                                : 'text-[#F5F5F5] hover:bg-[#141418]'
                            }`}
                          >
                            <span className="flex items-center gap-3 truncate">
                              <span
                                className={`font-mono text-[10px] ${
                                  active ? 'text-black/60' : 'text-[#71717A]'
                                }`}
                              >
                                0{idx + 1}.
                              </span>
                              <Icon className="w-4 h-4 shrink-0 opacity-75" aria-hidden="true" />
                              <span className="truncate">{tab.label}</span>
                            </span>
                            <span className="font-mono text-xs tabular-nums opacity-80">
                              {tabCounts[tab.id].toLocaleString()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </nav>

                  <div className="p-4 border-t border-[#222228] bg-black">
                    <a
                      href={USFANS_COUPON_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[46px] rounded-xl inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-black bg-white hover:bg-[#E4E4E7]"
                    >
                      <Gift className="w-4 h-4" aria-hidden="true" />
                      <span>Claim 500€ USFans Coupons</span>
                    </a>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Pitch-Black Editorial Content Area */}
          <main className="flex-1 w-full px-3.5 sm:px-6 xl:px-8 py-5 sm:py-8 pb-20 lg:pb-12">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: VIEW_EASE }}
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
                      <div className="min-h-[60vh] flex items-center justify-center text-white">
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

          {/* Flat Pitch-Black Minimal Footer */}
          <footer className="hidden lg:block border-t border-[#1F1F24] bg-black">
            <div className="px-6 xl:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#71717A]">
              <div className="flex items-center gap-4">
                <span className="font-display text-sm font-semibold tracking-[-0.01em] text-white">
                  UShop project
                </span>
                <span className="text-[#27272A]" aria-hidden="true">
                  /
                </span>
                <span className="font-mono tabular-nums">
                  {products.length.toLocaleString()} verified pieces
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => navigateToView('new-arrivals')}
                  className="text-white hover:text-[#D4D4D8] font-semibold transition-colors cursor-pointer"
                >
                  New Drops
                </button>
                {CATEGORY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => navigateToView(tab.id)}
                    className="hover:text-white font-medium transition-colors cursor-pointer"
                  >
                    {getCategoryMeta(tab.id).label}
                  </button>
                ))}
              </div>
            </div>
          </footer>
        </div>

        {/* Mobile Fixed Bottom Nav (54px — 4 Clean Tabs, Zero Cart/Haul) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-black border-t border-[#1F1F24] pb-safe"
        >
          <div className="grid grid-cols-4 h-[54px] max-w-md mx-auto">
            <button
              type="button"
              onClick={() => navigateToView('home')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'home'
                  ? 'text-white'
                  : 'text-[#71717A]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'home' && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-white" aria-hidden="true" />
              )}
              <Home className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToView('new-arrivals')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'new-arrivals'
                  ? 'text-white'
                  : 'text-[#71717A]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'new-arrivals' && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-white" aria-hidden="true" />
              )}
              <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>New Drops</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setMobileMenuOpen(true);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && isCategoryView ? 'text-white' : 'text-[#71717A]'
              }`}
            >
              {!isSearchingGlobally && isCategoryView && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-white" aria-hidden="true" />
              )}
              <LayoutGrid className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToView('dictionary')}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold transition-colors cursor-pointer ${
                !isSearchingGlobally && activeView === 'dictionary'
                  ? 'text-white'
                  : 'text-[#71717A]'
              }`}
            >
              {!isSearchingGlobally && activeView === 'dictionary' && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-white" aria-hidden="true" />
              )}
              <BookOpen className="w-[18px] h-[18px]" aria-hidden="true" />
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
