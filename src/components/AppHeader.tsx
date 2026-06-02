import { useCallback, useState } from 'react';
import { Button } from './Button';
import { useTheme } from '../theme';

type AppHeaderProps = {
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
};

type HeaderIconProps = {
  path: string;
};

const MOBILE_DESCRIPTION_INTRO =
  'React Fetch Client is a lightweight and flexible HTTP client for React applications.';
const FULL_DESCRIPTION =
  'React Fetch Client is a lightweight and flexible HTTP client for React applications. It provides a simple API for making requests, managing caching, handling retries. Built with TypeScript support, it helps reduce boilerplate while keeping data fetching predictable and maintainable.';
const MOBILE_DESCRIPTION_DETAILS =
  'It provides a simple API for making requests, managing caching, handling retries. Built with TypeScript support, it helps reduce boilerplate while keeping data fetching predictable and maintainable.';
const TAGS = ['TypeScript', 'Zero deps'];

const ICON_PATHS = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  sun: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
  moon: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9 0 0012 21a9.003 9 0 008.354-5.646z',
};

function HeaderIcon({ path }: Readonly<HeaderIconProps>) {
  return (
    <svg className="w-5 h-5 text-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={path} />
    </svg>
  );
}

function AppHeader({ isMobileMenuOpen, onToggleMobileMenu }: Readonly<AppHeaderProps>) {
  const { theme, toggleTheme } = useTheme();
  const [isMobileDescriptionExpanded, setIsMobileDescriptionExpanded] = useState(false);

  const isDark = theme === 'dark';

  let themeLabel = 'Switch to dark mode';
  if (isDark) {
    themeLabel = 'Switch to light mode';
  }

  let menuButtonLabel = 'Open demo navigation menu';
  if (isMobileMenuOpen) {
    menuButtonLabel = 'Close demo navigation menu';
  }

  let mobileSeeMoreLabel = 'see more...';
  if (isMobileDescriptionExpanded) {
    mobileSeeMoreLabel = 'see less';
  }

  const toggleMobileDescription = useCallback(() => {
    setIsMobileDescriptionExpanded((isExpanded) => !isExpanded);
  }, []);

  return (
    <>
      <header className="backdrop-blur-xl bg-card shadow-glass flex items-center justify-between p-3 relative sticky text-center top-0 z-40 border border-edge rounded-lg mb-6 supports-[backdrop-filter:blur(0px)]:bg-[color-mix(in_srgb,var(--theme-card)_88%,transparent)]">
        <Button
          variant="icon"
          onClick={onToggleMobileMenu}
          title={menuButtonLabel}
          aria-label={menuButtonLabel}
          aria-haspopup="dialog"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-demo-navigation"
          className="lg:invisible"
        >
          <HeaderIcon path={ICON_PATHS.menu} />
        </Button>
        <h1 className="lg:text-4xl md:text-3xl sm:text-2xl text-xl font-extrabold tracking-tight bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
          react-fetch-client
        </h1>
        <Button variant="icon" onClick={toggleTheme} title={themeLabel} aria-label={themeLabel}>
          {isDark && <HeaderIcon path={ICON_PATHS.sun} />}
          {!isDark && <HeaderIcon path={ICON_PATHS.moon} />}
        </Button>
      </header>

      <p className="hidden sm:block text-muted text-md mx-auto text-center">
        {FULL_DESCRIPTION}
      </p>
      <div className="sm:hidden text-muted text-sm mx-auto">
        <p className="text-center transition-all duration-300 ">
          {MOBILE_DESCRIPTION_INTRO}{' '}{isMobileDescriptionExpanded && MOBILE_DESCRIPTION_DETAILS}{' '}
          <Button
            variant="link"
            className="inline p-0 normal-case !font-normal !text-sm align-baseline transition-colors duration-300"
            onClick={toggleMobileDescription}
            aria-expanded={isMobileDescriptionExpanded}
          >
            {mobileSeeMoreLabel}
          </Button>
        </p>
      </div>
      <div className="my-6 flex flex-wrap gap-2 justify-center">
        {TAGS.map((tag) => {
          let tagClass =
            'px-3 py-1 rounded-full text-xs font-semibold bg-[color-mix(in_srgb,var(--theme-primary)_20%,transparent)] text-primary';
          if (tag === 'Zero deps') {
            tagClass =
              'px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-500';
          }

          return (
            <span key={tag} className={tagClass}>
              {tag}
            </span>
          );
        })}
      </div>
    </>
  );
}

export default AppHeader;
