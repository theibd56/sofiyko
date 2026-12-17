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
