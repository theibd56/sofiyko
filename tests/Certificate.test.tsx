import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Certificate from '../src/screens/Certificate';
import { TEXT } from '../src/config';

const cert = { number: '1234 5678 9012', pin: '4321', amount: 3000, barcode: null };

describe('Certificate', () => {
  it('locked: no number or PIN in the DOM, countdown shown, amount on the front', () => {
    const { container } = render(<Certificate cert={cert} unlocked={false} msLeft={(2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000} test={false} />);
    expect(container.textContent).not.toContain('1234 5678 9012');
    expect(container.textContent).not.toContain('4321');
    expect(screen.getByText(TEXT.locked)).toBeInTheDocument();
    expect(screen.getByText('02:03:04:05')).toBeInTheDocument();
    expect(container.textContent).toContain('3 000');
    expect(screen.queryByRole('button', { name: new RegExp(TEXT.copy) })).toBeNull();
  });
  it('unlocked: number and PIN on the card back, copy buttons below', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Certificate cert={cert} unlocked msLeft={0} test={false} />);
    expect(screen.getAllByText('1234 5678 9012').length).toBeGreaterThan(0);
    expect(screen.getAllByText('4321').length).toBeGreaterThan(0);
    const btns = screen.getAllByRole('button', { name: new RegExp(TEXT.copy) });
    expect(btns).toHaveLength(2);
    fireEvent.click(btns[0]);
    fireEvent.click(btns[1]);
    expect(writeText).toHaveBeenNthCalledWith(1, '1234 5678 9012');
    expect(writeText).toHaveBeenNthCalledWith(2, '4321');
  });
  it('tap flips the card', () => {
    const { container } = render(<Certificate cert={cert} unlocked={false} msLeft={1000} test={false} />);
    const card = container.querySelector('.zy-card') as HTMLElement;
    expect(card.dataset.side).toBe('front');
    fireEvent.pointerDown(card, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerUp(card, { clientX: 101, clientY: 100, pointerId: 1 });
    expect(card.dataset.side).toBe('back');
  });
  it('test label', () => {
    render(<Certificate cert={cert} unlocked msLeft={0} test />);
    expect(screen.getByText(TEXT.test)).toBeInTheDocument();
  });
});
