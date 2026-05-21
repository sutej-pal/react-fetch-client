# Local batch server

Runs a minimal `POST /batch` API for the Request batching demo.

## Start

```bash
# Terminal 1 — from react-axios-client/
npm run batch-server

# Terminal 2
npm run dev
```

Server: `http://localhost:3001`  
Vite proxies `/api` → port 3001 (see `vite.config.ts`).

## Endpoints

| Method | Path     | Description                                      |
|--------|----------|--------------------------------------------------|
| POST   | `/batch` | Body: `BatchPayloadItem[]` → `BatchResultItem[]` |
| GET    | `/health`| `{ ok: true }`                                   |

## Expected demo behavior

8 parallel `batchedFetch` calls with `maxBatchSize: 5` and `batchDelay: 100`:

- **Network:** 2 × `POST /api/batch` (proxied to localhost:3001)
- **Server log:** first line with 5 URLs, ~100ms later second line with 3 URLs
