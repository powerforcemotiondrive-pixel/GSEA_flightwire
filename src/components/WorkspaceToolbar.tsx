import React from 'react';
import {Moon, Plane, RefreshCw, Search, Sun, WifiOff, X} from 'lucide-react';
import {
  AIRCRAFT_MODELS,
  CATEGORY_LABELS,
  type NewsCategory,
} from '../types/aviation';
import {PWAInstallButton} from './PWAInstallButton';

interface WorkspaceToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedAircraft: string;
  onSelectAircraft: (model: string) => void;
  selectedCategory: NewsCategory | 'saved';
  onSelectCategory: (category: NewsCategory | 'saved') => void;
  savedCount: number;
  cachedCount: number;
  isOfflineEffective: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenOfflinePack: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  aircraftCounts: Record<string, number>;
  showCategoryFilter?: boolean;
}

const CATEGORIES: Array<NewsCategory | 'saved'> = [
  'all',
  'incidents',
  'fleet',
  'industry',
  'regulatory',
  'sustainability',
  'saved',
];

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  searchQuery,
  onSearchChange,
  selectedAircraft,
  onSelectAircraft,
  selectedCategory,
  onSelectCategory,
  savedCount,
  cachedCount,
  isOfflineEffective,
  isRefreshing,
  onRefresh,
  onOpenOfflinePack,
  theme,
  onToggleTheme,
  aircraftCounts,
  showCategoryFilter = true,
}) => {
  return (
    <div className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800/80 dark:bg-[#0D121A]">
      <div className="mx-auto max-w-[1400px] space-y-3 px-4 py-4 sm:px-6 lg:px-8">
        {/* Row 1: Search + Utility Controls */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search aircraft, airline, ICAO code, or headline..."
              aria-label="Search aviation news"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-sky-600 focus:outline-none dark:border-slate-700/90 dark:bg-[#111720] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenOfflinePack}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-sky-500 ${
                isOfflineEffective
                  ? 'border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111720] dark:text-slate-200 dark:hover:bg-slate-800/80'
              }`}
            >
              {isOfflineEffective ? (
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Plane className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="tabular-nums">
                {isOfflineEffective
                  ? `Offline Pack (${cachedCount})`
                  : `Flight Cache (${cachedCount})`}
              </span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || isOfflineEffective}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-[#111720] dark:text-slate-200 dark:hover:bg-slate-800/80"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-[#111720] dark:text-slate-200 dark:hover:bg-slate-800/80"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>

            <PWAInstallButton />
          </div>
        </div>

        {/* Row 2: Aircraft Model Filter Rail */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 pr-1 dark:text-slate-400">
            Aircraft:
          </span>
          {AIRCRAFT_MODELS.map((model) => {
            const isSelected = selectedAircraft === model;
            const count = model === 'All' ? null : aircraftCounts[model] || 0;
            return (
              <button
                key={model}
                type="button"
                onClick={() => onSelectAircraft(model)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-sky-500 ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:bg-[#111720] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                }`}
              >
                <span>{model}</span>
                {count !== null && count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? 'text-slate-300 dark:text-slate-900/80'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Row 3: Optional Category Filter Segmented Controls */}
        {showCategoryFilter && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 pr-1.5 dark:text-slate-400">
              Desk:
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-[#141B25]">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                const label =
                  cat === 'saved' ? `Saved for Flight (${savedCount})` : CATEGORY_LABELS[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-sky-500 ${
                      isSelected
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-[#1E293B] dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
