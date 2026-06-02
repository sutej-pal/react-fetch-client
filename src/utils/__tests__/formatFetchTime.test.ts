import { describe, it, expect } from 'vitest';
import { formatFetchTime } from '../formatFetchTime';

describe('formatFetchTime', () => {
  it('shows ellipsis while loading', () => {
    expect(formatFetchTime(true, 120)).toBe('…');
    expect(formatFetchTime(true, null)).toBe('…');
  });

  it('shows em dash when not loading and millis is null or undefined', () => {
    expect(formatFetchTime(false, null)).toBe('—');
    expect(formatFetchTime(false, undefined)).toBe('—');
  });

  it('formats millis when idle with a value', () => {
    expect(formatFetchTime(false, 0)).toBe('0ms');
    expect(formatFetchTime(false, 42)).toBe('42ms');
  });
});
