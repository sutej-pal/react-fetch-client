import { useEffect, useLayoutEffect } from 'react';
import {
  resetScrollBeforeHashNavigation,
  scrollToHashFromLocation,
} from '../scrollNavigation';

/**
 * On load or hash change, scroll to the section in the URL (e.g. /#basic-configuration).
 * Uses scroll-margin on sections (aligned with sidebar Link offset).
 */
export function useHashSectionScroll(): void {
  useLayoutEffect(() => {
    if (!globalThis.location.hash) return;

    const previousRestoration = globalThis.history.scrollRestoration;
    globalThis.history.scrollRestoration = 'manual';
    resetScrollBeforeHashNavigation();

    return () => {
      globalThis.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    const scrollToHash = (smooth: boolean) => {
      if (!globalThis.location.hash) return;
      scrollToHashFromLocation(globalThis.location.hash, { smooth });
    };

    if (globalThis.location.hash) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => scrollToHash(false));
      });
    }

    const onHashChange = () => scrollToHash(true);
    const onPopState = () => scrollToHash(true);

    globalThis.addEventListener('hashchange', onHashChange);
    globalThis.addEventListener('popstate', onPopState);
    return () => {
      globalThis.removeEventListener('hashchange', onHashChange);
      globalThis.removeEventListener('popstate', onPopState);
    };
  }, []);
}
