import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/[\\/]$/, '');
const db = new DatabaseSync(':memory:');
db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
const events = ['overview', 'features', 'download', 'app_store', 'google_play', 'microsoft_store'];
const insert = db.prepare('INSERT INTO traffic_counts VALUES (?, ?, ?, ?)');
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format();
if (!process.argv.includes('--empty')) {
  for (let offset = 0; offset < 30; offset += 1) {
    const date = new Date(today + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() - offset);
    for (const [source, scale] of [['demand_gen', 2], ['other', 3]]) {
      for (const [index, event] of events.entries()) {
        const variation = (offset * (index + 3) + scale * 5 + offset ** 2) % 13 + 3;
        const count = Math.floor(variation * scale / (index + 1));
        insert.run(date.toISOString().slice(0, 10), source, event, count);
      }
    }
  }
}

const mime = { '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.html': 'text/html; charset=utf-8' };
const server = createServer(async (req, res) => {
  const origin = 'http://127.0.0.1:' + server.address().port;
  const url = new URL(req.url, origin);
  try {
    if (url.pathname === '/collect' || url.pathname.startsWith('/report')) {
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(req.method === 'POST' ? { body: req, duplex: 'half' } : {})
      });
      const response = await worker.fetch(request, {
        WEBSITE_ORIGIN: origin,
        LOCAL_DEMO: true,
        ASSETS: { fetch: async () => new Response(await readFile(new URL('./assets/report.html', import.meta.url)), {
          headers: { 'Content-Type': mime['.html'] }
        }) },
        DB: { prepare: (sql) => ({ bind: (...args) => ({
          run: async () => db.prepare(sql).run(...args),
          all: async () => ({ results: db.prepare(sql).all(...args) })
        }) }) }
      });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }

    const filename = resolve(root, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!filename.startsWith(root + sep) || filename.startsWith(resolve(root, '_traffic') + sep)) {
      res.writeHead(404).end();
      return;
    }
    const extension = extname(filename);
    let body = await readFile(filename);
    if (['/jb-drill/', '/jb-drill/download/'].includes(url.pathname)) {
      body = body.toString().replace(/data-traffic-endpoint="[^"]*"/, 'data-traffic-endpoint="/collect"');
    }
    res.writeHead(200, { 'Content-Type': mime[extension] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(Number(process.env.JBD_TRAFFIC_DEMO_PORT || 0), '127.0.0.1', () => {
  console.log('http://127.0.0.1:' + server.address().port + '/report');
});
