import React, {useEffect, useState} from 'react';
import {Bookmark, BookmarkCheck, Check, Copy, ExternalLink, X} from 'lucide-react';
import {formatMoodleCitation, formatUtcDateTime, isSafeExternalUrl} from '../lib/formatters';
import {CATEGORY_LABELS, SEVERITY_META, type AviationArticle} from '../types/aviation';
import {EditorialImage} from './EditorialImage';

interface ArticleDrawerProps {
  article: AviationArticle | null;
  isBookmarked: boolean;
  onToggleBookmark: (article: AviationArticle) => void;
  onClose: () => void;
}

export const ArticleDrawer: React.FC<ArticleDrawerProps> = ({
  article,
  isBookmarked,
  onToggleBookmark,
  onClose,
}) => {
  const [copiedCitation, setCopiedCitation] = useState(false);

  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  const sev = SEVERITY_META[article.severity];
  const paragraphs = article.fullBrief
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(formatMoodleCitation(article));
      setCopiedCitation(true);
      setTimeout(() => setCopiedCitation(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="briefing-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0E141C]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-semibold ${sev.textClass}`}>{sev.label}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[article.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatUtcDateTime(article.publishedAt)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close briefing reader"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          <article className="mx-auto max-w-prose">
            <h2
              id="briefing-drawer-title"
              className="font-display text-2xl font-semibold leading-tight tracking-tight text-slate-950 text-balance dark:text-white sm:text-[28px]"
            >
              {article.title}
            </h2>

            {article.imageSlot && (
              <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                <EditorialImage
                  slot={article.imageSlot}
                  alt={article.title}
                  caption={article.aircraftModels.join(', ')}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}

            {/* Structured Accession/Flight Metadata Grid */}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-slate-200 py-4 text-xs dark:border-slate-800 sm:grid-cols-3">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Aircraft Model</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {article.aircraftModels.join(', ')}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Region / ICAO</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {article.icaoCode ? (
                    <span className="font-mono">{article.icaoCode} · </span>
                  ) : null}
                  {article.region}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Source Wire</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {article.source}
                </dd>
              </div>
              {article.airline && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Operator</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {article.airline}
                  </dd>
                </div>
              )}
              {article.flightNumber && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Flight Reference</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {article.flightNumber}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Offline Availability</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  Cached in Flight Pack
                </dd>
              </div>
            </dl>

            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </article>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(article)}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isBookmarked
                  ? 'border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isBookmarked ? 'Saved for Flight' : 'Save for Flight'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCitation()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copiedCitation ? (
                <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copiedCitation ? 'Citation Copied' : 'Copy Moodle Citation'}</span>
            </button>
          </div>

          {isSafeExternalUrl(article.url) && (
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <span>Open Original Source</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
