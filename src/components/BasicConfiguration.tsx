import React, { useEffect } from 'react';
import { FeatureCard } from './Common';
import { jsonPlaceholderClient } from '../api';

const BASIC_CONFIGURATION_SOURCE = `import { createFetchClient, createFetchHooks } from 'react-fetch-client';

1) Configure HTTP once (base URL, headers, cache, interceptors...)

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  headers: { 'Content-Type': 'application/json' },
});

Optional direct client call

const response = await client.get('/posts');

2) Bind React hooks to that client (module-level, not inside components)

const {
  useGet,
  usePost,
  useDelete,
} = createFetchHooks(client);`;

function BasicConfigurationGuide() {

  useEffect(() => {
    const fetchData = async () => {
      const cc = await jsonPlaceholderClient.get('/posts');
      console.log(cc);
    };
    fetchData();
  }, []);

  return (
    <div className="mt-4 max-w-3xl space-y-4 text-sm text-muted leading-relaxed">
      <p className="m-0 text-fg">
        Think of this as: <strong className="font-semibold text-primary">one shared client</strong>{' '}
        + <strong className="font-semibold text-primary">many hook instances</strong>.
      </p>

      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>
          <code className="text-code-fg">createFetchClient(...)</code> stores common HTTP rules
          (base URL, headers, timeout, cache behavior).
        </li>
        <li>
          <code className="text-code-fg">createFetchHooks(client)</code> turns that client into React
          hooks like <code className="text-code-fg">useGet</code> and{' '}
          <code className="text-code-fg">usePost</code>.
        </li>
        <li>Every hook call has independent state, but all calls reuse the same client config.</li>
      </ul>
    </div>
  );
}

const BasicConfiguration: React.FC = () => {
  return (
    <FeatureCard
      title="Basic Configuration"
      description={
        <>
          <p className="m-0">
            Configure HTTP a single time using <code className="text-code-fg">createFetchClient</code>,
            then generate typed hooks that automatically use the same client instance.
          </p>
          <BasicConfigurationGuide />
        </>
      }
      docs={BASIC_CONFIGURATION_SOURCE}
    />
  );
};

export default BasicConfiguration;
