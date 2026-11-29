import React from 'react';
import {ArrowUpRight} from 'lucide-react';
import {formatRelativeTime} from '../lib/formatters';
import {AIRCRAFT_MODELS, CATEGORY_LABELS, type AviationArticle} from '../types/aviation';

interface FleetViewProps {
  articles: AviationArticle[];
  onSelectAircraftAndBrowse: (model: string) => void;
  onSelectArticle: (article: AviationArticle) => void;
}

const PROGRAM_SPECS: Record<string, {oem: string; classLabel: string}> = {
  'Boeing 737 MAX': {oem: 'Boeing', classLabel: 'Narrowbody · 138–230 pax'},
  'Boeing 787': {oem: 'Boeing', classLabel: 'Widebody · Long-Haul Composite'},
  'Boeing 777X': {oem: 'Boeing', classLabel: 'Widebody · Ultra-Long-Haul'},
  'Airbus A320neo': {oem: 'Airbus', classLabel: 'Narrowbody · A320 / A321XLR'},
  'Airbus A350': {oem: 'Airbus', classLabel: 'Widebody · A350-900 / 1000 / F'},
  'Airbus A220': {oem: 'Airbus', classLabel: 'Small Narrowbody · 100–160 pax'},
  'Airbus A380': {oem: 'Airbus', classLabel: 'Quadjet Widebody · High Capacity'},
  'Embraer E2': {oem: 'Embraer', classLabel: 'Crossover Regional · E190 / E195-E2'},
  'COMAC C919': {oem: 'COMAC', classLabel: 'Narrowbody · Asia-Pacific Trunk'},
  'Regional & Cargo': {oem: 'Multi-OEM', classLabel: 'Turboprops, Regional Jets & Freighters'},
};

export const FleetView: React.FC<FleetViewProps> = ({
  articles,
  onSelectAircraftAndBrowse,
  onSelectArticle,
}) => {
  const models = AIRCRAFT_MODELS.filter((m) => m !== 'All');
  const industryDevelopments = articles
    .filter((a) => a.category === 'fleet' || a.category === 'industry' || a.category === 'sustainability')
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
          Aircraft Programs & Airline Industry
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Track commercial aircraft model updates, delivery backlogs, MRO shop visits, and airline
          network strategies across every active fleet family.
        </p>
      </div>

      {/* Aircraft Model Matrix */}
      <section aria-label="Aircraft programs">
        <h2 className="mb-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
          Filter by Aircraft Program
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {models.map((model) => {
            const matching = articles.filter((a) => a.aircraftModels.includes(model));
            const latest = matching[0];
            const spec = PROGRAM_SPECS[model];
            const safetyCount = matching.filter((a) => a.severity !== 'routine').length;

            return (
              <button
                key={model}
                type="button"
                onClick={() => onSelectAircraftAndBrowse(model)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-sky-500/60 dark:border-slate-800 dark:bg-[#111720] dark:hover:border-sky-400/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{spec?.oem}</span>
                    <span className="font-mono tabular-nums">
                      {matching.length} {matching.length === 1 ? 'report' : 'reports'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-950 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-400">
                    {model}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {spec?.classLabel}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                  {latest ? (
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {latest.title}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      No dispatches in current wire window
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span
                      className={
                        safetyCount > 0
                          ? 'font-medium text-amber-700 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {safetyCount > 0 ? `${safetyCount} safety alert${safetyCount > 1 ? 's' : ''}` : 'Nominal'}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-400" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Airline Industry Developments List */}
      <section aria-label="Airline industry developments">
        <div className="mb-4 flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            Airline Industry Developments
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Orders, MRO capacity, network alliances, and SAF compliance
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {industryDevelopments.map((article) => (
            <article
              key={article.id}
              onClick={() => onSelectArticle(article)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111720] dark:hover:border-slate-700"
            >
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-sky-700 dark:text-sky-400">
                  {CATEGORY_LABELS[article.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{article.aircraftModels.join(', ')}</span>
                {article.airline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{article.airline}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatRelativeTime(article.publishedAt)}</span>
              </div>
              <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-950 dark:text-white">
                {article.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                {article.summary}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
