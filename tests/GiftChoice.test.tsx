import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import GiftChoice, { tgLink } from '../src/screens/GiftChoice';
import { TEXT } from '../src/config';
import { getGift } from '../src/lib/storage';
import type { Vault } from '../src/lib/vault';

const vault = {
  certificate: { number: '1234 5678 9012', pin: '4321', amount: 3000, barcode: null },
  telegram: 'someone',
} as unknown as Vault;

afterEach(() => localStorage.clear());

describe('GiftChoice', () => {
  it('locked: three mystery gifts, no names, no cert data', () => {
    const { container } = render(<GiftChoice vault={vault} unlocked={false} msLeft={5000} test={false} />);
    expect(container.querySelectorAll('.gift-tile.mystery')).toHaveLength(3);
    for (const s of ['Золотое яблоко', 'Telegram', 'ChatGPT', '1234 5678 9012', '3 000']) expect(container.textContent).not.toContain(s);
  });
  it('unlocked: three options without amount, default hint', () => {
    const { container } = render(<GiftChoice vault={vault} unlocked msLeft={0} test={false} />);
    expect(screen.getByText('Золотое яблоко')).toBeInTheDocument();
    expect(screen.getByText('Telegram Premium')).toBeInTheDocument();
    expect(screen.getByText('ChatGPT Plus')).toBeInTheDocument();
    expect(screen.getByText(TEXT.giftDefault)).toBeInTheDocument();
    expect(container.textContent).not.toContain('3 000');
  });
  it('choosing a subscription offers a Telegram message and is remembered', async () => {
    render(<GiftChoice vault={vault} unlocked msLeft={0} test={false} />);
    fireEvent.click(screen.getByText('ChatGPT Plus'));
    expect(getGift()).toBe('gpt');
    expect(await screen.findByRole('link', { name: TEXT.giftTell })).toHaveAttribute('href', tgLink('someone', 'gpt'));
    expect(tgLink('@someone', 'gpt')).toBe(`https://t.me/someone?text=${encodeURIComponent('Я выбрала подарок: ChatGPT Plus 🎁')}`);
  });
  it('choosing Golden Apple offers a message and never shows the number or PIN; can go back', async () => {
    const { container } = render(<GiftChoice vault={vault} unlocked msLeft={0} test={false} />);
    fireEvent.click(screen.getByText('Золотое яблоко'));
    expect(await screen.findByRole('link', { name: TEXT.giftTell })).toHaveAttribute('href', tgLink('someone', 'zy'));
    for (const s of ['1234 5678 9012', '4321', '3 000']) expect(container.textContent).not.toContain(s);
    fireEvent.click(screen.getByText(TEXT.giftOther));
    expect(getGift()).toBeNull();
  });
});
