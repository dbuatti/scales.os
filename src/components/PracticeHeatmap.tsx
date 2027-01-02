import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { addDays, format, startOfDay, startOfWeek, subDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarDays, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { computeStreak, localDayKey } from '@/lib/streak';
import type { PracticeLogEntry } from '@/context/ScalesContext';

const WEEKS = 15;
const LEVELS = [
  'bg-muted/70',
  'bg-primary/20',
  'bg-primary/40',
  'bg-primary/65',
  'bg-primary',
];

const levelFor = (minutes: number) => {
  if (minutes <= 0) return 0;
  if (minutes < 10) return 1;
  if (minutes < 25) return 2;
  if (minutes < 45) return 3;
  return 4;
};

interface PracticeHeatmapProps {
  log: PracticeLogEntry[];
}

const PracticeHeatmap: React.FC<PracticeHeatmapProps> = ({ log }) => {
  const { days, minutesByDay, activeDays, streak, last7 } = useMemo(() => {
    const today = startOfDay(new Date());
    const start = startOfWeek(subDays(today, (WEEKS - 1) * 7), { weekStartsOn: 1 });

    const minutesByDay = new Map<string, number>();
    for (const entry of log) {
      const key = localDayKey(entry.timestamp);
      // Untimed snapshots still count as practice, so they shade the day faintly.
      minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + (entry.durationMinutes || 1));
    }

    const days = Array.from({ length: WEEKS * 7 }, (_, index) => addDays(start, index)).filter(
      (day) => day <= today,
    );
    const practised = (day: Date) => minutesByDay.has(localDayKey(day));

    return {
      days,
      minutesByDay,
      activeDays: days.filter(practised).length,
      streak: computeStreak(log.map((entry) => entry.timestamp)),
      last7: Array.from({ length: 7 }, (_, index) => subDays(today, index)).filter(practised).length,
    };
  }, [log]);

  const hasData = log.length > 0;

  return (
    <Card className="surface h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarDays className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold">Consistency</CardTitle>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Last {WEEKS} weeks
            </p>
          </div>
        </div>
        <p className="sr-only">
          {activeDays} active practice {activeDays === 1 ? 'day' : 'days'} in the last {WEEKS} weeks.
        </p>
        <div className="flex items-center gap-3 text-right">
          <div>
            <p className="tnum text-lg font-black leading-none">{last7}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Last 7 days
            </p>
          </div>
          <div className="h-7 w-px bg-border/60" />
          <div>
            <p className="tnum flex items-center justify-end gap-1 text-lg font-black leading-none">
              <Flame className={cn('size-3.5', streak > 0 ? 'text-highlight' : 'text-muted-foreground/40')} />
              {streak}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Day streak
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-5">
        {hasData ? (
          <div className="space-y-3">
            <div
              className="grid grid-flow-col grid-rows-7 gap-1"
              style={{ gridTemplateColumns: `auto repeat(${WEEKS}, minmax(0, 1fr))` }}
            >
              {['Mon', '', 'Wed', '', 'Fri', '', ''].map((label, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="flex items-center pr-1.5 text-[10px] font-semibold leading-none text-muted-foreground"
                >
                  {label}
                </span>
              ))}
              {days.map((day) => {
                const key = localDayKey(day);
                const minutes = minutesByDay.get(key) ?? 0;
                return (
                  <div
                    key={key}
                    title={`${format(day, 'EEE d MMM')} — ${minutes > 0 ? `${minutes} min` : 'No practice'}`}
                    className={cn(
                      'aspect-square rounded-[3px] ring-1 ring-inset ring-foreground/[0.04] sm:aspect-auto sm:h-7 sm:rounded-md',
                      LEVELS[levelFor(minutes)],
                    )}
                  />
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="flex items-center justify-end gap-1 text-[10px] font-semibold text-muted-foreground"
            >
              <span className="mr-1">Less</span>
              {LEVELS.map((level) => (
                <span key={level} className={cn('size-2.5 rounded-[3px]', level)} />
              ))}
              <span className="ml-1">More</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/60 bg-muted/20 px-4 py-8 text-center">
            <p className="text-sm font-semibold">Your consistency map starts with one session.</p>
            <p className="text-xs text-muted-foreground">
              Every day you practise fills a square. Miss a day and the chain resets.
            </p>
            <Button asChild size="sm" variant="outline" className="mt-1 font-bold">
              <Link to="/">Start a session</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PracticeHeatmap;