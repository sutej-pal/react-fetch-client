import { createFetchClient, createFetchHooks, createBatchedFetch, createOfflineQueue } from 'react-axios-client';

// 1. Basic JSONPlaceholder Client
export const placeholderClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const {
  useGet: usePlaceholderGet,
  usePost: usePlaceholderPost,
  useDelete: usePlaceholderDelete,
} = createFetchHooks(placeholderClient);

// 2. PokeAPI Client (to show multiple instances)
export const pokeClient = createFetchClient({
  baseURL: 'https://pokeapi.co/api/v2',
});

export const { useGet: usePokeGet } = createFetchHooks(pokeClient);

// 3. Batched API Instance
export const batchedFetch = createBatchedFetch(placeholderClient.instance, {
  maxBatchSize: 5,
  batchDelay: 100,
});

// 4. Offline Queue Instance
export const offlineQueue = createOfflineQueue({
  storageKey: 'demo-offline-queue',
  maxQueueSize: 50,
});
