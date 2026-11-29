import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, WifiOff, X} from 'lucide-react';
import {AlertsDrawer} from './components/AlertsDrawer';
import {ArticleDrawer} from './components/ArticleDrawer';
import {BreakingTicker} from './components/BreakingTicker';
import {BriefingsView} from './components/BriefingsView';
import {FleetView} from './components/FleetView';
import {IncidentsView} from './components/IncidentsView';
import {MoodleEmbedView} from './components/MoodleEmbedView';
import {MoodlePanel} from './components/MoodlePanel';
import {OfflineDrawer} from './components/OfflineDrawer';
import {TopBar} from './components/TopBar';
import {WorkspaceToolbar} from './components/WorkspaceToolbar';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {formatUtcTime} from './lib/formatters';
import {
  getBrowserNotificationPermission,
  loadAlertPreferences,
  matchesAlertPreferences,
  requestBrowserNotificationPermission,
  saveAlertPreferences,
  showAviationPushNotification,
} from './lib/notifications';
import {
  clearOfflineCache,
  getOfflineCacheStats,
  loadArticlesFromOfflineCache,
  loadBookmarks,
  precacheFlightPackAssets,
  saveArticlesToOfflineCache,
  toggleBookmarkOffline,
  type OfflineCacheStats,
} from './lib/offlineCache';
import {
  SEVERITY_META,
  type ActiveTab,
  type AlertPreferences,
  type AviationArticle,
  type FeedResponse,
  type LiveAlertEvent,
  type NewsCategory,
} from './types/aviation';

declare global {
  interface Window {
    __FLIGHTWIRE_DATA__?: FeedResponse;
  }
}

function getPreloadedFallbackFeed(): FeedResponse | null {
  if (typeof window === 'undefined') return null;
  const preloaded = window.__FLIGHTWIRE_DATA__;
  if (preloaded && Array.isArray(preloaded.articles) && preloaded.articles.length > 0) {
    return preloaded;
  }
  return null;
}

const THEME_STORAGE_KEY = 'flightwire_theme_v1';

