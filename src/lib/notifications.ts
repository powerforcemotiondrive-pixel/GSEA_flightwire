import {SEVERITY_META, type AlertPreferences, type AviationArticle} from '../types/aviation';

const STORAGE_KEY = 'flightwire_alert_prefs_v1';

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  enabled: true,
  minSeverity: 'incident',
  watchedAircraft: ['All'],
  watchedCategories: ['incidents', 'regulatory', 'fleet'],
};

export function loadAlertPreferences(): AlertPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ALERT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AlertPreferences>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      minSeverity: parsed.minSeverity || 'incident',
      watchedAircraft:
        Array.isArray(parsed.watchedAircraft) && parsed.watchedAircraft.length > 0
          ? parsed.watchedAircraft
          : ['All'],
      watchedCategories:
        Array.isArray(parsed.watchedCategories) && parsed.watchedCategories.length > 0
          ? parsed.watchedCategories
          : ['incidents', 'regulatory', 'fleet'],
    };
  } catch {
    return DEFAULT_ALERT_PREFERENCES;
  }
}

export function saveAlertPreferences(prefs: AlertPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function matchesAlertPreferences(
  article: AviationArticle,
  prefs: AlertPreferences,
  isTest = false
): boolean {
  if (isTest) return true;
  if (!prefs.enabled) return false;

  const articleRank = SEVERITY_META[article.severity].rank;
  const thresholdRank = SEVERITY_META[prefs.minSeverity].rank;
  if (articleRank < thresholdRank) return false;

  const aircraftMatch =
    prefs.watchedAircraft.includes('All') ||
    article.aircraftModels.some((m) => prefs.watchedAircraft.includes(m));
  if (!aircraftMatch) return false;

  if (prefs.watchedCategories.length > 0 && !prefs.watchedCategories.includes(article.category)) {
    return false;
  }

  return true;
}

export async function showAviationPushNotification(article: AviationArticle): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const severityLabel = SEVERITY_META[article.severity].label;
  const aircraft = article.aircraftModels[0] || 'Aviation';
  const title = `GSEAFLIGHTWire · ${severityLabel} (${aircraft})`;
  const options: NotificationOptions = {
    body: article.title,
    icon: './pwa-192x192.png',
    badge: './pwa-192x192.png',
    tag: `flightwire-${article.id}`,
    data: {url: article.url, articleId: article.id},
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
