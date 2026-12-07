const events = new Set(['overview', 'features', 'download', 'app_store', 'google_play', 'microsoft_store']);
const sources = new Set(['demand_gen', 'other']);
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/collect' && request.method === 'POST') {
      const origin = request.headers.get('Origin');
      if (origin !== env.WEBSITE_ORIGIN) return new Response(null, { status: 403 });
      const cors = { 'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store' };
      const reader = request.body?.getReader();
      if (!reader) return new Response(null, { status: 400, headers: cors });
      const payload = new Uint8Array(256);
      let size = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (size + value.length > payload.length) {
            await reader.cancel();
            return new Response(null, { status: 413, headers: cors });
          }
          payload.set(value, size);
          size += value.length;
        }
        const { event, source } = JSON.parse(new TextDecoder().decode(payload.subarray(0, size)));
        if (!events.has(event) || !sources.has(source)) return new Response(null, { status: 400, headers: cors });
        await env.DB.prepare(
          'INSERT INTO traffic_counts (day, source, event, count) VALUES (?, ?, ?, 1) ' +
          'ON CONFLICT(day, source, event) DO UPDATE SET count = count + 1'
        ).bind(dateFormat.format(new Date()), source, event).run();
        return new Response(null, { status: 204, headers: cors });
      } catch (error) {
        if (error instanceof SyntaxError || error instanceof TypeError) {
          return new Response(null, { status: 400, headers: cors });
        }
        throw error;
      }
    }

    const report = url.pathname === '/report' || url.pathname === '/report/data';
    if (!report || request.method !== 'GET') return new Response(null, { status: 404 });
    const demo = env.LOCAL_DEMO === true;
    const authorized = env.REPORT_PASSWORD &&
      request.headers.get('Authorization') === 'Basic ' + btoa('report:' + env.REPORT_PASSWORD);
    if (!demo && !authorized) {
      return new Response('Přehled je soukromý.', {
        status: 401,
        headers: { 'WWW-Authenticate': 'Basic realm="byBartonek report"', 'Cache-Control': 'no-store' }
      });
    }

    if (url.pathname === '/report') {
      const asset = await env.ASSETS.fetch(new Request(new URL('/report.html', url)));
      const headers = new Headers(asset.headers);
      headers.set('Cache-Control', 'no-store');
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(asset.body, { status: asset.status, headers });
    }

    const days = url.searchParams.get('days') === '30' ? 30 : 7;
    const source = url.searchParams.get('source');
    const filter = sources.has(source) ? source : null;
    const end = dateFormat.format(new Date());
    const first = new Date(end + 'T00:00:00Z');
    first.setUTCDate(first.getUTCDate() - days + 1);
    const start = first.toISOString().slice(0, 10);
    const { results } = await env.DB.prepare(
      'SELECT day, event, SUM(count) AS count FROM traffic_counts ' +
      'WHERE day BETWEEN ?1 AND ?2 AND (?3 IS NULL OR source = ?3) GROUP BY day, event ORDER BY day'
    ).bind(start, end, filter).all();
    return Response.json({ days, start, end, demo, websiteOrigin: env.WEBSITE_ORIGIN, rows: results }, {
      headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
    });
  }
};
