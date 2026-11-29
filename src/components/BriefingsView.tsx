import React from 'react';
import {AlertTriangle, Bookmark, BookmarkCheck, ChevronRight, ShieldAlert} from 'lucide-react';
import type {EditorialImageSlot} from '../lib/editorialImages';
import {formatRelativeTime, formatUtcTime} from '../lib/formatters';
import {CATEGORY_LABELS, SEVERITY_META, type AviationArticle} from '../types/aviation';
import {EditorialImage} from './EditorialImage';

interface BriefingsViewProps {
  articles: AviationArticle[];
  allArticles: AviationArticle[];
  isLoading: boolean;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (article: AviationArticle) => void;
  onSelectArticle: (article: AviationArticle) => void;
  onResetFilters: () => void;
  onJumpToIncidents: () => void;
  onJumpToMoodle: () => void;
}

const SPOTLIGHT_SLOTS: EditorialImageSlot[] = ['cockpit', 'hangar', 'runway'];

export const BriefingsView: React.FC<BriefingsViewProps> = ({
  articles,
  allArticles,
  isLoading,
  bookmarkedIds,
  onToggleBookmark,
  onSelectArticle,
  onResetFilters,
  onJumpToIncidents,
  onJumpToMoodle,
}) => {
  if (isLoading && articles.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[340px] animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800/70 lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800/70" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800/70" />
            <div className="h-24 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800/70" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800/70"
            />
          ))}
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111720]">
          <h2 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
            No matching aviation dispatches
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            No briefings match your current aircraft model, desk category, or search term. Clear the
            active filters to view the full wire.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-slate-900 px-5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            Reset Filters
          </button>
        </div>
      </div>
    );
  }

  const leadArticle = articles[0];
  const spotlightArticles = articles.slice(1, 4);
  const wireArticles = articles.slice(4);
  const recentIncidents = allArticles
    .filter((a) => a.category === 'incidents' || a.severity !== 'routine')
    .slice(0, 6);

  const leadSev = SEVERITY_META[leadArticle.severity];
  const isLeadSaved = bookmarkedIds.has(leadArticle.id);

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* Tier 1: Lead Story Split */}
      <section aria-label="Lead aviation briefing">
        <article className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111720] lg:grid-cols-12">
          <div
            onClick={() => onSelectArticle(leadArticle)}
            className="relative min-h-[260px] cursor-pointer overflow-hidden bg-slate-900 lg:col-span-7 lg:min-h-[380px]"
          >
            <EditorialImage
              slot={leadArticle.imageSlot || 'hero'}
              alt={leadArticle.title}
              caption={leadArticle.aircraftModels[0]}
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
            />
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-slate-200">
              <span className="font-mono tabular-nums">
                {leadArticle.icaoCode ? `${leadArticle.icaoCode} · ` : ''}
                {leadArticle.region}
              </span>
              <span className="font-mono tabular-nums">{formatUtcTime(leadArticle.publishedAt)}</span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              {/* Quiet unboxed metadata with typographic separators */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className={`font-semibold ${leadSev.textClass}`}>{leadSev.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {leadArticle.aircraftModels.join(', ')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.source}</span>
              </div>

              <h1 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight text-slate-950 text-balance dark:text-white sm:text-3xl">
                <button
                  type="button"
                  onClick={() => onSelectArticle(leadArticle)}
                  className="text-left transition-colors hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:text-sky-400"
                >
                  {leadArticle.title}
                </button>
              </h1>

              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                {leadArticle.summary}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">{formatRelativeTime(leadArticle.publishedAt)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{leadArticle.readTimeMinutes} min brief</span>
                {leadArticle.airline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.airline}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(leadArticle)}
                  aria-label={isLeadSaved ? 'Remove from offline flight pack' : 'Save for offline flight reading'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    isLeadSaved
                      ? 'border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isLeadSaved ? (
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isLeadSaved ? 'Saved' : 'Save Offline'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectArticle(leadArticle)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <span>Read Briefing</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Tier 2: Secondary Visual Spotlights */}
      {spotlightArticles.length > 0 && (
        <section aria-label="Featured aviation reports">
          <div className="mb-5 flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Priority Coverage
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Fleet programs, safety directives, and network operations
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {spotlightArticles.map((article, index) => {
              const sev = SEVERITY_META[article.severity];
              const isSaved = bookmarkedIds.has(article.id);
              const slot = article.imageSlot || SPOTLIGHT_SLOTS[index % SPOTLIGHT_SLOTS.length];

              return (
                <article
                  key={article.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111720]"
                >
                  <div
                    onClick={() => onSelectArticle(article)}
                    className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-slate-900"
                  >
                    <EditorialImage
                      slot={slot}
                      alt={article.title}
                      caption={article.aircraftModels[0]}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${sev.textClass}`}>{sev.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {article.aircraftModels[0]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatUtcTime(article.publishedAt)}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug text-slate-950 text-balance dark:text-slate-50">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="text-left transition-colors hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:text-sky-400"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {article.summary}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                      <span className="truncate pr-3">
                        {article.source} · {article.region}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(article)}
                        aria-label={isSaved ? 'Remove offline bookmark' : 'Save for offline flight'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                          isSaved
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-4 w-4" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 3: Asymmetric Wire Feed + Global Safety Watch Sidebar */}
      <section aria-label="Latest aviation wire and safety watch" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="mb-4 flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Latest Dispatches
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {articles.length} briefings
            </span>
          </div>

          {wireArticles.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              All matching dispatches are highlighted above.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/90">
              {wireArticles.map((article) => {
                const sev = SEVERITY_META[article.severity];
                const isSaved = bookmarkedIds.has(article.id);
                return (
                  <article
                    key={article.id}
                    className="group flex items-start justify-between gap-4 py-5 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">
                          {formatUtcTime(article.publishedAt)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${sev.textClass}`}>
                          {article.severity === 'routine'
                            ? CATEGORY_LABELS[article.category]
                            : sev.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {article.aircraftModels.join(', ')}
                        </span>
                        {article.icaoCode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{article.icaoCode}</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-base font-semibold leading-snug text-slate-950 dark:text-slate-100">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="text-left transition-colors hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:text-sky-400"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {article.summary}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-500">
                        <span>{article.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.region}</span>
                        {article.airline && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{article.airline}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{article.readTimeMinutes} min read</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(article)}
                      aria-label={isSaved ? 'Remove offline bookmark' : 'Save for offline flight'}
                      className={`mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isSaved
                          ? 'border-sky-600/30 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300'
                          : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-slate-800 dark:bg-[#111720] dark:text-slate-500 dark:hover:border-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Margin Sidebar: Global Incident Watch + Moodle Embed Shortcut */}
        <aside className="space-y-8 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111720]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                Global Incident Watch
              </h2>
              <button
                type="button"
                onClick={onJumpToIncidents}
                className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                Full Desk
              </button>
            </div>

            <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentIncidents.map((item) => {
                const sev = SEVERITY_META[item.severity];
                return (
                  <div key={item.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`inline-flex items-center gap-1 font-semibold ${sev.textClass}`}>
                        {item.severity === 'accident' ? (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        {sev.label}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.icaoCode || item.region} · {formatUtcTime(item.publishedAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectArticle(item)}
                      className="mt-1.5 text-left text-sm font-medium leading-snug text-slate-900 transition-colors hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400"
                    >
                      {item.title}
                    </button>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.aircraftModels[0]}
                      {item.flightNumber ? ` · Flight ${item.flightNumber}` : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111720]">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Moodle Course Aggregator
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Wire filtered aircraft briefings, incident desks, or the live headline ticker directly
              into Moodle HTML Blocks or Moodle Remote RSS Feeds.
            </p>
            <button
              type="button"
              onClick={onJumpToMoodle}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>Configure Moodle Embed</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
};
