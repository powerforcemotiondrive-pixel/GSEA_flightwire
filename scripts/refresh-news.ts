import fs from 'fs';
import path from 'path';
import {escapeXml, getAggregatedFeed} from '../src/server/feedAggregator.ts';

const rootDir = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(rootDir, 'public', 'data');
const jsonPath = path.join(dataDir, 'news.json');
const fallbackJsPath = path.join(dataDir, 'news-fallback.js');
const xmlPath = path.join(dataDir, 'feed.xml');
const siteUrl = 'https://powerforcemotiondrive-pixel.github.io/GSEA_flightwire/';

async function main(): Promise<void> {
  fs.mkdirSync(dataDir, {recursive: true});

  const feed = await getAggregatedFeed(true);
  let effectiveFeed = feed;

  if (feed.liveSourceCount === 0 && fs.existsSync(jsonPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (existing && typeof existing.liveSourceCount === 'number' && existing.liveSourceCount > 0 && Array.isArray(existing.articles) && existing.articles.length > 0) {
        effectiveFeed = existing;
        console.warn('No live feeds reachable; keeping existing live news.json snapshot.');
      }
    } catch {
      // ignore invalid existing snapshot
    }
  }

  if (effectiveFeed === feed) {
    fs.writeFileSync(jsonPath, JSON.stringify(effectiveFeed, null, 2), 'utf8');

    const itemsXml = effectiveFeed.articles
      .slice(0, 30)
      .map((item) => {
        const pubDate = new Date(item.publishedAt).toUTCString();
        const categoriesXml = [item.category, ...item.aircraftModels]
          .map((c) => `<category>${escapeXml(c)}</category>`)
          .join('');
        return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.url)}</link>
      <guid isPermaLink="false">${escapeXml(item.id)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(item.summary)}</description>
      ${categoriesXml}
    </item>`;
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>FlightWire Global Aviation Feed</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Commercial aviation news, aircraft program updates, and global safety incident dispatches for ENAC GSEA students.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

    fs.writeFileSync(xmlPath, rssXml, 'utf8');
  }

  const serializedFallback = JSON.stringify(effectiveFeed).replace(/<\/script/gi, '<\\/script');
  fs.writeFileSync(fallbackJsPath, `window.__FLIGHTWIRE_DATA__ = ${serializedFallback};\n`, 'utf8');

  console.log(
    `FlightWire static feeds updated: ${effectiveFeed.articles.length} articles (${effectiveFeed.liveSourceCount} live wires) -> public/data/news.json, public/data/news-fallback.js & public/data/feed.xml`
  );
}

main().catch((err) => {
  console.error('Failed to refresh static aviation news:', err);
  process.exit(1);
});
