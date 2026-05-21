# react-fetch-client Demo App

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase Hosting](https://img.shields.io/badge/Deploy-Firebase-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/docs/hosting)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Interactive documentation and playground** for [`react-fetch-client`](../react-fech-client) — a React data-fetching library built on the Fetch API. Explore clients, hooks, caching strategies, cache policies, and request cancellation in a polished single-page app suitable for open-source discovery, portfolio review, and developer onboarding.

---

## Overview

Modern React apps need predictable HTTP behavior: shared configuration, hook-based data access, cache control, and safe cancellation. **react-fetch-client** provides that toolkit; **this repository** demonstrates it with real APIs (JSONPlaceholder, PokéAPI) and measurable UI feedback (timing badges, cache vs network labels, raw JSON inspectors).

| Focus | What you get in this demo                                                     |
| --- |-------------------------------------------------------------------------------|
| **Client factory** | One `createFetchClient` per API; hooks generated via `createFetchHooks`       |
| **Caching** | `memory`, `sessionStorage`, `localStorage`, IndexedDB adapters side by side     |
| **Policies & TTL** | Per-route `CachePolicy`, wildcard `cachePolicies`, hook-level overrides       |
| **Request control** | `AbortController` integration with cancel vs abort semantics                  |
| **DX** | Hash deep links, scroll-spy navigation, light/dark theme, inline code samples |

The demo is **not** the library itself. Library source, API design, and package publishing live in the sibling repo [`../react-fech-client`](../react-fech-client).

---

## Demo

<!-- Replace with your deployed URL when available -->
**Live demo:** `https://your-demo-url.web.app` _(Firebase Hosting — project `react-fetch-client`)_

**Local:** `npm run dev` → typically [http://localhost:5173](http://localhost:5173)

---

## Features

### Shipped in the main navigation

| Section | Highlights |
| --- | --- |
| **Basic configuration** | Minimal `createFetchClient` + `createFetchHooks` setup with copy-paste source |
| **Multiple `useGet`** | Independent hooks for posts and users; `deps` control refetch; per-request metrics |
| **Basic usage (`useGet`)** | Live PokéAPI search, random name fill, sprite loading states, cache/network badges |
| **Caching strategies** | Accordion comparing memory, session, local, and IndexedDB with TTL and clear-cache |
| **Cache policies** | Runtime policy picker (`CacheFirst`, `NetworkFirst`, etc.), storage adapter swap, TTL override |
| **Abort & cancel** | 3s artificial delay; **Cancel** (stop, keep data) vs **Abort** (stop, clear state) |

### Advanced (implemented in codebase; wiring in progress)

These components exist under `src/components/` and are referenced in **Coming soon**, but are not yet mounted in `App.tsx`:

- **`BatchDemo`** — `createBatchedFetch` with configurable `maxBatchSize`, `batchDelay`, deduplication; local batch API via Vite proxy
- **`MutationDemo`** — `usePost` / `useDelete` against JSONPlaceholder
- **`OfflineDemo`** — IndexedDB-backed offline queue, online/offline simulation, replay subscription
- **`GraphQLDemo`** — GraphQL batching showcase

### Developer experience

- **Hash routing** — URLs like `#caching` deep-link to sections; scroll position synced with sidebar
- **Scroll spy** — Active section highlighting via `react-scrollspy-navigation`
- **Theme system** — Light/dark mode with CSS variables and `localStorage` persistence
- **Toasts** — Sonner notifications aligned with theme
- **Responsive layout** — Mobile drawer navigation with focus-friendly controls

---

## Screenshots / Preview

| Preview | Description |
| --- | --- |
| ![App overview](./docs/images/demo-overview.png) | Full-page layout with sidebar and feature sections |
| ![Caching demo](./docs/images/demo-caching.png) | Side-by-side cache strategy comparison |
| ![Cache policies](./docs/images/demo-cache-policies.png) | Policy and TTL controls with live metrics |

_Add screenshots under `docs/images/` (paths above are placeholders). A short GIF of cache hit vs network refetch works well for portfolio review._

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **UI** | React 18, TypeScript |
| **Build** | Vite 5, `@vitejs/plugin-react` |
| **Styling** | Tailwind CSS 3, CSS theme variables (`data-theme`) |
| **Data fetching** | [`react-fetch-client`](../react-fech-client) (local `file:` dependency) |
| **Icons** | lucide-react |
| **Notifications** | sonner |
| **Navigation** | react-scrollspy-navigation, custom hash scroll hooks |
| **Deploy** | Firebase Hosting (`dist/`, SPA rewrites) |
| **Local API** | Node `http` batch server (`server/batch-server.mjs`) |

---

## Installation

### Prerequisites

- **Node.js** 18+ (20+ recommended)
- **npm** 9+
- Sibling library checkout:

```text
pw/
├── react-fech-client/    # react-fetch-client library (required)
└── react-axios-client/   # this demo app
```

### Clone and install

```bash
git clone <your-repo-url>
cd react-axios-client
npm install
```

`postinstall` builds the linked library (`npm run build --prefix ../react-fech-client`). After library changes, rebuild the package or reinstall here so the demo picks up updates.

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `FIREBASE_TOKEN` | For deploy | — | CI token from `npx firebase-tools login:ci` |
| `FIREBASE_PROJECT` | No | `react-fetch-client` | Firebase project ID override |
| `BATCH_SERVER_PORT` | No | `3100` | Port for `npm run batch-server` |

Create a `.env` file in the project root (gitignored):

```env
# Firebase deploy (scripts/deploy-firebase.mjs)
FIREBASE_TOKEN=

# Optional overrides
# FIREBASE_PROJECT=react-fetch-client
# BATCH_SERVER_PORT=3100
```

Deploy also reads `.env.local` if present.

---

## Running the Project

### Development

```bash
# Terminal 1 — demo app (HMR)
npm run dev

# Terminal 2 — optional, for batch demos
npm run batch-server
```

Open the URL Vite prints (default `http://localhost:5173`). Vite proxies `/api` → `http://localhost:3100` for the batch server.

### Production build

```bash
npm run build
```

Runs TypeScript (`tsc --noEmit`) then `vite build` → output in `dist/`.

### Preview production build locally

```bash
npm run build
npx vite preview
```

---

## Available Scripts

| Script | Command | Description |
| --- | --- | --- |
| **dev** | `npm run dev` | Start Vite dev server |
| **start** | `npm start` | Alias for `dev` |
| **build** | `npm run build` | Typecheck + production bundle |
| **build:hosting** | `npm run build:hosting` | Vite build only (used by deploy script) |
| **batch-server** | `npm run batch-server` | Local POST `/batch` API for batching demos |
| **lint** | `npm run lint` | ESLint on `src/**/*.{ts,tsx}` |
| **deploy:firebase** | `npm run deploy:firebase` | Build + deploy `dist/` to Firebase Hosting |
| **postinstall** | _(automatic)_ | Builds `../react-fech-client` |

---

## Project Structure

```text
react-axios-client/
├── public/                 # Static assets
├── scripts/
│   └── deploy-firebase.mjs # Build + firebase deploy with token from .env
├── server/
│   └── batch-server.mjs    # Local batch API (port 3100)
├── src/
│   ├── api.ts              # Shared clients, hooks, batch/offline wiring
│   ├── App.tsx             # Section layout and demo composition
│   ├── ThemeContext.tsx    # Light/dark theme provider
│   ├── theme.ts            # Theme tokens and storage key
│   ├── scrollNavigation.ts # Hash scroll offsets and helpers
│   ├── hooks/              # useHashSectionScroll, useScrollHashSync
│   ├── components/         # Demo sections (FeatureCard-based UI)
│   │   └── CacheDemo/      # Multi-strategy caching accordion
│   ├── cache/              # Local cache adapter implementations + tests
│   ├── utils/              # cachePolicy, deduplication, retry, formatFetchTime
│   ├── constants/          # Demo data (e.g. Pokémon names)
│   └── __tests__/          # Vitest unit tests
├── firebase.json           # Hosting: dist, SPA rewrites
├── .firebaserc             # Firebase project mapping
├── vite.config.ts          # React plugin + /api proxy
├── tailwind.config.js      # Design tokens (primary, theme CSS vars)
└── package.json
```

| Path | Role |
| --- | --- |
| **`src/api.ts`** | Single source of truth for demo clients—avoid duplicating `createFetchClient` in components |
| **`src/components/`** | One file per feature; reuse `Common.tsx` (`FeatureCard`, `DataItem`, `RawResponse`) |
| **`src/cache/`** | Standalone cache adapters and tests (library factories are used in `api.ts` for live demos) |
| **`server/`** | Deterministic batch endpoint for `BatchDemo` |

---

## Architecture / Technical Details

### High-level layout

```mermaid
flowchart TB
  subgraph UI["Demo UI (React)"]
    App[App.tsx]
    Sections[Demo sections]
    Sidebar[Sidebar + hash nav]
  end

  subgraph Wiring["src/api.ts"]
    Clients[createFetchClient instances]
    Hooks[createFetchHooks]
    Batch[createBatchedFetch]
  end

  subgraph Lib["react-fetch-client"]
    Pipeline[Request pipeline]
    CacheLayer[Cache adapters & policies]
    OfflineQ[Offline queue]
  end

  subgraph External["APIs"]
    JSP[JSONPlaceholder]
    Poke[PokéAPI]
    BatchSrv[Local batch server :3100]
  end

  App --> Sections
  Sections --> Hooks
  Hooks --> Clients
  Clients --> Pipeline
  Pipeline --> CacheLayer
  Pipeline --> JSP
  Pipeline --> Poke
  Batch --> BatchSrv
  OfflineQ --> JSP
```

### Design decisions

1. **Centralized clients** — Each external API gets one client in `api.ts`; sections import only the hooks they need (`usePokeGet`, `usePlaceholderGet`, etc.).
2. **Section-driven SPA** — No React Router; hash + scroll-spy keeps the demo deployable as static hosting with shareable URLs.
3. **Composable demo shell** — `FeatureCard` wraps title, description, optional inline docs (`<pre><code>`), and interactive children for consistent portfolio presentation.
4. **Observable fetches** — `responseTimeInMillis` and cache hits (`0ms` + cached badge) make policy behavior visible without opening DevTools.
5. **Abort demo client** — A thin wrapper delays `instance.request` by 3s so cancel/abort UX is reproducible.

### State management

- **Server/async state** — `react-fetch-client` hooks (`useGet`, mutations where used)
- **UI state** — Local `useState` per section (inputs, accordion expansion, batch config)
- **Theme** — React Context + `document.documentElement.dataset.theme`

---

## API / Networking

| Concern | Implementation in this demo |
| --- | --- |
| **HTTP client** | `createFetchClient` with `baseURL`, default headers, optional offline config |
| **Hooks** | `createFetchHooks` → `useGet`, `usePost`, `useDelete` |
| **Request lifecycle** | `loading` / `data` / `error` / `refetch` / `abort` on `useGet` |
| **Caching** | Library adapters: memory, session, local, IndexedDB; hook options `cache`, `cacheTTL`, `cacheAdapter` |
| **Cache policies** | `CachePolicy` enum; client `cachePolicies` / `cacheTTLs` wildcards; per-hook overrides in `CachePolicyDemo` |
| **Abort** | `AbortSignal` on config; `abort({ clear: true \| false })` in `AbortDemo` |
| **Batching** | `createBatchedFetch` → `POST /batch` on proxied local server; dedupe + delay tuning in `BatchDemo` |
| **Offline** | Client configured with IndexedDB queue (`demo-offline-queue`); `OfflineDemo` subscribes to queue/replay |
| **Deduplication** | Batch demo toggles `deduplicate`; utility module `src/utils/deduplication.ts` |
| **Retries** | Utilities in `src/utils/retry.ts` (library-aligned helpers) |

**Proxied batch API** (`vite.config.ts`):

```ts
'/api' → http://localhost:3100  // path rewrite strips /api prefix
```

---

## Performance Optimizations

| Technique | Where |
| --- | --- |
| **`React.memo`** | `FetchMetrics` avoids redundant badge re-renders |
| **`useMemo` / `useCallback`** | Cache policy adapter selection, theme context, cache section hooks |
| **Hook `deps`** | `MultipleInstances` avoids refetch until IDs are committed |
| **HTTP caching** | Multi-layer adapters + TTL; instant UI when `responseTimeInMillis === 0` |
| **Request batching** | Collapses N GETs into fewer HTTP calls (with local server metrics in `BatchDemo`) |
| **Batch deduplication** | Optional duplicate suppression in `createBatchedFetch` |
| **Vite bundling** | ESM, tree-shaking, production minification |
| **Theme FOUC guard** | Initial theme applied on `document.documentElement` before React hydrate |

_No route-level code splitting (single-page scroll layout). Virtualized lists are not used—demo lists stay small._

---

## Error Handling

- **Hook errors** — Sections render `error.message` in styled alert panels (e.g. `AbortDemo`, `BasicDemo`).
- **Abort** — Distinguishes user cancel (`abort({ clear: false })`) from full reset (`abort()`); `AbortError` from delayed fetch wrapper.
- **Storage** — Theme persistence wrapped in `try/catch` when `localStorage` is unavailable.
- **Deploy script** — Exits with clear message if `FIREBASE_TOKEN` is missing.
- **Root mount** — Throws if `#root` is absent (`src/index.tsx`).

Library-level error types (e.g. `FetchError`, `isCanceledError`) are exported from `react-fetch-client` and re-exported in `src/index.ts` for consumers referencing this package layout.

---

## Deployment

### Firebase Hosting (configured)

1. Generate a CI token:

   ```bash
   npx firebase-tools login:ci
   ```

2. Add to `.env`:

   ```env
   FIREBASE_TOKEN=your-token-here
   ```

3. Deploy:

   ```bash
   npm run deploy:firebase
   ```

`firebase.json` serves `dist/` with SPA fallback (`**` → `/index.html`). Default project: **`react-fetch-client`** (see `.firebaserc`).

### Other platforms

The build output is static files in `dist/`. Any static host (Netlify, Vercel, Cloudflare Pages, S3 + CDN) works with the same `npm run build` artifact and SPA rewrite rules.

---

## Testing

Unit tests live under `src/**/__tests__/` using **Vitest** (cache adapters, `cachePolicy` resolution, mock fetch factory branches).

| Area | Examples |
| --- | --- |
| Cache | `memoryCache`, `localStorageCache`, `sessionStorageCache`, `indexedDbCache` |
| Utils | `cachePolicy.test.ts` |
| Fetch | `mockFetch/factoryBranches.test.ts` |

There is **no `npm test` script** in `package.json` today. Run Vitest directly if configured in your environment, or add a script such as:

```json
"test": "vitest run"
```

---

## Accessibility

- **Landmarks & labels** — `nav`, `aside`, and mobile menu use `aria-label`; close buttons are named.
- **Expandable UI** — Cache strategy accordion uses `aria-expanded`, `aria-controls`, `aria-labelledby`.
- **Loading state** — `aria-busy` on fetching regions; spinners marked `aria-hidden` with `sr-only` text where needed.
- **Controls** — Theme toggle and menu button expose `aria-label` / `aria-expanded`; inputs use descriptive `aria-label`s.
- **Focus** — Visible focus styles via Tailwind; disabled states on actions during load.

Further audit (keyboard-only flows, contrast WCAG AA) is recommended before calling the demo production-a11y certified.

---

## Future Improvements / Roadmap

- [ ] Mount **Batch**, **Mutation**, **Offline**, and **GraphQL** demos in `App.tsx` and sidebar (components already built)
- [ ] Add **`npm test`** and CI workflow for Vitest suites
- [ ] Publish **live demo URL** badge and `docs/images/` screenshots
- [ ] Add **`vite preview`** script and optional GitHub Actions deploy on `main`
- [ ] **E2E tests** (Playwright) for critical flows: cache hit, abort, hash navigation
- [ ] **`.env.example`** committed for Firebase token documentation
- [ ] Align folder name `react-axios-client` with package branding (`react-fetch-client-demo`) if repos are split publicly

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/my-demo-section`).
2. Keep demo logic in `src/`; change library behavior in [`../react-fech-client`](../react-fech-client).
3. Follow project conventions (see `.cursor/rules/react-fetch-client.mdc`): descriptive names, no ternary operator, explain *why* in non-obvious comments.
4. Run `npm run lint` and `npm run build` before opening a PR.
5. Add or update demo sections in `App.tsx`, `Sidebar.tsx`, and `src/api.ts` when introducing new library features.

Issues and PRs are welcome. For large changes, open an issue first to align on demo scope vs library scope.

---

## License

[MIT](LICENSE) © 2024

---

<p align="center">
  Built to showcase <a href="../react-fech-client"><strong>react-fetch-client</strong></a> — Fetch-native data fetching for React.
</p>
