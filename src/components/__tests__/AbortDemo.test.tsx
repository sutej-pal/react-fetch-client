import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AbortDemo from '../AbortDemo';

const useSlowGet = vi.fn();

vi.mock('../../api', () => ({
  useSlowGet: (...args: unknown[]) => useSlowGet(...args),
}));

describe('AbortDemo', () => {
  beforeEach(() => {
    useSlowGet.mockReturnValue({
      data: null,
      loading: false,
      error: null,
      refetch: vi.fn(),
      abort: vi.fn(),
    });
  });

  it('shows placeholder when idle', () => {
    render(<AbortDemo />);
    expect(screen.getByText(/No data\. Click Fetch to load/i)).toBeInTheDocument();
    expect(useSlowGet).toHaveBeenCalledWith('/posts/1', { immediate: false });
  });

  it('shows loading state and disables Fetch while loading', () => {
    useSlowGet.mockReturnValue({
      data: null,
      loading: true,
      error: null,
      refetch: vi.fn(),
      abort: vi.fn(),
    });
    render(<AbortDemo />);
    expect(screen.getByText(/Loading post/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Fetch/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Cancel \(keep data\)/i })).toBeEnabled();
  });

  it('renders post data when loaded', () => {
    useSlowGet.mockReturnValue({
      data: { id: 1, title: 'Hello', body: 'World', userId: 1 },
      loading: false,
      error: null,
      refetch: vi.fn(),
      abort: vi.fn(),
    });
    render(<AbortDemo />);
    expect(screen.getByText('Post #1')).toBeInTheDocument();
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('World')).toBeInTheDocument();
  });

  it('calls refetch when Fetch is clicked', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    useSlowGet.mockReturnValue({
      data: null,
      loading: false,
      error: null,
      refetch,
      abort: vi.fn(),
    });
    render(<AbortDemo />);
    await user.click(screen.getByRole('button', { name: /Fetch/i }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('calls abort with clear false for Cancel', async () => {
    const user = userEvent.setup();
    const abort = vi.fn();
    useSlowGet.mockReturnValue({
      data: null,
      loading: true,
      error: null,
      refetch: vi.fn(),
      abort,
    });
    render(<AbortDemo />);
    await user.click(screen.getByRole('button', { name: /Cancel \(keep data\)/i }));
    expect(abort).toHaveBeenCalledWith({ clear: false });
  });
});
