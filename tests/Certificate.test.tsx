import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Certificate from '../src/screens/Certificate';
import { TEXT } from '../src/config';

const cert = { number: '1234 5678 9012', pin: '4321', amount: 5000, barcode: null };

describe('Certificate', () => {
  it('locked: no number or PIN in the DOM, countdown shown', () => {
    const { container } = render(<Certificate cert={cert} unlocked={false} msLeft={(2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000} test={false} />);
    expect(container.textContent).not.toContain('1234 5678 9012');
    expect(container.textContent).not.toContain('4321');
    expect(screen.getByText(TEXT.locked)).toBeInTheDocument();
    expect(screen.getByText('02:03:04:05')).toBeInTheDocument();
  });
  it('unlocked: number and PIN with copy buttons', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Certificate cert={cert} unlocked msLeft={0} test={false} />);
    expect(screen.getByText('1234 5678 9012')).toBeInTheDocument();
    expect(screen.getByText('4321')).toBeInTheDocument();
    const btns = screen.getAllByRole('button', { name: new RegExp(TEXT.copy) });
    expect(btns).toHaveLength(2);
    fireEvent.click(btns[0]);
    fireEvent.click(btns[1]);
    expect(writeText).toHaveBeenNthCalledWith(1, '1234 5678 9012');
    expect(writeText).toHaveBeenNthCalledWith(2, '4321');
  });
  it('test label', () => {
    render(<Certificate cert={cert} unlocked msLeft={0} test />);
    expect(screen.getByText(TEXT.test)).toBeInTheDocument();
  });
});
