export const AIRCRAFT_MODELS = [
  'All',
  'Boeing 737 MAX',
  'Boeing 787',
  'Boeing 777X',
  'Airbus A320neo',
  'Airbus A350',
  'Airbus A220',
  'Airbus A380',
  'Embraer E2',
  'COMAC C919',
  'Regional & Cargo',
] as const;

export type AircraftModel = (typeof AIRCRAFT_MODELS)[number];

export type NewsCategory =
  | 'all'
  | 'incidents'
  | 'fleet'
  | 'industry'
  | 'regulatory'
  | 'sustainability';

export type ArticleCategory = Exclude<NewsCategory, 'all'>;

export type SeverityLevel = 'routine' | 'advisory' | 'incident' | 'serious' | 'accident';

export type AviationRegion =
  | 'Global'
  | 'North America'
  | 'Europe'
  | 'Asia-Pacific'
  | 'Middle East'
  | 'Latin America'
  | 'Africa';

export interface AviationArticle {
  id: string;
  title: string;
  summary: string;
  fullBrief: string;
  url: string;
  source: string;
  publishedAt: string;
  category: ArticleCategory;
  severity: SeverityLevel;
  aircraftModels: string[];
  airline: string | null;
  region: AviationRegion;
  icaoCode: string | null;
  flightNumber: string | null;
  isBreaking: boolean;
  isLiveSource: boolean;
  readTimeMinutes: number;
  imageSlot: 'hero' | 'cockpit' | 'hangar' | 'runway' | null;
}

export interface FeedResponse {
  articles: AviationArticle[];
  lastUpdated: string;
  liveSourceCount: number;
  sources: Array<{
    name: string;
    ok: boolean;
    count: number;
  }>;
  stats: {
    total: number;
    incidents: number;
    breaking: number;
    byAircraft: Record<string, number>;
    byCategory: Record<string, number>;
  };
}

export interface AlertPreferences {
  enabled: boolean;
  minSeverity: Exclude<SeverityLevel, 'routine'>;
  watchedAircraft: string[];
  watchedCategories: ArticleCategory[];
}

export interface LiveAlertEvent {
  id: string;
  article: AviationArticle;
  receivedAt: string;
  isTest?: boolean;
  read?: boolean;
}

export type ActiveTab = 'briefings' | 'incidents' | 'fleet' | 'moodle';

export const CATEGORY_LABELS: Record<NewsCategory, string> = {
  all: 'All Dispatches',
  incidents: 'Incidents & Safety',
  fleet: 'Fleet & Orders',
  industry: 'Airline Industry',
  regulatory: 'Regulatory & ATC',
  sustainability: 'SAF & Propulsion',
};

export const SEVERITY_META: Record<
  SeverityLevel,
  {
    label: string;
    rank: number;
    textClass: string;
  }
> = {
  accident: {
    label: 'Accident',
    rank: 4,
    textClass: 'text-red-600 dark:text-red-400',
  },
  serious: {
    label: 'Serious Incident',
    rank: 3,
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  incident: {
    label: 'Incident',
    rank: 2,
    textClass: 'text-orange-700 dark:text-orange-400',
  },
  advisory: {
    label: 'Safety Advisory',
    rank: 1,
    textClass: 'text-sky-700 dark:text-sky-400',
  },
  routine: {
    label: 'Industry Update',
    rank: 0,
    textClass: 'text-slate-500 dark:text-slate-400',
  },
};

export const REGIONS: AviationRegion[] = [
  'Global',
  'North America',
  'Europe',
  'Asia-Pacific',
  'Middle East',
  'Latin America',
  'Africa',
];
