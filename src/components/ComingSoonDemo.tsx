import React from 'react';
import { FeatureCard } from './Common';

export const comingSoonFeatures = [
  // {
  //   id: 'mutations',
  //   title: 'Mutations',
  //   description: 'usePost, usePut, usePatch, and useDelete with loading state, retries, and error handling.',
  // },
  {
    id: 'request-batching',
    title: 'Request batching',
    description:
      'Combine many similar requests into fewer round trips—faster pages and less load on your API when users trigger lots of reads at once.',
  },
  // {
  //   id: 'graphql-batching',
  //   title: 'GraphQL batching',
  //   description: 'Combine multiple GraphQL operations into a single request with GraphQLBatcher.',
  // },
  {
    id: 'offline-queue',
    title: 'Offline queue',
    description: 'Queue mutations while offline and replay automatically when the browser is back online.',
  },
] as const;

const ComingSoonDemo: React.FC = () => {
  return (
    <FeatureCard
      title="Coming soon"
      description="More react-fetch-client features are on the way. These sections will ship in a future update."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {comingSoonFeatures.map((feature) => (
          <article
            key={feature.id}
            id={feature.id}
            className="relative rounded-xl border border-dashed border-edge bg-panel/50 p-5"
          >
            <span className="absolute top-4 right-4 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-amber-500">
              Soon
            </span>
            <h4 className="mt-0 mb-2 pr-16 text-base font-bold text-fg">{feature.title}</h4>
            <p className="m-0 text-sm leading-relaxed text-muted">{feature.description}</p>
          </article>
        ))}
      </div>
    </FeatureCard>
  );
};

export default ComingSoonDemo;
