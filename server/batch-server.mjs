/**

 * Local batch API for testing react-fetch-client batching and HTTP errors.

 *

 *   npm run batch-server

 *

 * Listens on http://localhost:3100

 * Vite proxies /api → this server (see vite.config.ts).

 */

import http from 'node:http';



const PORT = Number(process.env.BATCH_SERVER_PORT) || 3100;

const MAX_SIMULATED_DELAY_MS = 30_000;



/** Common statuses for manual / scripted testing */

const DOCUMENTED_ERROR_STATUSES = [

  400, 401, 403, 404, 408, 409, 422, 429, 500, 502, 503, 504,

];



/** @type {Record<string, { id: number; title: string }>} */

const posts = Object.fromEntries(

  Array.from({ length: 20 }, (_, i) => {

    const id = i + 1;

    return [String(id), { id, title: `Demo post ${id}` }];

  })

);



function sleep(ms) {

  return new Promise((resolve) => setTimeout(resolve, ms));

}



function sendJson(res, status, body) {

  const payload = JSON.stringify(body);

  res.writeHead(status, {

    'Content-Type': 'application/json',

    'Content-Length': Buffer.byteLength(payload),

    'Access-Control-Allow-Origin': '*',

    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',

    'Access-Control-Allow-Headers': 'Content-Type, X-Simulate-Status, X-File-Name',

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



function isHttpErrorStatus(status) {

  return Number.isInteger(status) && status >= 400 && status <= 599;

}



/**

 * @param {string} pathname

 * @returns {number | null}

 */

function parseErrorStatusPath(pathname) {

  const m = pathname.match(/^\/error\/(\d{3})$/);

  if (!m) return null;

  const status = Number.parseInt(m[1], 10);

  return isHttpErrorStatus(status) ? status : null;

}



/**

 * @param {URLSearchParams} searchParams

 */

function parseDelayMs(searchParams) {

  const raw = searchParams.get('delay');

  if (raw == null || raw === '') return 0;

  const ms = Number.parseInt(raw, 10);

  if (!Number.isFinite(ms) || ms < 0) return 0;

  return Math.min(ms, MAX_SIMULATED_DELAY_MS);

}



/**

 * @param {number} status

 * @param {string} [detail]

 */

function simulatedErrorBody(status, detail) {

  const standard = http.STATUS_CODES[status] ?? 'Error';

  return {

    simulated: true,

    status,

    error: detail ?? `Simulated HTTP ${status} (${standard})`,

    code: `ERR_HTTP_${status}`,

  };

}



/**

 * @param {import('node:http').ServerResponse} res

 * @param {number} status

 * @param {string} [detail]

 */

function sendSimulatedError(res, status, detail) {

  sendJson(res, status, simulatedErrorBody(status, detail));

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



  const errorStatus = parseErrorStatusPath(path);

  if (errorStatus != null) {

    return {

      id: item.id,

      status: errorStatus,

      error: simulatedErrorBody(errorStatus).error,

      data: simulatedErrorBody(errorStatus),

    };

  }



  if (method === 'GET') {

    const postId = matchPostId(path);

    if (postId && posts[postId]) {

      return { id: item.id, status: 200, data: posts[postId] };

    }

    if (postId) {

      const asStatus = Number.parseInt(postId, 10);

      if (isHttpErrorStatus(asStatus)) {

        return {

          id: item.id,

          status: asStatus,

          error: simulatedErrorBody(asStatus).error,

          data: simulatedErrorBody(asStatus),

        };

      }

    }

  }



  return {

    id: item.id,

    status: 404,

    error: `Unknown route ${method} ${path}`,

  };

}



/**

 * Whole-batch HTTP failure (transport-level), not per-item results.

 * @param {import('node:http').IncomingMessage} req

 * @param {URL} url

 */

function parseBatchSimulateStatus(req, url) {

  const header = req.headers['x-simulate-status'];

  if (header != null) {

    const fromHeader = Number.parseInt(String(header), 10);

    if (isHttpErrorStatus(fromHeader)) return fromHeader;

  }

  const fromQuery = url.searchParams.get('simulate');

  if (fromQuery != null) {

    const n = Number.parseInt(fromQuery, 10);

    if (isHttpErrorStatus(n)) return n;

  }

  return null;

}

/**
 * Consume request body with optional per-chunk delay so upload progress is visible in the UI.
 * @param {import('node:http').IncomingMessage} req
 * @param {number} throttleMs
 */
function consumeRequestBody(req, throttleMs = 0) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => {
      chunks.push(chunk);
      if (throttleMs > 0) {
        req.pause();
        setTimeout(() => req.resume(), throttleMs);
      }
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  const { pathname } = url;



  if (req.method === 'OPTIONS') {

    res.writeHead(204, {

      'Access-Control-Allow-Origin': '*',

      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',

      'Access-Control-Allow-Headers': 'Content-Type, X-Simulate-Status, X-File-Name',

    });

    res.end();

    return;

  }



  const delayMs = parseDelayMs(url.searchParams);

  if (delayMs > 0) await sleep(delayMs);



  if (req.method === 'GET' && pathname === '/health') {

    sendJson(res, 200, { ok: true, service: 'batch-demo-server' });

    return;

  }



  if (req.method === 'GET' && pathname === '/errors') {

    sendJson(res, 200, {

      service: 'batch-demo-server',

      documentedStatuses: DOCUMENTED_ERROR_STATUSES,

      routes: {

        direct: 'GET|POST|PUT|PATCH|DELETE /error/:status — returns that HTTP status (via /api proxy)',

        batchItem: 'Include { method, url: "/error/:status" } in POST /batch body',

        batchPostId: 'GET /posts/:status in batch when :status is 400–599 (e.g. /posts/500)',

        batchTransport:

          'POST /batch?simulate=:status or header X-Simulate-Status — fails entire batch HTTP call',

      },

      examples: [

        'GET /api/error/404',

        'GET /api/error/503?delay=2000',

        'POST /api/batch?simulate=503',

      ],

    });

    return;

  }



  const errorStatus = parseErrorStatusPath(pathname);

  if (errorStatus != null) {

    sendSimulatedError(res, errorStatus);

    return;

  }



  if (req.method === 'POST' && pathname === '/upload') {
    try {
      const throttleMs = parseDelayMs(url.searchParams) || 15;
      const body = await consumeRequestBody(req, throttleMs);
      const expected = Number.parseInt(String(req.headers['content-length'] ?? ''), 10);
      console.log(
        `[batch-server] POST /upload — ${body.length} bytes (throttle ${throttleMs}ms/chunk)`
      );
      sendJson(res, 200, {
        ok: true,
        bytes: body.length,
        expectedBytes: Number.isFinite(expected) ? expected : undefined,
        fileName: req.headers['x-file-name'] ?? null,
        message: 'Upload received',
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Upload failed',
      });
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/batch') {

    const simulateStatus = parseBatchSimulateStatus(req, url);

    if (simulateStatus != null) {

      console.log(`[batch-server] POST /batch — simulated transport ${simulateStatus}`);

      sendSimulatedError(

        res,

        simulateStatus,

        `Simulated batch transport failure (${simulateStatus})`

      );

      return;

    }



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



  if (req.method === 'GET') {

    const postId = matchPostId(pathname);

    if (postId && posts[postId]) {

      sendJson(res, 200, posts[postId]);

      return;

    }

    if (postId) {

      const asStatus = Number.parseInt(postId, 10);

      if (isHttpErrorStatus(asStatus)) {

        sendSimulatedError(res, asStatus);

        return;

      }

    }

  }



  sendJson(res, 404, { error: `Not found ${req.method} ${pathname}` });

});



server.listen(PORT, () => {

  console.log(`Batch demo server: http://localhost:${PORT}`);

  console.log(`  GET  /health        — readiness check`);

  console.log(`  GET  /errors        — error simulation docs`);

  console.log(`  GET  /posts/:id     — demo posts 1–20, or /posts/404…599 for errors`);

  console.log(`  */error/:status     — direct HTTP error (400–599), ?delay=ms optional`);

  console.log(`  POST /batch         — batch items; sub-routes /error/:status or /posts/:code`);

  console.log(`  POST /batch?simulate=503  — fail whole batch HTTP call (transport)`);

  console.log(`  POST /upload?delay=15     — multipart upload (throttled; use onUploadProgress)`);

  console.log(`Vite dev proxy: /api → http://localhost:${PORT}`);

});

