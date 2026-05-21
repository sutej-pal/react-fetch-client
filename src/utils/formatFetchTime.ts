export type FetchSource = 'cached' | 'network';

export function formatFetchTime(loading: boolean, millis: number | null | undefined): string {
  if (loading) {
    return '…';
  }
  if (millis == null) {
    return '—';
  }
  return `${millis}ms`;
}
