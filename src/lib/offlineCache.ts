import type {AviationArticle} from '../types/aviation';
import {ALL_EDITORIAL_IMAGE_URLS} from './editorialImages';

const DB_NAME = 'flightwire_inflight_cache_v1';
const DB_VERSION = 1;
const STORE_ARTICLES = 'articles';
const STORE_BOOKMARKS = 'bookmarks';
const STORE_META = 'meta';
const FLIGHT_PACK_CACHE = 'flightwire-inflight-pack-v1';

export interface OfflineCacheStats {
  cachedArticleCount: number;
  bookmarkedCount: number;
  lastSyncAt: string | null;
  estimatedKb: number;
  imagesCached: boolean;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ARTICLES)) {
        db.createObjectStore(STORE_ARTICLES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_BOOKMARKS)) {
        db.createObjectStore(STORE_BOOKMARKS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, {keyPath: 'key'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveArticlesToOfflineCache(
  articles: AviationArticle[],
  lastUpdated: string
): Promise<OfflineCacheStats> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_ARTICLES, STORE_META], 'readwrite');
      const store = tx.objectStore(STORE_ARTICLES);
      store.clear();
      for (const article of articles) {
        store.put(article);
      }
      tx.objectStore(STORE_META).put({
        key: 'lastSyncAt',
        value: lastUpdated,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return getOfflineCacheStats();
  } catch {
    return {
      cachedArticleCount: articles.length,
      bookmarkedCount: 0,
      lastSyncAt: lastUpdated,
      estimatedKb: Math.round(JSON.stringify(articles).length / 1024),
      imagesCached: false,
    };
  }
}

export async function loadArticlesFromOfflineCache(): Promise<{
  articles: AviationArticle[];
  lastSyncAt: string | null;
}> {
  try {
    const db = await openDatabase();
    const result = await new Promise<{articles: AviationArticle[]; lastSyncAt: string | null}>(
      (resolve, reject) => {
        const tx = db.transaction([STORE_ARTICLES, STORE_META], 'readonly');
        const articlesReq = tx.objectStore(STORE_ARTICLES).getAll();
        const metaReq = tx.objectStore(STORE_META).get('lastSyncAt');
        tx.oncomplete = () => {
          const loaded = (articlesReq.result as AviationArticle[]) || [];
          loaded.sort(
            (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
          );
          resolve({
            articles: loaded,
            lastSyncAt: (metaReq.result as {value?: string} | undefined)?.value || null,
          });
        };
        tx.onerror = () => reject(tx.error);
      }
    );
    db.close();
    return result;
  } catch {
    return {articles: [], lastSyncAt: null};
  }
}

export async function loadBookmarks(): Promise<AviationArticle[]> {
  try {
    const db = await openDatabase();
    const items = await new Promise<AviationArticle[]>((resolve, reject) => {
      const tx = db.transaction(STORE_BOOKMARKS, 'readonly');
      const req = tx.objectStore(STORE_BOOKMARKS).getAll();
      req.onsuccess = () => resolve((req.result as AviationArticle[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return items;
  } catch {
    return [];
  }
}

export async function toggleBookmarkOffline(article: AviationArticle): Promise<AviationArticle[]> {
  const db = await openDatabase();
  const existing = await new Promise<AviationArticle | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKMARKS, 'readonly');
    const req = tx.objectStore(STORE_BOOKMARKS).get(article.id);
    req.onsuccess = () => resolve(req.result as AviationArticle | undefined);
    req.onerror = () => reject(req.error);
  });

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKMARKS, 'readwrite');
    const store = tx.objectStore(STORE_BOOKMARKS);
    if (existing) {
      store.delete(article.id);
    } else {
      store.put(article);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return loadBookmarks();
}

export async function precacheFlightPackAssets(articles: AviationArticle[]): Promise<OfflineCacheStats> {
  const now = new Date().toISOString();
  await saveArticlesToOfflineCache(articles, now);

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(FLIGHT_PACK_CACHE);
      await Promise.allSettled([
        ...ALL_EDITORIAL_IMAGE_URLS.map((url) => cache.add(url)),
        cache.add('./data/news.json'),
      ]);
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_META, 'readwrite');
        tx.objectStore(STORE_META).put({key: 'imagesCached', value: true});
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Cache API may be unavailable in restricted contexts
    }
  }

  return getOfflineCacheStats();
}

export async function clearOfflineCache(): Promise<OfflineCacheStats> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_ARTICLES, STORE_META], 'readwrite');
      tx.objectStore(STORE_ARTICLES).clear();
      tx.objectStore(STORE_META).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    if (typeof caches !== 'undefined') {
      await caches.delete(FLIGHT_PACK_CACHE);
    }
  } catch {
    // ignore
  }
  return getOfflineCacheStats();
}

export async function getOfflineCacheStats(): Promise<OfflineCacheStats> {
  try {
    const db = await openDatabase();
    const stats = await new Promise<OfflineCacheStats>((resolve, reject) => {
      const tx = db.transaction([STORE_ARTICLES, STORE_BOOKMARKS, STORE_META], 'readonly');
      const articlesReq = tx.objectStore(STORE_ARTICLES).getAll();
      const bookmarksReq = tx.objectStore(STORE_BOOKMARKS).getAll();
      const lastSyncReq = tx.objectStore(STORE_META).get('lastSyncAt');
      const imagesReq = tx.objectStore(STORE_META).get('imagesCached');
      tx.oncomplete = () => {
        const articles = (articlesReq.result as AviationArticle[]) || [];
        const bookmarks = (bookmarksReq.result as AviationArticle[]) || [];
        const bytes = new Blob([JSON.stringify(articles), JSON.stringify(bookmarks)]).size;
        resolve({
          cachedArticleCount: articles.length,
          bookmarkedCount: bookmarks.length,
          lastSyncAt: (lastSyncReq.result as {value?: string} | undefined)?.value || null,
          estimatedKb: Math.max(1, Math.round(bytes / 1024)),
          imagesCached: Boolean((imagesReq.result as {value?: boolean} | undefined)?.value),
        });
      };
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return stats;
  } catch {
    return {
      cachedArticleCount: 0,
      bookmarkedCount: 0,
      lastSyncAt: null,
      estimatedKb: 0,
      imagesCached: false,
    };
  }
}
