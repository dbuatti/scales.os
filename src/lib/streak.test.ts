import { describe, expect, it } from 'vitest';
import { computeStreak, localDayKey } from './streak';

const now = new Date(2026, 5, 10, 9, 30);
const day = (daysAgo: number, hour = 12) => new Date(2026, 5, 10 - daysAgo, hour).getTime();

describe('computeStreak', () => {
  it('is zero without practice', () => {
    expect(computeStreak([], now)).toBe(0);
  });

  it('counts a first session today', () => {
    expect(computeStreak([day(0, 8)], now)).toBe(1);
  });

  it('counts several sessions on one day once', () => {
    expect(computeStreak([day(0, 7), day(0, 8), day(1)], now)).toBe(2);
  });

  it('keeps yesterday’s streak alive until today is over', () => {
    expect(computeStreak([day(1), day(2), day(3)], now)).toBe(3);
  });

  it('lapses after a full missed day', () => {
    expect(computeStreak([day(2), day(3)], now)).toBe(0);
  });
});

describe('localDayKey', () => {
  it('uses the local calendar day, even just after midnight', () => {
    expect(localDayKey(new Date(2026, 0, 2, 0, 5))).toBe('2026-01-02');
  });
});
