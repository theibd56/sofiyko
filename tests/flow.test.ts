import { describe, it, expect } from 'vitest';
import { flowReducer, initialScreen, initialState, ORDER } from '../src/flow/flow';
import type { Vault } from '../src/lib/vault';

const vault = { letter: 'x' } as unknown as Vault;

describe('flow', () => {
  it('initial screen', () => {
    expect(initialScreen({ date: null, finished: false })).toBe('entry');
    expect(initialScreen({ date: 'x', finished: false })).toBe('entry');
    expect(initialScreen({ date: 'x', finished: true })).toBe('opened');
  });
  it('goes through screens in order', () => {
    let s = initialState('entry');
    s = flowReducer(s, { type: 'unlocked', vault });
    const seen = [s.screen];
    for (let i = 0; i < 6; i++) { s = flowReducer(s, { type: 'next' }); seen.push(s.screen); }
    expect(ORDER).toEqual(['entry', 'stamp', 'window', 'flight', 'blizzard', 'door']);
    expect(seen).toEqual(['stamp', 'window', 'flight', 'blizzard', 'door', 'door', 'door']);
    expect(s.vault).toBe(vault);
  });
  it('next on entry without vault does nothing', () => {
    expect(flowReducer(initialState('entry'), { type: 'next' }).screen).toBe('entry');
  });
  it('restart and toFinale from opened', () => {
    let s = flowReducer(initialState('opened'), { type: 'unlocked', vault });
    expect(s.screen).toBe('opened');
    const f = flowReducer(s, { type: 'toFinale' });
    expect(f).toMatchObject({ screen: 'door', finaleOnly: true });
    const r = flowReducer(s, { type: 'restart' });
    expect(r).toMatchObject({ screen: 'stamp', finaleOnly: false });
  });
  it('toFinale and restart need a vault', () => {
    expect(flowReducer(initialState('opened'), { type: 'toFinale' }).screen).toBe('opened');
    expect(flowReducer(initialState('opened'), { type: 'restart' }).screen).toBe('opened');
  });
});
