import { useEffect } from 'react';
import ScrollSpy from 'react-scrollspy-navigation';
import {
  getScrollSpyRootMargin,
  pushSectionHash,
  SCROLL_OFFSET_TOP_DESKTOP,
  SCROLL_OFFSET_TOP_MOBILE,
} from '../scrollNavigation';
import { Button } from './Button';

type DemoNavigationItem = {
  id: string;
  label: string;
  variant?: 'default' | 'coming-soon';
};

const scrollLinkClassName =
  'block rounded-lg border border-transparent px-3 py-2 text-sm text-secondary hover:text-fg hover:bg-panel hover:border-edge transition-[background-color,border-color] duration-200';

const scrollSpyActiveClass = '!text-fg bg-panel !border-edge';

const demoNavigationItems: DemoNavigationItem[] = [
  { id: 'basic-configuration', label: 'Basic configuration' },
  { id: 'multiple-use-get', label: 'Multiple useGet' },
  { id: 'basic-usage', label: 'Basic usage' },
  { id: 'caching', label: 'Caching' },
  { id: 'cache-policies', label: 'Cache policies' },
  { id: 'abort-requests', label: 'Abort requests' },
  { id: 'coming-soon', label: 'Coming soon…', variant: 'coming-soon' },
];

type DemoNavListProps = {
  offsetTop: number;
  rootMargin: string;
  listClassName?: string;
  onNavigate?: () => void;
};

function DemoNavList({
  offsetTop,
  rootMargin,
  listClassName = 'space-y-2 mt-2',
  onNavigate,
}: Readonly<DemoNavListProps>) {
  return (
    <ScrollSpy
      activeClass={scrollSpyActiveClass}
      offsetTop={offsetTop}
      rootMargin={rootMargin}
      behavior="smooth"
      onClickEach={(event, scrollToSection) => {
        onNavigate?.();
        scrollToSection();
        const href = event.currentTarget.getAttribute('href');
        if (href) {
          pushSectionHash(href);
        }
      }}
    >
      <ul className={listClassName}>
        {demoNavigationItems.map((item) => {
          let linkClassName = scrollLinkClassName;
          if (item.variant === 'coming-soon') {
            linkClassName = `${scrollLinkClassName} italic !text-accent !hover:text-secondary`;
          }
          return (
            <li key={item.id}>
              <a href={`#${item.id}`} className={linkClassName}>
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </ScrollSpy>
  );
}

type DemoSidebarProps = {
  isMobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
};

function Sidebar({ isMobileMenuOpen, onCloseMobileMenu }: Readonly<DemoSidebarProps>) {
  let mobileOverlayClass =
    'lg:hidden fixed inset-0 z-50 transition-opacity duration-300 opacity-0 pointer-events-none';
  if (isMobileMenuOpen) {
    mobileOverlayClass =
      'lg:hidden fixed inset-0 z-50 transition-opacity duration-300 opacity-100 pointer-events-auto';
  }

  let mobileDrawerClass =
    'relative h-full w-[78vw] max-w-sm rounded-r-2xl border-r border-edge bg-card p-5 shadow-2xl transition-transform duration-300 -translate-x-full';
  if (isMobileMenuOpen) {
    mobileDrawerClass =
      'relative h-full w-[78vw] max-w-sm rounded-r-2xl border-r border-edge bg-card p-5 shadow-2xl transition-transform duration-300 translate-x-0';
  }

  const mobileRootMargin = getScrollSpyRootMargin();

  useEffect(() => {
    if (!isMobileMenuOpen) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    function onEscKeyPress(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseMobileMenu();
      }
    }

    if (!isMobileMenuOpen) {
      return;
    }

    globalThis.addEventListener('keydown', onEscKeyPress);
    return () => {
      globalThis.removeEventListener('keydown', onEscKeyPress);
    };
  }, [isMobileMenuOpen, onCloseMobileMenu]);

  return (
    <>
      <div className={mobileOverlayClass}>
        <button
          type="button"
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          aria-label="Close navigation menu"
          onClick={onCloseMobileMenu}
        />
        <aside id="mobile-demo-navigation" className={mobileDrawerClass} aria-label="Demo navigation menu">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Demo navigation
            </p>
            <Button
              variant="icon"
              onClick={onCloseMobileMenu}
              aria-label="Close demo navigation menu"
              title="Close menu"
            >
              <svg className="w-5 h-5 text-fg" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M6 6l12 12M6 18L18 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </Button>
          </div>
          <nav aria-label="Feature demos">
            <DemoNavList
              offsetTop={SCROLL_OFFSET_TOP_MOBILE}
              rootMargin={mobileRootMargin}
              listClassName="custom-scrollbar space-y-2 max-h-[75vh] overflow-y-auto pr-1"
              onNavigate={onCloseMobileMenu}
            />
          </nav>
        </aside>
      </div>

      <aside className="hidden lg:block lg:w-64 lg:sticky lg:top-20 rounded-md border border-edge bg-card p-5 mb-8 lg:mb-0">
        <p className="text-sm font-semibold uppercase tracking-wide text-secondary mb-4">
          Demo navigation
        </p>
        <hr className="border-edge" />
        <nav aria-label="Feature demos">
          <DemoNavList
            offsetTop={SCROLL_OFFSET_TOP_DESKTOP}
            rootMargin="-120px 0px -55% 0px"
          />
        </nav>
      </aside>
    </>
  );
}

export default Sidebar;
