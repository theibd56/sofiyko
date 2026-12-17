import type { Vault } from '../lib/vault';

export type ScreenId = 'entry' | 'stamp' | 'window' | 'flight' | 'blizzard' | 'door' | 'opened';
export const ORDER: ScreenId[] = ['entry', 'stamp', 'window', 'flight', 'blizzard', 'door'];

export type FlowState = { screen: ScreenId; vault: Vault | null; finaleOnly: boolean };
export type FlowEvent = { type: 'unlocked'; vault: Vault } | { type: 'next' } | { type: 'restart' } | { type: 'toFinale' } | { type: 'jump'; screen: ScreenId };

export function initialScreen(saved: { date: string | null; finished: boolean }): ScreenId {
  return saved.finished ? 'opened' : 'entry';
}

export const initialState = (screen: ScreenId): FlowState => ({ screen, vault: null, finaleOnly: false });

export function nextScreen(s: ScreenId): ScreenId {
  const i = ORDER.indexOf(s);
  return i < 0 || i === ORDER.length - 1 ? s : ORDER[i + 1];
}

export function flowReducer(s: FlowState, e: FlowEvent): FlowState {
  switch (e.type) {
    case 'unlocked':
      return { ...s, vault: e.vault, screen: s.screen === 'entry' ? 'stamp' : s.screen };
    case 'next':
      if (!s.vault) return s;
      return { ...s, screen: nextScreen(s.screen) };
    case 'restart':
      return s.vault ? { ...s, screen: 'stamp', finaleOnly: false } : s;
    case 'toFinale':
      return s.vault ? { ...s, screen: 'door', finaleOnly: true } : s;
    case 'jump': // только для разработки (?screen=)
      return s.vault ? { ...s, screen: e.screen } : s;
  }
}
