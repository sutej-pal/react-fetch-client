/** Pixel offset from viewport top when scrolling to a section (sticky header clearance). */
export const SCROLL_OFFSET_TOP_MOBILE = 80;
export const SCROLL_OFFSET_TOP_DESKTOP = 80;

export const DEMO_SECTION_IDS = [
  'basic-configuration',
  'multiple-use-get',
  'basic-usage',
  'caching',
  'cache-policies',
  'abort-requests',
  'mutations',
  'request-batching',
  'graphql-batching',
  'offline-queue',
] as const;

export function getScrollOffsetTop(): number {
  if (typeof globalThis.matchMedia !== 'function') {
    return SCROLL_OFFSET_TOP_MOBILE;
  }
  if (globalThis.matchMedia('(min-width: 1024px)').matches) {
    return SCROLL_OFFSET_TOP_DESKTOP;
  }
  return SCROLL_OFFSET_TOP_MOBILE;
}

/** IntersectionObserver rootMargin so spy highlights match scroll offset. */
export function getScrollSpyRootMargin(): string {
  const top = getScrollOffsetTop();
  return `-${top}px 0px -55% 0px`;
}

function scrollElementIntoView(element: HTMLElement, options: { smooth?: boolean } = {}): void {
  if (options.smooth) {
    element.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'smooth' });
    return;
  }
  element.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
}

/** Hash URLs on refresh / shared links (scroll-margin on `ScrollSection`). */
export function scrollToHashFromLocation(hash: string, options: { smooth?: boolean } = {}): void {
  const id = hash.replace(/^#/, '').trim();
  if (!id) return;

  let attempts = 0;
  const maxAttempts = 30;

  const tryScroll = () => {
    attempts += 1;
    const element = document.getElementById(id);
    if (element) {
      scrollElementIntoView(element, options);
      return;
    }
    if (attempts < maxAttempts) {
      requestAnimationFrame(tryScroll);
    }
  };

  requestAnimationFrame(tryScroll);
}

export function resetScrollBeforeHashNavigation(): void {
  if (!globalThis.location.hash) return;
  globalThis.scrollTo(0, 0);
}

function sectionHashUrl(sectionId: string): string | null {
  const id = sectionId.replace(/^#/, '').trim();
  if (!id) return null;
  return `${globalThis.location.pathname}${globalThis.location.search}#${id}`;
}

/** ScrollSpy prevents default on `<a href="#…">`; push hash so URLs are shareable. */
export function pushSectionHash(sectionId: string): void {
  const url = sectionHashUrl(sectionId);
  if (!url) return;
  globalThis.history.pushState(null, '', url);
}

/** Update hash while scrolling without adding browser history entries. */
export function replaceSectionHash(sectionId: string): void {
  const url = sectionHashUrl(sectionId);
  if (!url) return;
  const currentHash = globalThis.location.hash;
  if (currentHash === `#${sectionId.replace(/^#/, '').trim()}`) return;
  globalThis.history.replaceState(null, '', url);
}
