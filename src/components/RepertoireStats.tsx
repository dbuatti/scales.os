import { useMemo } from 'react';
import { useScales } from '@/context/ScalesContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, Clock, Target, Calendar, ListChecks } from 'lucide-react';
import { format } from 'date-fns';

const RepertoireStats = () => {
  const { log } = useScales();

  const stats = useMemo(() => {
    const repertoireEntries = log.filter((entry) =>
      entry.itemsPracticed.some((item) => item.type === 'repertoire'),
    );
    const items = repertoireEntries.flatMap((entry) =>
      entry.itemsPracticed.filter((item) => item.type === 'repertoire'),
    );

    const titleCounts: Record<string, number> = {};
    items.forEach((item) => {
      const name = item.repertoireName || 'Unnamed';
      titleCounts[name] = (titleCounts[name] || 0) + 1;
    });

    const topTitles = Object.entries(titleCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const lastSession =
      repertoireEntries.length > 0
        ? Math.max(...repertoireEntries.map((entry) => entry.timestamp))
        : null;

    const atTarget = items.filter(
      (item) =>
        typeof item.repertoireBpmTarget === 'number' &&
        typeof item.practicedBPM === 'number' &&
        item.practicedBPM >= item.repertoireBpmTarget,
    ).length;

    return {
      sessions: repertoireEntries.length,
      minutes: repertoireEntries.reduce(
        (sum, entry) => sum + entry.durationMinutes,
        0,
      ),
      distinctTitles: Object.keys(titleCounts).length,
      topTitles,
      lastSession,
      atTarget,
      totalItems: items.length,
    };
  }, [log]);

  return (
    <Card className="surface">
      <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 pb-3">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <BookOpen className="size-4" />
        </div>
        <div>
          <CardTitle className="text-sm font-bold">Repertoire</CardTitle>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Method-book practice
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pb-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary ring-1 ring-inset ring-primary/10">
              <BookOpen className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-black tracking-tight tabular-nums">{stats.distinctTitles}</p>
              <p className="text-[10px] font-bold uppercase leading-tight tracking-widest text-muted-foreground">Titles</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
            <div className="rounded-lg bg-highlight/10 p-2 text-highlight ring-1 ring-inset ring-highlight/15">
              <Calendar className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-black tracking-tight tabular-nums">{stats.sessions}</p>
              <p className="text-[10px] font-bold uppercase leading-tight tracking-widest text-muted-foreground">Sessions</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
            <div className="rounded-lg bg-primary/[0.07] p-2 text-primary/80 ring-1 ring-inset ring-primary/10">
              <Clock className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-black tracking-tight tabular-nums">{stats.minutes}m</p>
              <p className="text-[10px] font-bold uppercase leading-tight tracking-widest text-muted-foreground">Time</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
            <div className="rounded-lg bg-success/10 p-2 text-success ring-1 ring-inset ring-success/15">
              <Target className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-black tracking-tight tabular-nums">
                {stats.totalItems > 0 ? `${stats.atTarget}/${stats.totalItems}` : '—'}
              </p>
              <p className="text-[10px] font-bold uppercase leading-tight tracking-widest text-muted-foreground">At target</p>
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5" />
            Most practiced
          </p>
          {stats.lastSession && (
            <p className="mb-3 text-xs text-muted-foreground">
              Last practiced{' '}
              <span className="font-semibold text-foreground">
                {format(new Date(stats.lastSession), 'MMM d, yyyy')}
              </span>
            </p>
          )}
          {stats.topTitles.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No repertoire practice yet. Open a method book in the Repertoire panel and log a
              session.
            </p>
          ) : (
            <div className="space-y-2">
              {stats.topTitles.map(([title, count]) => (
                <div
                  key={title}
                  className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 px-3 py-2"
                >
                  <span className="truncate text-sm font-medium" title={title}>{title}</span>
                  <span className="ml-3 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {count} time{count === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RepertoireStats;