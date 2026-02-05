import type { AxiosResponse } from 'axios';

/**
 * Cache entry structure
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  response: AxiosResponse<T>;
}
