import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { TEXT } from '../src/config';

const openVault = vi.fn();
vi.mock('../src/lib/vault', () => ({ openVault: (...a: unknown[]) => openVault(...a) }));
import Entry from '../src/screens/Entry';

const vault = { letter: 'x' };
const type = (v: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value: v } });

beforeEach(() => { openVault.mockReset(); localStorage.clear(); });

describe('Entry', () => {
  it('numeric input, auto-check on 8th digit, unlocks', async () => {
    openVault.mockResolvedValue({ ok: true, vault });
    const onUnlocked = vi.fn();
    render(<Entry onUnlocked={onUnlocked} autoDate={null} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'numeric');
    type('0806');
    expect(openVault).not.toHaveBeenCalled();
    type('08062026');
    expect(openVault).toHaveBeenCalledWith('08.06.2026');
    await waitFor(() => expect(onUnlocked).toHaveBeenCalledWith(vault), { timeout: 3000 });
    expect(localStorage.getItem('posylka.date')).toBe('08.06.2026');
  });

  it('shows the three hints, then the third again', async () => {
    openVault.mockResolvedValue({ ok: false, reason: 'wrong-date' });
    render(<Entry onUnlocked={vi.fn()} autoDate={null} />);
    const hints = [...TEXT.entryHints, TEXT.entryHints[2]];
    for (const h of hints) {
      type('01012020');
      await screen.findByText(h);
      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
    }
  });

  it('network error shows retry', async () => {
    openVault.mockResolvedValueOnce({ ok: false, reason: 'network' }).mockResolvedValueOnce({ ok: true, vault });
    const onUnlocked = vi.fn();
    render(<Entry onUnlocked={onUnlocked} autoDate={null} />);
    type('08062026');
    await screen.findByText(TEXT.entryNetwork);
    await act(async () => { fireEvent.click(screen.getByText(TEXT.retry)); });
    expect(openVault).toHaveBeenLastCalledWith('08.06.2026');
    await waitFor(() => expect(onUnlocked).toHaveBeenCalled(), { timeout: 3000 });
  });

  it('autoDate opens without input', async () => {
    openVault.mockResolvedValue({ ok: true, vault });
    const onUnlocked = vi.fn();
    render(<Entry onUnlocked={onUnlocked} autoDate="08.06.2026" />);
    expect(screen.queryByRole('textbox')).toBeNull();
    await waitFor(() => expect(onUnlocked).toHaveBeenCalledWith(vault), { timeout: 3000 });
  });
  it('insecure page: says to open by https, keeps the saved date, no wrong-date hint', async () => {
    openVault.mockResolvedValue({ ok: false, reason: 'insecure' });
    localStorage.setItem('posylka.date', '08.06.2026');
    render(<Entry onUnlocked={vi.fn()} autoDate="08.06.2026" />);
    await screen.findByText(TEXT.entryInsecure);
    expect(localStorage.getItem('posylka.date')).toBe('08.06.2026');
    expect(screen.queryByText(TEXT.entryHints[0])).toBeNull();
  });
  it('an impossible calendar date is not checked: says so and clears', async () => {
    render(<Entry onUnlocked={vi.fn()} autoDate={null} />);
    type('31042026');
    await screen.findByText(TEXT.entryBadDate);
    expect(openVault).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
    expect(screen.queryByText(TEXT.entryHints[0])).toBeNull();
  });
  it('junk digits never reach the field', () => {
    render(<Entry onUnlocked={vi.fn()} autoDate={null} />);
    type('99');
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});
