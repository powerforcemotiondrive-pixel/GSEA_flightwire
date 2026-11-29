import React from 'react';
import {DownloadCloud, Plane, Trash2, Wifi, WifiOff, X} from 'lucide-react';
import {formatUtcDateTime} from '../lib/formatters';
import type {OfflineCacheStats} from '../lib/offlineCache';
import type {AviationArticle} from '../types/aviation';

interface OfflineDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isBrowserOnline: boolean;
  simulateOffline: boolean;
  onToggleSimulateOffline: (next: boolean) => void;
  cacheStats: OfflineCacheStats;
  bookmarks: AviationArticle[];
  isSyncingPack: boolean;
  onSyncFlightPack: () => Promise<void>;
  onClearCache: () => Promise<void>;
  onSelectArticle: (article: AviationArticle) => void;
  onRemoveBookmark: (article: AviationArticle) => void;
}

export const OfflineDrawer: React.FC<OfflineDrawerProps> = ({
  isOpen,
  onClose,
  isBrowserOnline,
  simulateOffline,
  onToggleSimulateOffline,
  cacheStats,
  bookmarks,
  isSyncingPack,
  onSyncFlightPack,
  onClearCache,
  onSelectArticle,
  onRemoveBookmark,
}) => {
  if (!isOpen) return null;

  const effectivelyOffline = !isBrowserOnline || simulateOffline;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0E141C]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="offline-drawer-title"
              className="font-display text-lg font-semibold text-slate-950 dark:text-white"
            >
              In-Flight Offline Cache
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              IndexedDB + Service Worker storage for zero-connectivity cabin reading
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offline flight cache drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Connectivity & Storage Summary */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#141B25]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
                {effectivelyOffline ? (
                  <>
                    <WifiOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <span>Offline Mode Active</span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Online — Ready to Sync</span>
                  </>
                )}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {cacheStats.estimatedKb} KB stored
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-200 pt-4 text-xs dark:border-slate-700/80">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Cached Wire</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-950 dark:text-white">
                  {cacheStats.cachedArticleCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Saved Pack</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-950 dark:text-white">
                  {cacheStats.bookmarkedCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Media Assets</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-950 dark:text-white">
                  {cacheStats.imagesCached ? 'Cached' : 'On Demand'}
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Last Flight Pack sync:{' '}
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {cacheStats.lastSyncAt ? formatUtcDateTime(cacheStats.lastSyncAt) : 'Not synced yet'}
              </span>
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void onSyncFlightPack()}
                disabled={isSyncingPack || effectivelyOffline}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <DownloadCloud className="h-4 w-4" aria-hidden="true" />
                <span>{isSyncingPack ? 'Caching Briefings...' : 'Sync Flight Pack Now'}</span>
              </button>

              <button
                type="button"
                onClick={() => void onClearCache()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111720] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </section>

          {/* Airplane Mode Test Toggle */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111720]">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-950 dark:text-white">
                  <Plane className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <span>Airplane Mode Preview</span>
                </span>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Simulate mid-flight disconnection to verify that briefings, filters, and saved
                  articles load strictly from local IndexedDB storage.
                </p>
              </div>
              <input
                type="checkbox"
                checked={simulateOffline}
                onChange={(e) => onToggleSimulateOffline(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
            </label>
          </section>

          {/* Saved for Flight Reading Pack */}
          <section>
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Saved for Flight ({bookmarks.length})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Pinned in IndexedDB
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <p className="py-6 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Bookmark any dispatch with the Save Offline button to pin its full text in your
                personal in-flight reading pack.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {bookmarks.map((art) => (
                  <div key={art.id} className="flex items-start justify-between gap-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectArticle(art);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-medium leading-snug text-slate-950 hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400">
                        {art.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {art.aircraftModels[0]} · {art.source}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(art)}
                      aria-label={`Remove ${art.title} from saved pack`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
