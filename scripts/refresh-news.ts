import fs from 'fs';
import path from 'path';
import {escapeXml, getAggregatedFeed} from '../src/server/feedAggregator.ts';

const rootDir = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(rootDir, 'public', 'data');
const jsonPath = path.join(dataDir, 'news.json');
const xmlPath = path.join(dataDir, 'feed.xml');
const siteUrl = 'https://powerforcemotiondrive-pixel.github.io/GSEA_flightwire/';

async function main(): Promise<void> {
  fs.mkdirSync(dataDir, {recursive: true});

  const feed = await getAggregatedFeed(true);
  fs.writeFileSync(jsonPath, JSON.stringify(feed, null, 2), 'utf8');

  const itemsXml = feed.articles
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
  console.log(
    `FlightWire static feeds updated: ${feed.articles.length} articles (${feed.liveSourceCount} live wires) -> public/data/news.json & public/data/feed.xml`
  );
}

main().catch((err) => {
  console.error('Failed to refresh static aviation news:', err);
  process.exit(1);
});
