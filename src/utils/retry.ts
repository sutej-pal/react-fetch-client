import type { FetchError } from '../types';

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: FetchError): boolean {
  // Network errors
  if (!error.response) return true;

  // Server errors (5xx)
  const status = error.response.status;
  if (status >= 500 && status < 600) return true;

  // Rate limiting
  if (status === 429) return true;

  // Request timeout
  if (status === 408) return true;

  return false;
}

/**
 * Calculate delay for retry with exponential backoff
 */
export function calculateRetryDelay(
  attempt: number,
  baseDelay: number,
  maxDelay: number = 30000,
  jitterFn: () => number = () => Math.random() * 1000
): number {
  const delay = baseDelay * Math.pow(2, attempt - 1);
  // Add jitter to prevent thundering herd (injectable for deterministic tests)
  const jitter = jitterFn();
  return Math.min(delay + jitter, maxDelay);
}

/**
 * Sleep for a specified duration
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
