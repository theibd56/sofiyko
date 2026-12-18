import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import Letter from '../src/screens/Letter';
import { TEXT } from '../src/config';

afterEach(() => vi.useRealTimers());

describe('Letter', () => {
  it('starts as a sealed envelope; tap opens it and the unfolded letter leads on', () => {
    vi.useFakeTimers();
    const onNext = vi.fn();
    render(<Letter text={'Первая строка\nВторая строка'} onNext={onNext} />);
    expect(screen.queryByRole('button', { name: TEXT.forYou })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'открыть письмо' }));
    act(() => { vi.advanceTimersByTime(6000); });
    expect(screen.queryByRole('button', { name: 'открыть письмо' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: TEXT.forYou }));
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Вторая строка').length).toBeGreaterThan(0);
  });
  it('opens by itself if nobody taps', () => {
    vi.useFakeTimers();
    render(<Letter text="x" onNext={() => {}} />);
    act(() => { vi.advanceTimersByTime(15500); });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(screen.getByRole('button', { name: TEXT.forYou })).toBeTruthy();
  });
});
