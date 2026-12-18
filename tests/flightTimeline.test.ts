import { describe, it, expect } from 'vitest';
import { flightTimeline } from '../src/lib/flightTimeline';

describe('flightTimeline', () => {
  it('temperature goes +28 → -30', () => {
    expect(flightTimeline(0, 22, 4).temp).toBe(28);
    expect(flightTimeline(22, 22, 4).temp).toBe(-30);
    expect(flightTimeline(40, 22, 4).temp).toBe(-30);
    expect(Number.isInteger(flightTimeline(7.3, 22, 4).temp)).toBe(true);
  });
  it('route is linear', () => {
    expect(flightTimeline(11, 22, 4).route).toBe(0.5);
    expect(flightTimeline(0, 22, 4).route).toBe(0);
  });
  it('phrases between 10% and 85%', () => {
    expect(flightTimeline(0, 22, 4).phraseIndex).toBeNull();
    expect(flightTimeline(22 * 0.1 + 0.1, 22, 4).phraseIndex).toBe(0);
    expect(flightTimeline(22 * 0.85 - 0.1, 22, 4).phraseIndex).toBe(3);
    expect(flightTimeline(22 * 0.85 + 0.1, 22, 4).phraseIndex).toBeNull();
    expect(flightTimeline(5, 22, 0).phraseIndex).toBeNull();
  });
});

import { parcelPose, FALL_TIME, FLIGHT_TOTAL } from '../src/lib/flightTimeline';
describe('parcelPose', () => {
  const T = FLIGHT_TOTAL;
  it('stays in view while flying, drifting slowly down', () => {
    for (let t = 0; t < T - FALL_TIME; t += 0.25) {
      const p = parcelPose(t, T);
      expect(p.y).toBeGreaterThan(0.3);
      expect(p.y).toBeLessThan(0.7);
      expect(Math.abs(p.rot)).toBeLessThan(15);
    }
    expect(parcelPose(T - FALL_TIME, T).y).toBeGreaterThan(parcelPose(0, T).y);
  });
  it('falls out through the bottom at the end, accelerating', () => {
    const a = parcelPose(T - FALL_TIME * 0.75, T).y, b = parcelPose(T - FALL_TIME * 0.5, T).y, c = parcelPose(T - FALL_TIME * 0.25, T).y;
    expect(c - b).toBeGreaterThan(b - a);
    expect(parcelPose(T, T).y).toBeGreaterThan(1.1);
  });
  it('leaves room for the fall after the last phrase', () => {
    const lastPhraseEnd = T * 0.85;
    expect(T - FALL_TIME).toBeGreaterThanOrEqual(lastPhraseEnd - 0.01);
  });
});
