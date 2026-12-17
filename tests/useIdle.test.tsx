import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useIdle } from '../src/lib/useIdle';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useIdle', () => {
  it('becomes idle and resets', () => {
    const { result } = renderHook(() => useIdle(2500));
    expect(result.current.idle).toBe(false);
    act(() => { vi.advanceTimersByTime(2499); });
    expect(result.current.idle).toBe(false);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.idle).toBe(true);
    act(() => result.current.reset());
    expect(result.current.idle).toBe(false);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(result.current.idle).toBe(true);
  });
});
