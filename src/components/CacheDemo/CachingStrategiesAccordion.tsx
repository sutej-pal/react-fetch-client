import type { ComponentType } from 'react';
import { useId, useState } from 'react';
import {
  IndexedDbCacheStrategyRow,
  LocalStorageCacheStrategyRow,
  MemoryCacheStrategyRow,
  SessionStorageCacheStrategyRow,
  type CacheStrategyRowProps,
} from './CacheDemoStrategyRows';

const SECTIONS = [
  { id: 'memory', Panel: MemoryCacheStrategyRow },
  { id: 'session', Panel: SessionStorageCacheStrategyRow },
  { id: 'local', Panel: LocalStorageCacheStrategyRow },
  { id: 'indexeddb', Panel: IndexedDbCacheStrategyRow },
] as const satisfies readonly { id: string; Panel: ComponentType<CacheStrategyRowProps> }[];

export function CachingStrategiesAccordion() {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="min-w-0 max-w-full rounded-lg border border-edge bg-card shadow-glass overflow-hidden divide-y divide-edge">
      {SECTIONS.map((section, index) => {
        const isOpen = openIndex === index;
        const panelId = `${baseId}-panel-${section.id}`;
        const headerId = `${baseId}-header-${section.id}`;
        const Panel = section.Panel;

        return (
          <Panel
            key={section.id}
            accordionItem={{
              headerId,
              panelId,
              isExpanded: isOpen,
              onToggle: () => {
                if (isOpen) {
                  setOpenIndex(-1);
                } else {
                  setOpenIndex(index);
                }
              },
            }}
          />
        );
      })}
    </div>
  );
}
