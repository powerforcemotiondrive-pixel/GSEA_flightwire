import React, {useEffect} from 'react';
import {ExternalLink} from 'lucide-react';
import {formatUtcTime} from '../lib/formatters';
import {CATEGORY_LABELS, SEVERITY_META, type AviationArticle, type NewsCategory} from '../types/aviation';
import {BreakingTicker} from './BreakingTicker';

interface MoodleEmbedViewProps {
  articles: AviationArticle[];
  aircraft: string;
  category: NewsCategory;
  showTicker: boolean;
  limit: number;
  onSelectArticle: (article: AviationArticle) => void;
}

export const MoodleEmbedView: React.FC<MoodleEmbedViewProps> = ({
  articles,
  aircraft,
  category,
  showTicker,
  limit,
  onSelectArticle,
}) => {
  const scoped = articles
    .filter((a) => (aircraft === 'All' ? true : a.aircraftModels.includes(aircraft)))
    .filter((a) => (category === 'all' ? true : a.category === category))
    .slice(0, limit);

  // Notify parent Moodle container of content height for responsive iframe embedding
  useEffect(() => {
    const emitHeight = () => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {type: 'flightwire:resize', height: document.documentElement.scrollHeight},
          '*'
        );
      }
    };
    emitHeight();
    const timer = setTimeout(emitHeight, 300);
    window.addEventListener('resize', emitHeight);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', emitHeight);
    };
  }, [scoped.length]);

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800 dark:bg-[#111720]">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-display font-bold">GSEAFLIGHTWire</span>
          <span className="text-slate-400">·</span>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {aircraft === 'All' ? 'All Aircraft' : aircraft} / {CATEGORY_LABELS[category]}
          </span>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          <span>Full Aggregator</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {showTicker && (
        <BreakingTicker articles={scoped.length > 0 ? scoped : articles} onSelectArticle={onSelectArticle} compact />
      )}

      <div className="divide-y divide-slate-200 px-4 dark:divide-slate-800">
        {scoped.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No briefings currently match this Moodle block filter.
          </p>
        ) : (
          scoped.map((art) => {
            const sev = SEVERITY_META[art.severity];
            return (
              <article key={art.id} className="py-3.5">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className={`font-semibold ${sev.textClass}`}>{sev.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{art.aircraftModels.join(', ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatUtcTime(art.publishedAt)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectArticle(art)}
                  className="mt-1 text-left font-display text-sm font-semibold leading-snug text-slate-950 hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400"
                >
                  {art.title}
                </button>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {art.summary}
                </p>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
