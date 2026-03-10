import AbortDemo from './components/AbortDemo';
import BasicDemo from './components/BasicDemo';
import MutationDemo from './components/MutationDemo';
import BatchDemo from './components/BatchDemo';
import GraphQLDemo from './components/GraphQLDemo';
import OfflineDemo from './components/OfflineDemo';
import CacheDemo from './components/CacheDemo';
import CachePolicyDemo from './components/CachePolicyDemo';
import { Button } from './components/Button';
import { useTheme } from './ThemeContext';

function App() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === 'dark';
  let themeLabel = 'Switch to dark mode';
  if (isDark) {
    themeLabel = 'Switch to light mode';
  }

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
      <header className="text-center mb-14 pt-6 relative">
        <Button
          variant="icon"
          className="absolute top-0 right-0"
          onClick={toggleTheme}
          title={themeLabel}
          aria-label={themeLabel}
        >
          {isDark && (
            <svg
              className="w-5 h-5 text-fg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          )}
          {!isDark && (
            <svg
              className="w-5 h-5 text-fg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          )}
        </Button>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-3">
          react-fetch-client
        </h1>
        <p className="text-muted text-lg max-w-2xl mx-auto">
          Lightweight React hooks for data fetching with native fetch: factory-based API,
          TypeScript, caching, batching, and offline support.
        </p>
        <div className="mt-6 flex flex-wrap gap-2 justify-center">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary/20 text-primary">
            TypeScript
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-600">
            Zero deps
          </span>
        </div>
      </header>

      <main className="space-y-12">
        <section id="basic">
          <BasicDemo />
        </section>
        <section id="caching">
          <CacheDemo />
        </section>
        <section id="cache-policies">
          <CachePolicyDemo />
        </section>
        <section id="abort">
          <AbortDemo />
        </section>
        <section id="mutations">
          <MutationDemo />
        </section>
        <section id="batching">
          <BatchDemo />
        </section>
        <section id="graphql">
          <GraphQLDemo />
        </section>
        <section id="offline">
          <OfflineDemo />
        </section>
      </main>

      <footer className="mt-16 py-8 border-t border-edge text-center text-muted text-sm">
        react-fetch-client showcase — every feature demonstrated above
      </footer>
    </div>
  );
}

export default App;
