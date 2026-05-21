import type { ReactNode } from 'react';

type ScrollSectionProps = {
  /** Section id — must match sidebar `href="#…"` and `ScrollSpy` targets. */
  name: string;
  children: ReactNode;
};

/**
 * scroll-margin aligns hash / refresh navigation with `ScrollSpy` offsetTop
 * (mobile 80px, desktop 120px).
 */
export function ScrollSection({ name, children }: Readonly<ScrollSectionProps>) {
  return (
    <section id={name} className="scroll-mt-20 lg:scroll-mt-30">
      {children}
    </section>
  );
}
