import { TEST_PARAM, UNLOCK_AT_UTC } from '../config';

/** Замок считается по UTC-моменту, поэтому часовой пояс телефона не важен. */
export function isUnlocked(nowMs: number, enabled: boolean, testMode: boolean): boolean {
  return !enabled || testMode || nowMs >= UNLOCK_AT_UTC;
}

export const msUntilUnlock = (nowMs: number): number => Math.max(0, UNLOCK_AT_UTC - nowMs);

export const isTestMode = (search: string): boolean => new URLSearchParams(search).has(TEST_PARAM);

/** дд:чч:мм:сс */
export function fmtCountdown(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map(p).join(':');
}
