import React from 'react';
import { FeatureCard } from '../Common';
import { CachingStrategiesAccordion } from './CachingStrategiesAccordion';
import { CACHING_STRATEGIES_DESCRIPTION } from './cacheDemoStaticContent';

const CacheDemo: React.FC = () => {
  return (
    <FeatureCard title="Caching Strategies" description={CACHING_STRATEGIES_DESCRIPTION}>
      <div className="min-w-0 max-w-full">
        <CachingStrategiesAccordion />
      </div>
    </FeatureCard>
  );
};

export default CacheDemo;
