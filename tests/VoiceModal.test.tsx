import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import VoiceModal from '../src/screens/VoiceModal';

const lines = [{ t: 0, text: 'первая' }, { t: 2, text: 'вторая' }, { t: 5, text: 'третья' }];
const current = () => document.querySelector('[aria-current="true"]')?.textContent;

beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('VoiceModal', () => {
  it('runs on its own clock without a recording', () => {
    render(<VoiceModal open voice={null} duration={25} lines={lines} onClose={() => {}} />);
    expect(current()).toBe('первая');
    act(() => { vi.advanceTimersByTime(3000); });
    expect(current()).toBe('вторая');
    expect(screen.getByText(/0:03/)).toBeInTheDocument();
  });

  it('keeps moving when play() is rejected', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.reject(new Error('NotAllowed')));
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    render(<VoiceModal open voice="blob:voice" duration={25} lines={lines} onClose={() => {}} />);
    await act(async () => { await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(5500); });
    expect(current()).toBe('третья');
  });
});
