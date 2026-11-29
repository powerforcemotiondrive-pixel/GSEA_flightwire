import React from 'react';
import {Bell} from 'lucide-react';
import type {ActiveTab} from '../types/aviation';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAlerts: () => void;
  unreadAlertCount: number;
}

const NAV_ITEMS: Array<{id: ActiveTab; label: string}> = [
  {id: 'briefings', label: 'Briefings'},
  {id: 'incidents', label: 'Incidents'},
  {id: 'fleet', label: 'Fleet'},
  {id: 'moodle', label: 'Moodle'},
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAlerts,
  unreadAlertCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800/90 dark:bg-[#0B0F14]/95">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Stacked brand wordmark + ENAC LH / LAN subheading */}
        <a
          href="#briefings"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('briefings');
          }}
          className="flex flex-col leading-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-500"
        >
          <span className="font-display text-lg font-bold tracking-tight text-slate-950 sm:text-xl dark:text-slate-50">
            <span className="text-sky-600 dark:text-sky-400">GSEA</span>FLIGHT<span className="font-semibold">Wire</span>
          </span>
          <span className="text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
            LH / LAN Phil PARRIS C215
          </span>
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary sections"
          className="flex items-center gap-6 overflow-x-auto no-scrollbar sm:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-600 dark:bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAlerts}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Alerts{unreadAlertCount > 0 ? ` (${unreadAlertCount})` : ''}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