function getInitialUrlConfig() {
  if (typeof window === 'undefined') {
    return {
      isMoodleEmbed: false,
      aircraft: 'All',
      category: 'all' as NewsCategory,
      ticker: true,
      limit: 10,
      forcedTheme: null as 'dark' | 'light' | null,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const forcedTheme: 'dark' | 'light' | null =
    params.get('theme') === 'light'
      ? 'light'
      : params.get('theme') === 'dark'
      ? 'dark'
      : null;

  return {
    isMoodleEmbed: params.get('embed') === 'moodle',
    aircraft: params.get('aircraft') || 'All',
    category: (params.get('category') as NewsCategory) || 'all',
    ticker: params.get('ticker') !== '0',
    limit: Math.min(Math.max(Number(params.get('limit')) || 8, 1), 30),
    forcedTheme,
  };
}

export default function App() {
  const urlConfig = useMemo(() => getInitialUrlConfig(), []);
  const isBrowserOnline = useOnlineStatus();

  const [theme, setTheme] = useState<'dark' | 'light'>((): 'dark' | 'light' => {
    if (urlConfig.forcedTheme) return urlConfig.forcedTheme;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('briefings');
  const [articles, setArticles] = useState<AviationArticle[]>([]);
  const [bookmarks, setBookmarks] = useState<AviationArticle[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [liveSourceCount, setLiveSourceCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAircraft, setSelectedAircraft] = useState<string>(urlConfig.aircraft);
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | 'saved'>(
    urlConfig.category
  );

  // Drawers & Modals
  const [selectedArticle, setSelectedArticle] = useState<AviationArticle | null>(null);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState<boolean>(false);
  const [offlineDrawerOpen, setOfflineDrawerOpen] = useState<boolean>(false);

  // Offline Flight Pack
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);
  const [isSyncingPack, setIsSyncingPack] = useState<boolean>(false);
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats>({
    cachedArticleCount: 0,
    bookmarkedCount: 0,
    lastSyncAt: null,
    estimatedKb: 0,
    imagesCached: false,
  });

  // Real-time Alerts & Push Notifications
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() => loadAlertPreferences());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [alertLog, setAlertLog] = useState<LiveAlertEvent[]>([]);
  const [activeToastAlert, setActiveToastAlert] = useState<LiveAlertEvent | null>(null);

  const alertPrefsRef = useRef(alertPrefs);
  alertPrefsRef.current = alertPrefs;

  const isOfflineEffective = !isBrowserOnline || simulateOffline;

  // Apply dark/light class to <html> and sync browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F14' : '#F8FAFC');
    }
    if (!urlConfig.forcedTheme) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // ignore
      }
    }
  }, [theme, urlConfig.forcedTheme]);

  // Load live feed with seamless IndexedDB and preloaded offline bundle fallback
  const fetchLiveFeed = useCallback(
    async (forceRefresh = false) => {
      const fallbackFeed = getPreloadedFallbackFeed();

      if (typeof window !== 'undefined' && window.location.protocol === 'file:' && fallbackFeed) {
        setArticles(fallbackFeed.articles);
        setLastUpdated(fallbackFeed.lastUpdated);
        setLiveSourceCount(fallbackFeed.liveSourceCount);
        setFetchError(null);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (isOfflineEffective) {
        const cached = await loadArticlesFromOfflineCache();
        if (cached.articles.length > 0) {
          setArticles(cached.articles);
          setLastUpdated(cached.lastSyncAt);
        } else if (fallbackFeed) {
          setArticles(fallbackFeed.articles);
          setLastUpdated(fallbackFeed.lastUpdated);
          setLiveSourceCount(fallbackFeed.liveSourceCount);
        }
        setIsLoading(false);
        return;
      }

      if (forceRefresh) setIsRefreshing(true);
      setFetchError(null);

      try {
        const url = forceRefresh ? `./data/news.json?t=${Date.now()}` : './data/news.json';
        const res = await fetch(url, {headers: {Accept: 'application/json'}});
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as FeedResponse;

        setArticles(data.articles);
        setLastUpdated(data.lastUpdated);
        setLiveSourceCount(data.liveSourceCount);

        const nextStats = await saveArticlesToOfflineCache(data.articles, data.lastUpdated);
        setCacheStats(nextStats);
      } catch {
        const cached = await loadArticlesFromOfflineCache();
        if (cached.articles.length > 0) {
          setArticles(cached.articles);
          setLastUpdated(cached.lastSyncAt);
          setFetchError('Live wire temporarily unavailable. Showing cached in-flight briefings.');
        } else if (fallbackFeed) {
          setArticles(fallbackFeed.articles);
          setLastUpdated(fallbackFeed.lastUpdated);
          setLiveSourceCount(fallbackFeed.liveSourceCount);
          setFetchError(null);
        } else {
          setFetchError('Unable to reach aviation feeds. Check your connection and retry.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isOfflineEffective]
  );

  // Instant boot hydration from IndexedDB followed by network refresh
  useEffect(() => {
    let active = true;
    (async () => {
      const [cached, savedBookmarks, stats] = await Promise.all([
        loadArticlesFromOfflineCache(),
        loadBookmarks(),
        getOfflineCacheStats(),
      ]);
      if (!active) return;

      setBookmarks(savedBookmarks);
      setCacheStats(stats);

      if (cached.articles.length > 0) {
        setArticles(cached.articles);
        setLastUpdated(cached.lastSyncAt);
        setIsLoading(false);
      }

      await fetchLiveFeed(false);
    })();

    return () => {
      active = false;
    };
  }, [fetchLiveFeed]);

  // Static snapshot mode (GitHub Pages): breaking alerts are evaluated client-side on feed load
  useEffect(() => {
    setSseConnected(false);
  }, [isOfflineEffective]);

  // Handlers
  const handleToggleBookmark = async (article: AviationArticle) => {
    const updated = await toggleBookmarkOffline(article);
    setBookmarks(updated);
    const stats = await getOfflineCacheStats();
    setCacheStats(stats);
  };

  const handleSyncFlightPack = async () => {
    setIsSyncingPack(true);
    try {
      await fetchLiveFeed(true);
      const latestCached = await loadArticlesFromOfflineCache();
      const packArticles = latestCached.articles.length > 0 ? latestCached.articles : articles;
      const stats = await precacheFlightPackAssets(packArticles);
      setCacheStats(stats);
    } finally {
      setIsSyncingPack(false);
    }
  };

  const handleClearCache = async () => {
    const stats = await clearOfflineCache();
    setCacheStats(stats);
  };

  const handleUpdateAlertPrefs = (next: AlertPreferences) => {
    setAlertPrefs(next);
    saveAlertPreferences(next);
  };

  const handleRequestPushPermission = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotificationPermission(perm);
  };

  const handleSendTestAlert = async () => {
    const sample =
      articles.find((a) => matchesAlertPreferences(a, alertPrefsRef.current, false)) || articles[0];
    if (!sample) return;
    const entry: LiveAlertEvent = {
      id: `local-test-${Date.now()}`,
      article: sample,
      receivedAt: new Date().toISOString(),
      isTest: true,
      read: false,
    };
    setAlertLog((prev) => [entry, ...prev].slice(0, 25));
    setActiveToastAlert(entry);
    await showAviationPushNotification(sample);
  };

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const aircraftCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const art of articles) {
      for (const m of art.aircraftModels) {
        counts[m] = (counts[m] || 0) + 1;
      }
    }
    return counts;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const base = selectedCategory === 'saved' ? bookmarks : articles;
    return base.filter((art) => {
      if (selectedAircraft !== 'All' && !art.aircraftModels.includes(selectedAircraft)) {
        return false;
      }
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'saved' &&
        art.category !== selectedCategory
      ) {
        return false;
      }
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.trim().toLowerCase();
        const hit =
          art.title.toLowerCase().includes(q) ||
          art.summary.toLowerCase().includes(q) ||
          art.source.toLowerCase().includes(q) ||
          (art.airline && art.airline.toLowerCase().includes(q)) ||
          (art.icaoCode && art.icaoCode.toLowerCase().includes(q)) ||
          art.aircraftModels.some((m) => m.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [articles, bookmarks, selectedAircraft, selectedCategory, searchQuery]);

  const unreadAlertCount = useMemo(
    () => alertLog.filter((a) => !a.read).length,
    [alertLog]
  );

  // Compact Moodle Embed Mode (?embed=moodle)
  if (urlConfig.isMoodleEmbed) {
    return (
      <>
        <MoodleEmbedView
          articles={articles}
          aircraft={urlConfig.aircraft}
          category={urlConfig.category}
          showTicker={urlConfig.ticker}
          limit={urlConfig.limit}
          onSelectArticle={setSelectedArticle}
        />
        <ArticleDrawer
          article={selectedArticle}
          isBookmarked={selectedArticle ? bookmarkedIds.has(selectedArticle.id) : false}
          onToggleBookmark={handleToggleBookmark}
          onClose={() => setSelectedArticle(null)}
        />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAlerts={() => {
          setAlertsDrawerOpen(true);
          setAlertLog((prev) => prev.map((e) => ({...e, read: true})));
        }}
        unreadAlertCount={unreadAlertCount}
      />

      <BreakingTicker articles={articles} onSelectArticle={setSelectedArticle} />

      {(activeTab === 'briefings' || activeTab === 'incidents' || activeTab === 'fleet') && (
        <WorkspaceToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedAircraft={selectedAircraft}
          onSelectAircraft={(model) => {
            setSelectedAircraft(model);
            if (activeTab === 'fleet' && model !== 'All') {
              setActiveTab('briefings');
            }
          }}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          savedCount={bookmarks.length}
          cachedCount={cacheStats.cachedArticleCount}
          isOfflineEffective={isOfflineEffective}
          isRefreshing={isRefreshing}
          onRefresh={() => void fetchLiveFeed(true)}
          onOpenOfflinePack={() => setOfflineDrawerOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          aircraftCounts={aircraftCounts}
          showCategoryFilter={activeTab === 'briefings'}
        />
      )}

      {/* Non-intrusive fetch warning if offline fallback kicked in */}
      {fetchError && !isOfflineEffective && (
        <div className="border-b border-amber-500/30 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 sm:px-2 lg:px-4">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => void fetchLiveFeed(true)}
              className="font-semibold underline whitespace-nowrap"
            >
              Retry Sync
            </button>
          </div>
        </div>
      )}

      {/* Real-time Breaking Aviation Alert Toast */}
      {activeToastAlert && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-40 w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-[#141B25]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs">
                <AlertTriangle
                  className={`h-3.5 w-3.5 shrink-0 ${
                    SEVERITY_META[activeToastAlert.article.severity].textClass
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`font-semibold ${
                    SEVERITY_META[activeToastAlert.article.severity].textClass
                  }`}
                >
                  Breaking {SEVERITY_META[activeToastAlert.article.severity].label}
                </span>
                <span className="font-mono text-slate-400">
                  {formatUtcTime(activeToastAlert.receivedAt)}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold leading-snug text-slate-950 dark:text-white">
                {activeToastAlert.article.title}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArticle(activeToastAlert.article);
                    setActiveToastAlert(null);
                  }}
                  className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                >
                  Open Briefing
                </button>
                <button
                  type="button"
                  onClick={() => setActiveToastAlert(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveToastAlert(null)}
              aria-label="Dismiss breaking alert"
              className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'briefings' && (
          <BriefingsView
            articles={filteredArticles}
            allArticles={articles}
            isLoading={isLoading}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onSelectArticle={setSelectedArticle}
            onResetFilters={() => {
              setSearchQuery('');
              setSelectedAircraft('All');
              setSelectedCategory('all');
            }}
            onJumpToIncidents={() => setActiveTab('incidents')}
            onJumpToMoodle={() => setActiveTab('moodle')}
          />
        )}

        {activeTab === 'incidents' && (
          <IncidentsView articles={filteredArticles} onSelectArticle={setSelectedArticle} />
        )}

        {activeTab === 'fleet' && (
          <FleetView
            articles={articles}
            onSelectAircraftAndBrowse={(model) => {
              setSelectedAircraft(model);
              setSelectedCategory('all');
              setActiveTab('briefings');
            }}
            onSelectArticle={setSelectedArticle}
          />
        )}

        {activeTab === 'moodle' && (
          <MoodlePanel articles={articles} onSelectArticle={setSelectedArticle} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0D121A]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-200">
              GSEAFLIGHTWire
            </span>
            <span aria-hidden="true">·</span>
            <span>LH / LAN Phil PARRIS C215</span>
            <span aria-hidden="true">·</span>
            <span>
              {lastUpdated
                ? `Updated ${formatUtcTime(lastUpdated)}`
                : 'Awaiting initial wire sync'}
            </span>
            {liveSourceCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{liveSourceCount} live aviation wires active</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="./data/feed.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Moodle RSS Feed
            </a>
            <a
              href="./data/news.json"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              JSON Feed
            </a>
            <button
              type="button"
              onClick={() => setOfflineDrawerOpen(true)}
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Offline Flight Pack
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('moodle')}
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Moodle Embed Guide
            </button>
            <a
              href="https://github.com/powerforcemotiondrive-pixel/GSEA_flightwire"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              GitHub Repository
            </a>
          </div>
        </div>
      </footer>

      {/* Non-intrusive Offline Connectivity Indicator (real network / Airplane Mode state) */}
      {isOfflineEffective && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-lg border border-amber-500/40 bg-amber-950/95 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            Offline Mode — Reading {cacheStats.cachedArticleCount} cached in-flight briefings
          </span>
          {simulateOffline && (
            <button
              type="button"
              onClick={() => setSimulateOffline(false)}
              className="ml-1 underline hover:text-white"
            >
              Exit Preview
            </button>
          )}
        </div>
      )}

      {/* Interactive Drawers */}
      <ArticleDrawer
        article={selectedArticle}
        isBookmarked={selectedArticle ? bookmarkedIds.has(selectedArticle.id) : false}
        onToggleBookmark={handleToggleBookmark}
        onClose={() => setSelectedArticle(null)}
      />

      <AlertsDrawer
        isOpen={alertsDrawerOpen}
        onClose={() => setAlertsDrawerOpen(false)}
        preferences={alertPrefs}
        onUpdatePreferences={handleUpdateAlertPrefs}
        permission={notificationPermission}
        onRequestPermission={handleRequestPushPermission}
        sseConnected={sseConnected}
        alertLog={alertLog}
        onSendTestAlert={handleSendTestAlert}
        onSelectArticle={setSelectedArticle}
        onClearAlerts={() => setAlertLog([])}
      />

      <OfflineDrawer
        isOpen={offlineDrawerOpen}
        onClose={() => setOfflineDrawerOpen(false)}
        isBrowserOnline={isBrowserOnline}
        simulateOffline={simulateOffline}
        onToggleSimulateOffline={setSimulateOffline}
        cacheStats={cacheStats}
        bookmarks={bookmarks}
        isSyncingPack={isSyncingPack}
        onSyncFlightPack={handleSyncFlightPack}
        onClearCache={handleClearCache}
        onSelectArticle={setSelectedArticle}
        onRemoveBookmark={handleToggleBookmark}
      />
    </div>
  );
}
