import React from 'react';
import { FeatureCard } from './Common';

const BASIC_CONFIGURATION_SOURCE = `import { createFetchClient, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  headers: { 'Content-Type': 'application/json' },
});

const {
  useGet,
  usePost,
  useDelete,
} = createFetchHooks(client);`;

const BasicConfiguration: React.FC = () => {
  return (
    <FeatureCard
      title="Basic Configuration"
      description="Create a reusable client once, then generate typed hooks from that client."
      docs={BASIC_CONFIGURATION_SOURCE}
    ></FeatureCard>
  );
};

export default BasicConfiguration;
