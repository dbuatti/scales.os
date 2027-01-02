import { format, startOfDay, subDays } from 'date-fns';

/** Calendar day in the user's own timezone. Never use toISOString() for this: it shifts the day east of UTC. */
export const localDayKey = (date: Date | number): string => format(date, 'yyyy-MM-dd');

/**
 * Consecutive practice days ending today. Yesterday still keeps the streak
 * alive until today is over.
 */
export const computeStreak = (timestamps: number[], now: Date = new Date()): number => {
  const days = new Set(timestamps.map(localDayKey));
  const today = startOfDay(now);
  let cursor = days.has(localDayKey(today)) ? today : subDays(today, 1);
  let streak = 0;
  while (days.has(localDayKey(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }
  return streak;
};
