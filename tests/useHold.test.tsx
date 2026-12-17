import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHold } from '../src/lib/useHold';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const ev = {} as React.PointerEvent;
const step = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('useHold', () => {
  it('holding 1200 ms calls onDone once', () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useHold(1200, { onDone }));
    act(() => result.current.bind.onPointerDown(ev));
    step(1250);
    expect(onDone).toHaveBeenCalledTimes(1);
    step(2000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  it('release rolls back twice as fast', () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useHold(1200, { onDone }));
    act(() => result.current.bind.onPointerDown(ev));
    step(600);
    expect(result.current.progress).toBeGreaterThan(0.4);
    act(() => result.current.bind.onPointerUp(ev));
    step(320);
    expect(result.current.progress).toBe(0);
    expect(onDone).not.toHaveBeenCalled();
  });
  it('auto-fills without touches', () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useHold(1200, { onDone, autoAfterMs: 10000 }));
    step(9000);
    expect(result.current.progress).toBe(0);
    step(1000 + 1300);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
