import React, {useMemo, useState} from 'react';
import {AlertTriangle, Info, ShieldAlert} from 'lucide-react';
import {formatUtcDateTime} from '../lib/formatters';
import {
  REGIONS,
  SEVERITY_META,
  type AviationArticle,
  type AviationRegion,
  type SeverityLevel,
} from '../types/aviation';

interface IncidentsViewProps {
  articles: AviationArticle[];
  onSelectArticle: (article: AviationArticle) => void;
}

type SeverityFilter = 'all' | Exclude<SeverityLevel, 'routine'>;

export const IncidentsView: React.FC<IncidentsViewProps> = ({articles, onSelectArticle}) => {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [regionFilter, setRegionFilter] = useState<AviationRegion>('Global');

  const safetyArticles = useMemo(() => {
    return articles
      .filter((a) => a.category === 'incidents' || a.severity !== 'routine')
      .filter((a) => (severityFilter === 'all' ? true : a.severity === severityFilter))
      .filter((a) => (regionFilter === 'Global' ? true : a.region === regionFilter))
      .sort((a, b) => {
        const rankDiff = SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank;
        if (rankDiff !== 0) return rankDiff;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
  }, [articles, severityFilter, regionFilter]);

  const counts = useMemo(() => {
    const base = articles.filter((a) => a.category === 'incidents' || a.severity !== 'routine');
    return {
      total: base.length,
      accident: base.filter((a) => a.severity === 'accident').length,
      serious: base.filter((a) => a.severity === 'serious').length,
      incident: base.filter((a) => a.severity === 'incident').length,
      advisory: base.filter((a) => a.severity === 'advisory').length,
    };
  }, [articles]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            Global Incidents & Safety Desk
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Verified reports covering commercial accidents, serious in-flight occurrences, runway
            excursions, and airworthiness directives worldwide.
          </p>
        </div>

        {/* Unboxed tabular summary metrics */}
        <dl className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Accidents</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-red-600 dark:text-red-400">
              {counts.accident}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Serious</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-amber-700 dark:text-amber-400">
              {counts.serious}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Incidents</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-orange-700 dark:text-orange-400">
              {counts.incident}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Advisories</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              {counts.advisory}
            </dd>
          </div>
        </dl>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-[#141B25]">
          {(
            [
              {id: 'all', label: `All Safety (${counts.total})`},
              {id: 'accident', label: 'Accident'},
              {id: 'serious', label: 'Serious Incident'},
              {id: 'incident', label: 'Incident'},
              {id: 'advisory', label: 'Safety Advisory'},
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSeverityFilter(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                severityFilter === opt.id
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-[#1E293B] dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="incident-region-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Region:
          </label>
          <select
            id="incident-region-select"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as AviationRegion)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#111720] dark:text-slate-200"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Structured Safety Log Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111720]">
        {safetyArticles.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No safety bulletins match the selected severity and region.
            </p>
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('all');
                setRegionFilter('Global');
              }}
              className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Show All Global Safety Reports
            </button>
          </div>
        ) : (
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-[#141B25] dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Logged (UTC)</th>
                <th className="px-4 py-3 font-medium">Classification</th>
                <th className="px-4 py-3 font-medium">ICAO / Region</th>
                <th className="px-4 py-3 font-medium">Aircraft</th>
                <th className="px-4 py-3 font-medium">Occurrence Summary</th>
                <th className="px-4 py-3 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {safetyArticles.map((item) => {
                const sev = SEVERITY_META[item.severity];
                return (
                  <tr
                    key={item.id}
                    onClick={() => onSelectArticle(item)}
                    className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-[#161E29]"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {formatUtcDateTime(item.publishedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold">
                      <span className={`inline-flex items-center gap-1.5 ${sev.textClass}`}>
                        {item.severity === 'accident' ? (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : item.severity === 'advisory' ? (
                          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        {sev.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-mono font-medium">{item.icaoCode || '—'}</span>
                      <span className="text-slate-400 dark:text-slate-600"> · </span>
                      <span>{item.region}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-slate-900 dark:text-slate-100">
                      {item.aircraftModels[0]}
                      {item.flightNumber && (
                        <span className="ml-1.5 font-mono text-slate-500 dark:text-slate-400">
                          {item.flightNumber}
                        </span>
                      )}
                    </td>
                    <td className="max-w-md px-4 py-3.5">
                      <p className="font-medium text-slate-950 dark:text-slate-100">{item.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.summary}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.source}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
