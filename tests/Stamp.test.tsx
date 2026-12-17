import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import Stamp from '../src/screens/Stamp';

describe('Stamp', () => {
  it('after holding the stamp, the box leaves and onDone fires', async () => {
    const onDone = vi.fn();
    const { container } = render(<Stamp active onDone={onDone} />);
    const zone = container.querySelector('[class*="touch"], .stamp-zone') as HTMLElement;
    expect(zone).toBeTruthy();
    fireEvent.pointerDown(zone, { clientX: 100, clientY: 400 });
    await waitFor(() => expect(container.querySelector('.stamp-screen svg text, .imprint')).toBeTruthy(), { timeout: 5000 });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), { timeout: 9000 });
  }, 12000);
});
