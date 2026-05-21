import { useEffect } from 'react';
import {
  DEMO_SECTION_IDS,
  getScrollSpyRootMargin,
  replaceSectionHash,
} from '../scrollNavigation';

const SCROLL_SPY_THRESHOLDS = [0, 0.25, 0.5, 0.75, 1];

/**
 * Keep `location.hash` in sync with the section in view while scrolling.
 * Mirrors `react-scrollspy-navigation` active-section detection (max intersection ratio).
 */
export function useScrollHashSync(): void {
  useEffect(() => {
    const ratios = new Map<string, number>();

    function syncHashFromRatios(): void {
      const maxRatio = Math.max(
        ...DEMO_SECTION_IDS.map((id) => ratios.get(id) ?? 0),
        0.1,
      );
      const activeId = DEMO_SECTION_IDS.find((id) => ratios.get(id) === maxRatio);
      if (activeId) {
        replaceSectionHash(activeId);
      }
    }

    function createObserver(): IntersectionObserver {
      return new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = entry.target.getAttribute('id');
            if (!id) continue;
            let ratio = 0;
            if (entry.isIntersecting) {
              ratio = entry.intersectionRatio;
            }
            ratios.set(id, ratio);
          }
          syncHashFromRatios();
        },
        { rootMargin: getScrollSpyRootMargin(), threshold: SCROLL_SPY_THRESHOLDS },
      );
    }

    let observer = createObserver();

    for (const id of DEMO_SECTION_IDS) {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    }

    const mediaQuery = globalThis.matchMedia('(min-width: 1024px)');
    const onViewportChange = () => {
      observer.disconnect();
      ratios.clear();
      observer = createObserver();
      for (const id of DEMO_SECTION_IDS) {
        const element = document.getElementById(id);
        if (element) {
          observer.observe(element);
        }
      }
    };

    mediaQuery.addEventListener('change', onViewportChange);
    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener('change', onViewportChange);
    };
  }, []);
}
