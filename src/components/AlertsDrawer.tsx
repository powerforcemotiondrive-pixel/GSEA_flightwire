import React, {useState} from 'react';
import {Bell, BellRing, Send, X} from 'lucide-react';
import {formatUtcTime} from '../lib/formatters';
import {
  AIRCRAFT_MODELS,
  SEVERITY_META,
  type AlertPreferences,
  type AviationArticle,
  type LiveAlertEvent,
  type SeverityLevel,
} from '../types/aviation';

interface AlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: AlertPreferences;
  onUpdatePreferences: (next: AlertPreferences) => void;
  permission: NotificationPermission | 'unsupported';
  onRequestPermission: () => Promise<void>;
  sseConnected: boolean;
  alertLog: LiveAlertEvent[];
  onSendTestAlert: () => Promise<void>;
  onSelectArticle: (article: AviationArticle) => void;
  onClearAlerts: () => void;
}

const SEVERITY_OPTIONS: Array<{id: Exclude<SeverityLevel, 'routine'>; label: string; desc: string}> = [
  {id: 'accident', label: 'Accidents Only', desc: 'Major hull losses and fatal occurrences'},
  {id: 'serious', label: 'Serious Incidents & Above', desc: 'Engine failures, evacuations, excursions'},
  {id: 'incident', label: 'All Incidents & Above', desc: 'Diversions, rejected takeoffs, NTSB filings'},
  {id: 'advisory', label: 'Safety Advisories & All Alerts', desc: 'Includes FAA/EASA airworthiness directives'},
];

export const AlertsDrawer: React.FC<AlertsDrawerProps> = ({
  isOpen,
  onClose,
  preferences,
  onUpdatePreferences,
  permission,
  onRequestPermission,
  sseConnected,
  alertLog,
  onSendTestAlert,
  onSelectArticle,
  onClearAlerts,
}) => {
  const [sendingTest, setSendingTest] = useState(false);

  if (!isOpen) return null;

  const toggleAircraftWatch = (model: string) => {
    if (model === 'All') {
      onUpdatePreferences({...preferences, watchedAircraft: ['All']});
      return;
    }
    const current = preferences.watchedAircraft.filter((m) => m !== 'All');
    const exists = current.includes(model);
    const updated = exists ? current.filter((m) => m !== model) : [...current, model];
    onUpdatePreferences({
      ...preferences,
      watchedAircraft: updated.length > 0 ? updated : ['All'],
    });
  };

  const handleTest = async () => {
    setSendingTest(true);
    try {
      await onSendTestAlert();
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="alerts-drawer-title"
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
              id="alerts-drawer-title"
              className="font-display text-lg font-semibold text-slate-950 dark:text-white"
            >
              Real-Time Push Alerts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {sseConnected
                ? 'Live alert stream connected'
                : 'Alert stream reconnecting when online'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts panel"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Browser Notification Permission */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#141B25]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Browser Push Notifications
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {permission === 'granted'
                    ? 'Desktop and mobile push notifications are active for significant global aviation events.'
                    : permission === 'denied'
                    ? 'Browser notifications are blocked in site settings. In-app breaking alert banners remain active.'
                    : permission === 'unsupported'
                    ? 'This browser context does not support native push notifications. In-app alert banners remain active.'
                    : 'Enable browser notifications to receive instant alerts on accidents, serious incidents, and emergency directives.'}
                </p>
              </div>
              {permission === 'default' && (
                <button
                  type="button"
                  onClick={() => void onRequestPermission()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enable Push</span>
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-700/80">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={preferences.enabled}
                  onChange={(e) =>
                    onUpdatePreferences({...preferences, enabled: e.target.checked})
                  }
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>Receive real-time alerts</span>
              </label>

              <button
                type="button"
                onClick={() => void handleTest()}
                disabled={sendingTest}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111720] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Send className="h-3 w-3" aria-hidden="true" />
                <span>{sendingTest ? 'Dispatching...' : 'Send Test Safety Alert'}</span>
              </button>
            </div>
          </section>

          {/* Severity Threshold */}
          <section>
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Alert Severity Threshold
            </h3>
            <div className="mt-2.5 space-y-2">
              {SEVERITY_OPTIONS.map((opt) => {
                const active = preferences.minSeverity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePreferences({...preferences, minSeverity: opt.id})}
                    className={`flex w-full items-start justify-between rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-500/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111720] dark:hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-950 dark:text-white">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Watched Aircraft Models */}
          <section>
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Watched Aircraft Models
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Select specific fleet types or monitor all commercial aircraft globally.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {AIRCRAFT_MODELS.map((model) => {
                const selected = preferences.watchedAircraft.includes(model);
                return (
                  <button
                    key={model}
                    type="button"
                    onClick={() => toggleAircraftWatch(model)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected
                        ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111720] dark:text-slate-300'
                    }`}
                  >
                    {model}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recent Live Alert Log */}
          <section>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Recent Global Alerts
              </h3>
              {alertLog.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAlerts}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Clear Log
                </button>
              )}
            </div>

            {alertLog.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-600" />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No breaking alerts received in this session yet. Use “Send Test Safety Alert” above
                  to verify live SSE and push delivery.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {alertLog.map((entry) => {
                  const sev = SEVERITY_META[entry.article.severity];
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        onSelectArticle(entry.article);
                        onClose();
                      }}
                      className="block w-full py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${sev.textClass}`}>
                          {sev.label}
                          {entry.isTest ? ' (Test Dispatch)' : ''}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatUtcTime(entry.receivedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-950 dark:text-slate-100">
                        {entry.article.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {entry.article.aircraftModels.join(', ')} · {entry.article.region}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
