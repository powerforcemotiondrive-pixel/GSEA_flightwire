import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import {escapeXml, filterArticles, getAggregatedFeed} from './src/server/feedAggregator.ts';
import {buildPlatformZipBuffer} from './src/server/zipExport.ts';
import type {AviationArticle} from './src/types/aviation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Active SSE alert subscribers
const sseClients = new Set<express.Response>();

function broadcastAlert(article: AviationArticle, isTest = false) {
  const payload = JSON.stringify({
    id: `${article.id}-${Date.now()}`,
    article,
    receivedAt: new Date().toISOString(),
    isTest,
  });
  for (const client of sseClients) {
    try {
      client.write(`event: alert\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getQueryString(value: unknown, maxLen = 120): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '32kb'}));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok', service: 'flightwire', time: new Date().toISOString()});
  });

  // Safe source archive download (allowlisted project files, excludes secrets/node_modules/dist)
  app.get('/api/download-source.zip', (_req, res) => {
    try {
      const zipBuffer = buildPlatformZipBuffer(__dirname);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="flightwire-platform.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).type('text/plain').send('Unable to package platform archive.');
    }
  });

  // Main aggregated aviation news API
  app.get('/api/news', async (req, res) => {
    try {
      const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const feed = await getAggregatedFeed(refresh, (newBreaking) => {
        newBreaking.slice(0, 3).forEach((item) => broadcastAlert(item, false));
      });

      const filtered = filterArticles(feed.articles, {
        aircraft: getQueryString(req.query.aircraft, 40),
        category: getQueryString(req.query.category, 30),
        severity: getQueryString(req.query.severity, 20),
        region: getQueryString(req.query.region, 30),
        q: getQueryString(req.query.q, 100),
        limit: Number(req.query.limit) || 48,
      });

      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json({
        ...feed,
        articles: filtered,
      });
    } catch (err) {
      console.error('Failed to aggregate aviation news:', err);
      res.status(500).json({error: 'Unable to load aviation news feed.'});
    }
  });

  // JSON Feed v1.1 endpoint for Moodle custom aggregators & LTI blocks
  app.get('/api/feed.json', async (req, res) => {
    try {
      const feed = await getAggregatedFeed(false);
      const filtered = filterArticles(feed.articles, {
        aircraft: getQueryString(req.query.aircraft, 40),
        category: getQueryString(req.query.category, 30),
        severity: getQueryString(req.query.severity, 20),
        region: getQueryString(req.query.region, 30),
        limit: Number(req.query.limit) || 20,
      });

      const origin = `${req.protocol}://${req.get('host')}`;
      res.setHeader('Content-Type', 'application/feed+json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json({
        version: 'https://jsonfeed.org/version/1.1',
        title: 'FlightWire Aviation Intelligence Feed',
        home_page_url: origin,
        feed_url: `${origin}${req.originalUrl}`,
        description:
          'Filtered commercial aviation news, aircraft model briefings, and global safety incident updates.',
        items: filtered.map((item) => ({
          id: item.id,
          url: item.url,
          title: item.title,
          content_text: item.fullBrief,
          summary: item.summary,
          date_published: item.publishedAt,
          tags: [item.category, item.severity, ...item.aircraftModels],
          authors: [{name: item.source}],
        })),
      });
    } catch {
      res.status(500).json({error: 'Unable to generate JSON feed.'});
    }
  });

  // Valid RSS 2.0 XML endpoint directly compatible with Moodle's built-in Remote RSS Feeds block
  app.get('/api/feed.xml', async (req, res) => {
    try {
      const feed = await getAggregatedFeed(false);
      const aircraft = getQueryString(req.query.aircraft, 40);
      const category = getQueryString(req.query.category, 30);
      const severity = getQueryString(req.query.severity, 20);
      const filtered = filterArticles(feed.articles, {
        aircraft,
        category,
        severity,
        limit: Number(req.query.limit) || 20,
      });

      const origin = `${req.protocol}://${req.get('host')}`;
      const scopeLabel = [aircraft && aircraft !== 'All' ? aircraft : null, category && category !== 'all' ? category : null]
        .filter(Boolean)
        .join(' / ');
      const channelTitle = scopeLabel ? `FlightWire — ${scopeLabel}` : 'FlightWire Global Aviation Feed';

      const itemsXml = filtered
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

      const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(channelTitle)}</title>
    <link>${escapeXml(origin)}</link>
    <description>Real-time commercial aviation news, aircraft program updates, and global safety incident dispatches formatted for Moodle Remote RSS Feeds.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.send(rss);
    } catch {
      res.status(500).type('text/plain').send('Unable to generate RSS XML feed.');
    }
  });

  // Real-time Server-Sent Events stream for breaking aviation safety & industry alerts
  app.get('/api/alerts/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({connectedAt: new Date().toISOString()})}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Dispatch a real-time test safety alert across the SSE stream so users can verify browser push notifications
  app.post('/api/alerts/dispatch-test', async (req, res) => {
    const requestedAircraft = getQueryString(req.body?.aircraft, 40) || 'Boeing 787';
    const feed = await getAggregatedFeed(false);
    const matching =
      feed.articles.find(
        (a) =>
          (a.severity === 'accident' || a.severity === 'serious' || a.severity === 'incident') &&
          (requestedAircraft === 'All' || a.aircraftModels.includes(requestedAircraft))
      ) ||
      feed.articles.find((a) => a.isBreaking) ||
      feed.articles[0];

    const alertArticle: AviationArticle = matching
      ? {
          ...matching,
          publishedAt: new Date().toISOString(),
        }
      : {
          id: `alert-${Date.now()}`,
          title: `Safety Bulletin: Priority Diversion Reported Involving ${requestedAircraft} Over North Atlantic`,
          summary:
            'Crew requested priority vectors following avionics bus caution; safe landing confirmed with emergency equipment standing by.',
          fullBrief:
            'Flight crew declared priority status and diverted to the nearest suitable alternate aerodrome following an electrical bus anomaly. Aircraft landed without incident and taxied under its own power.',
          url: 'https://aviation-safety.net/',
          source: 'FlightWire Global Alert Desk',
          publishedAt: new Date().toISOString(),
          category: 'incidents',
          severity: 'serious',
          aircraftModels: [requestedAircraft === 'All' ? 'Boeing 787' : requestedAircraft],
          airline: null,
          region: 'Europe',
          icaoCode: 'BIKF',
          flightNumber: 'FW701',
          isBreaking: true,
          isLiveSource: false,
          readTimeMinutes: 2,
          imageSlot: 'cockpit',
        };

    broadcastAlert(alertArticle, true);
    res.json({dispatched: true, article: alertArticle});
  });

  // Background poll every 5 minutes to push genuinely new breaking dispatches over SSE
  const bgPoll = setInterval(() => {
    if (sseClients.size > 0) {
      getAggregatedFeed(true, (newBreaking) => {
        newBreaking.slice(0, 2).forEach((item) => broadcastAlert(item, false));
      }).catch(() => {});
    }
  }, 5 * 60 * 1000);
  bgPoll.unref();

  if (!isProduction) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(async (req, res, next) => {
      if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html')) {
        try {
          const template = fs.readFileSync(path.resolve(__dirname, 'app.html'), 'utf8');
          const html = await vite.transformIndexHtml(req.originalUrl, template);
          res.status(200).set({'Content-Type': 'text/html'}).end(html);
          return;
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
          next(err);
          return;
        }
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FlightWire server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
