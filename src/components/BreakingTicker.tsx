import React, {useMemo, useState} from 'react';
import {Pause, Play} from 'lucide-react';
import {formatUtcTime} from '../lib/formatters';
import {SEVERITY_META, type AviationArticle} from '../types/aviation';

interface BreakingTickerProps {
  articles: AviationArticle[];
  onSelectArticle: (article: AviationArticle) => void;
  compact?: boolean;
}

type TickerScope = 'all' | 'incidents' | 'fleet';

export const BreakingTicker: React.FC<BreakingTickerProps> = ({
  articles,
  onSelectArticle,
  compact = false,
}) => {
  const [scope, setScope] = useState<TickerScope>('all');
  const [paused, setPaused] = useState(false);

  const tickerItems = useMemo(() => {
    let list = articles;
    if (scope === 'incidents') {
      list = articles.filter((a) => a.category === 'incidents' || a.severity !== 'routine');
    } else if (scope === 'fleet') {
      list = articles.filter((a) => a.category === 'fleet' || a.category === 'industry');
    }
    const prioritized = [...list].sort((a, b) => {
      const rankDiff = SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank;
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
    return prioritized.slice(0, 12);
  }, [articles, scope]);

  if (tickerItems.length === 0) return null;

  // Duplicate items for seamless marquee loop
  const looped = [...tickerItems, ...tickerItems];

  return (
    <section
      aria-label="Live aviation headline ticker"
      className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800/80 dark:bg-[#10161F]"
    >
      <div
        className={`mx-auto flex max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8 ${
          compact ? 'h-10' : 'h-11'
        }`}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume headline ticker' : 'Pause headline ticker'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          {!compact && (
            <div
              role="group"
              aria-label="Ticker scope"
              className="hidden sm:flex items-center rounded-md border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-[#161E29]"
            >
              {(
                [
                  {id: 'all', label: 'Wire'},
                  {id: 'incidents', label: 'Safety'},
                  {id: 'fleet', label: 'Fleet'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    scope === tab.id
                      ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative flex-1 overflow-hidden">
          <div className="ticker-track items-center gap-8" data-paused={paused ? 'true' : 'false'}>
            {looped.map((article, idx) => {
              const sev = SEVERITY_META[article.severity];
              const aircraftLabel = article.aircraftModels[0] || 'Aviation';
              return (
                <button
                  key={`${article.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="group inline-flex items-center gap-2.5 text-left text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-sky-500"
                >
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatUtcTime(article.publishedAt)}
                  </span>
                  <span className={`font-semibold ${sev.textClass}`}>{sev.label}</span>
                  <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                    /
                  </span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {article.icaoCode || aircraftLabel}
                  </span>
                  <span className="font-medium text-slate-900 group-hover:text-sky-700 group-hover:underline dark:text-slate-100 dark:group-hover:text-sky-400">
                    {article.title}
                  </span>
                  <span aria-hidden="true" className="ml-4 text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
