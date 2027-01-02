import { useScales, type PracticeLogItem } from '@/context/ScalesContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Clock, History } from 'lucide-react';
import { cn, getCategoryColorClasses, getShortHandLabel } from '@/lib/utils';
import { formatScaleId } from '@/lib/mastery';

const describeItem = (item: PracticeLogItem): { title: string; details: string[] } => {
  const bpm = (value?: number) => (value ? `${value} BPM` : '');
  const describe = (title: string, ...details: (string | undefined)[]) => ({
    title,
    details: details.filter((detail): detail is string => Boolean(detail)),
  });

  switch (item.type) {
    case 'scale':
      return describe(
        item.scaleId ? formatScaleId(item.scaleId) : 'Scale',
        bpm(item.practicedBPM),
        item.articulation,
        item.handConfig && getShortHandLabel(item.handConfig),
        item.octaves?.replace(/\s*\(.*\)/, ''),
      );
    case 'repertoire':
      return describe(
        item.repertoireName || 'Repertoire',
        bpm(item.repertoireBpmTarget),
        item.repertoirePage ? `Page ${item.repertoirePage}` : '',
      );
    case 'hanon':
      return describe(item.hanonName || 'Hanon', bpm(item.hanonBpmTarget));
    default:
      return describe(item.dohnanyiName || 'Dohnányi', bpm(item.bpmTarget));
  }
};

/** Auto-written snapshot notes only repeat the item beneath them. */
const isGeneratedNote = (notes: string) => /^(Repertoire )?Snapshot: /.test(notes);

const PracticeLog = () => {
  const { log } = useScales();

  if (log.length === 0) {
    return (
      <Card className="surface">
        <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border/60 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <History className="h-5 w-5" />
          </div>
          <CardTitle className="text-sm font-bold">Practice history</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center gap-3 p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Clock className="h-6 w-6" />
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            No sessions logged yet. Your completed practice sessions will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="surface">
      <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border/60 p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <History className="h-5 w-5" />
        </div>
        <CardTitle className="text-sm font-bold">Practice history</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <ScrollArea className="h-[min(600px,65vh)] w-full">
          <div className="space-y-5 pr-4">
            {log.map(entry => (
              <div
                key={entry.id}
                className={cn(
                  'border-b border-border/60 pb-5 last:border-b-0 last:pb-0',
                                  )}
              >
                <div className="flex mb-2 items-baseline justify-between gap-3">
                  <p className="font-bold text-foreground">
                    {entry.durationMinutes > 0
                      ? `${entry.durationMinutes}m focused session`
                      : 'Practice snapshot'}
                  </p>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {format(entry.timestamp, 'd MMM yyyy, HH:mm')}
                  </span>
                </div>
                
                {entry.notes && !(entry.itemsPracticed.length > 0 && isGeneratedNote(entry.notes)) && (
                  <p className="text-sm mb-3 text-muted-foreground">
                    {entry.notes}
                  </p>
                )}

                {entry.itemsPracticed.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {entry.itemsPracticed.map((item, index) => {
                      const { title, details } = describeItem(item);
                      return (
                        <li
                          key={index}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-xs',
                            getCategoryColorClasses(item.type === 'scale' ? `${title} scale` : item.type),
                          )}
                        >
                          <p className="font-bold">{title}</p>
                          {details.length > 0 && (
                            <p className="mt-0.5 font-medium tabular-nums">{details.join(' · ')}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default PracticeLog;
