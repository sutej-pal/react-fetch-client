/**
 * Local batch API for testing react-fetch-client batching.
 *
 *   npm run batch-server
 *
 * Listens on http://localhost:3100
 * Vite proxies /api → this server (see vite.config.ts).
 */
import http from 'node:http';

const PORT = Number(process.env.BATCH_SERVER_PORT) || 3100;

/** @type {Record<string, { id: number; title: string }>} */
const posts = Object.fromEntries(
  Array.from({ length: 20 }, (_, i) => {
    const id = i + 1;
    return [String(id), { id, title: `Demo post ${id}` }];
  })
);

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : null);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function matchPostId(pathname) {
  const m = pathname.match(/^\/posts\/(\d+)$/);
  return m ? m[1] : null;
}

/**
 * @param {{ id: string; method: string; url: string }} item
 */
function executeBatchItem(item) {
  const method = (item.method ?? 'GET').toUpperCase();
  const path = item.url?.split('?')[0] ?? '';

  if (method === 'GET') {
    const postId = matchPostId(path);
    if (postId && posts[postId]) {
      return { id: item.id, status: 200, data: posts[postId] };
    }
  }

  return {
    id: item.id,
    status: 404,
    error: `Unknown route ${method} ${path}`,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const { pathname } = url;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { ok: true, service: 'batch-demo-server' });
    return;
  }

  if (req.method === 'POST' && pathname === '/batch') {
    try {
      const body = await readBody(req);
      if (!Array.isArray(body)) {
        sendJson(res, 400, { error: 'Body must be an array of batch items' });
        return;
      }

      const urls = body.map((item) => item.url);
      console.log(
        `[batch-server] POST /batch — ${body.length} item(s):`,
        urls.join(', ')
      );

      const results = body.map((item) => executeBatchItem(item));
      sendJson(res, 200, results);
    } catch (err) {
      sendJson(res, 400, {
        error: err instanceof Error ? err.message : 'Invalid JSON body',
      });
    }
    return;
  }

  sendJson(res, 404, { error: `Not found ${req.method} ${pathname}` });
});

server.listen(PORT, () => {
  console.log(`Batch demo server: http://localhost:${PORT}`);
  console.log(`  POST /batch  — batch endpoint (BatchPayloadItem[] → BatchResultItem[])`);
  console.log(`  GET  /health — readiness check`);
  console.log(`Vite dev proxy: /api → http://localhost:${PORT}`);
});
