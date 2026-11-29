import React, {useMemo, useState} from 'react';
import {Check, Copy, ExternalLink, Rss} from 'lucide-react';
import {formatUtcTime} from '../lib/formatters';
import {
  AIRCRAFT_MODELS,
  CATEGORY_LABELS,
  SEVERITY_META,
  type AviationArticle,
  type NewsCategory,
} from '../types/aviation';

interface MoodlePanelProps {
  articles: AviationArticle[];
  onSelectArticle: (article: AviationArticle) => void;
}

export const MoodlePanel: React.FC<MoodlePanelProps> = ({articles, onSelectArticle}) => {
  const [aircraft, setAircraft] = useState<string>('All');
  const [category, setCategory] = useState<NewsCategory>('all');
  const [embedTheme, setEmbedTheme] = useState<'dark' | 'light'>('dark');
  const [includeTicker, setIncludeTicker] = useState<boolean>(true);
  const [maxItems, setMaxItems] = useState<number>(6);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const baseUrl =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? `${window.location.origin}${window.location.pathname.replace(/\/[^/]*$/, '/')}`
      : 'https://powerforcemotiondrive-pixel.github.io/GSEA_flightwire/';

  const queryParams = useMemo(() => {
    const p = new URLSearchParams();
    p.set('embed', 'moodle');
    p.set('theme', embedTheme);
    if (aircraft !== 'All') p.set('aircraft', aircraft);
    if (category !== 'all') p.set('category', category);
    p.set('ticker', includeTicker ? '1' : '0');
    p.set('limit', String(maxItems));
    return p.toString();
  }, [aircraft, category, embedTheme, includeTicker, maxItems]);

  const feedQuery = useMemo(() => {
    const p = new URLSearchParams();
    if (aircraft !== 'All') p.set('aircraft', aircraft);
    if (category !== 'all') p.set('category', category);
    p.set('limit', String(maxItems));
    return p.toString();
  }, [aircraft, category, maxItems]);

  const embedUrl = `${baseUrl}?${queryParams}`;
  const rssUrl = `${baseUrl}data/feed.xml${feedQuery ? `?${feedQuery}` : ''}`;
  const jsonFeedUrl = `${baseUrl}data/news.json${feedQuery ? `?${feedQuery}` : ''}`;

  const iframeSnippet = `<iframe
  src="${embedUrl}"
  title="GSEAFLIGHTWire Aviation News Aggregator"
  width="100%"
  height="540"
  style="border:1px solid #1e293b;border-radius:10px;overflow:hidden;"
  loading="lazy"
  allow="notifications"
></iframe>`;

  const previewArticles = useMemo(() => {
    return articles
      .filter((a) => (aircraft === 'All' ? true : a.aircraftModels.includes(aircraft)))
      .filter((a) => (category === 'all' ? true : a.category === category))
      .slice(0, maxItems);
  }, [articles, aircraft, category, maxItems]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // fallback ignored
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
          Moodle Platform Integration Studio
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Wire GSEAFLIGHTWire directly into your Moodle aviation course or institutional news aggregator
          using a responsive HTML Block embed, Moodle’s native Remote RSS Feeds block, or JSON Feed
          v1.1.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Configuration & Integration Snippets */}
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111720]">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              1. Configure Course Feed Scope
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="moodle-aircraft"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Aircraft Model Filter
                </label>
                <select
                  id="moodle-aircraft"
                  value={aircraft}
                  onChange={(e) => setAircraft(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-100"
                >
                  {AIRCRAFT_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m === 'All' ? 'All Aircraft Models' : m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="moodle-category"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  News Desk Category
                </label>
                <select
                  id="moodle-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-100"
                >
                  {(Object.keys(CATEGORY_LABELS) as NewsCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="moodle-theme"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Block Appearance
                </label>
                <select
                  id="moodle-theme"
                  value={embedTheme}
                  onChange={(e) => setEmbedTheme(e.target.value as 'dark' | 'light')}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-100"
                >
                  <option value="dark">Dark Mode (Flight Deck)</option>
                  <option value="light">Light Mode (Standard Moodle)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="moodle-limit"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Max Briefings Displayed
                </label>
                <select
                  id="moodle-limit"
                  value={maxItems}
                  onChange={(e) => setMaxItems(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#161E29] dark:text-slate-100"
                >
                  {[5, 6, 10, 15, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} briefings
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={includeTicker}
                onChange={(e) => setIncludeTicker(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Include scrolling breaking news ticker inside the Moodle block</span>
            </label>
          </div>

          {/* Copyable Moodle Integration Outputs */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111720]">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              2. Wire Into Moodle
            </h2>

            {/* Option A: Native Moodle Remote RSS Feeds Block */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <Rss className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Moodle Remote RSS Feeds URL (XML)
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={rssUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>Test XML</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopy('rss', rssUrl)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {copiedKey === 'rss' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedKey === 'rss' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300">
                {rssUrl}
              </pre>
            </div>

            {/* Option B: JSON Feed v1.1 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  JSON Feed v1.1 Endpoint (Custom Moodle Plugins)
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy('json', jsonFeedUrl)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copiedKey === 'json' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'json' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300">
                {jsonFeedUrl}
              </pre>
            </div>

            {/* Option C: Moodle HTML Block / Page Embed */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Moodle HTML Block / LTI Embed Snippet
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy('iframe', iframeSnippet)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copiedKey === 'iframe' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'iframe' ? 'Copied' : 'Copy HTML'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300">
                {iframeSnippet}
              </pre>
            </div>
          </div>
        </div>

        {/* Right: Live Moodle Course Block Preview */}
        <div className="lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111720]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                  Live Moodle Block Preview
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  How this filtered feed renders inside a Moodle course dashboard block
                </p>
              </div>
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                <span>Open Standalone</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div
              className={`overflow-hidden rounded-xl border ${
                embedTheme === 'dark'
                  ? 'border-slate-800 bg-[#0B0F14] text-slate-100'
                  : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <div
                className={`flex items-center justify-between border-b px-4 py-3 ${
                  embedTheme === 'dark'
                    ? 'border-slate-800 bg-[#111720]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <span className="font-display text-sm font-semibold">
                  GSEAFLIGHTWire · {aircraft === 'All' ? 'All Aircraft' : aircraft}
                </span>
                <span className="font-mono text-[11px] opacity-70">
                  {CATEGORY_LABELS[category]}
                </span>
              </div>

              {includeTicker && previewArticles[0] && (
                <div
                  className={`truncate border-b px-4 py-2 text-xs ${
                    embedTheme === 'dark'
                      ? 'border-slate-800 bg-[#10161F] text-slate-300'
                      : 'border-slate-200 bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="font-semibold text-amber-500">Wire: </span>
                  {previewArticles[0].title}
                </div>
              )}

              <div
                className={`divide-y ${
                  embedTheme === 'dark' ? 'divide-slate-800/80' : 'divide-slate-200'
                }`}
              >
                {previewArticles.length === 0 ? (
                  <p className="p-6 text-center text-xs opacity-70">
                    No matching articles for this Moodle filter combination.
                  </p>
                ) : (
                  previewArticles.map((art) => {
                    const sev = SEVERITY_META[art.severity];
                    return (
                      <div key={art.id} className="px-4 py-3">
                        <div className="flex items-center gap-2 text-[11px] opacity-75">
                          <span className={`font-semibold ${sev.textClass}`}>{sev.label}</span>
                          <span>·</span>
                          <span>{art.aircraftModels[0]}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">
                            {formatUtcTime(art.publishedAt)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectArticle(art)}
                          className="mt-1 text-left text-sm font-medium leading-snug hover:underline"
                        >
                          {art.title}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
