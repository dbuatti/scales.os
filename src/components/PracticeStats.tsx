import { useMemo } from 'react';
import { Activity, Calendar, Clock, Flame } from 'lucide-react';
import { useScales } from '@/context/ScalesContext';
import { Card, CardContent } from '@/components/ui/card';
import { getGradeRequirements } from '@/lib/scales';
import { isRequirementMet } from '@/lib/mastery';
import { cn } from '@/lib/utils';

const formatMinutes = (total: number) => {
  if (total < 60) return `${total}m`;
  const minutes = total % 60;
  return `${Math.floor(total / 60)}h${minutes > 0 ? ` ${minutes}m` : ''}`;
};

const PracticeStats = () => {
  const { log, streak, scaleMasteryBPMMap, exerciseMasteryBPMMap } = useScales();

  const masteryPercentage = useMemo(() => {
    const requirements = getGradeRequirements(10);
    const met = requirements.filter((req) =>
      isRequirementMet(req, scaleMasteryBPMMap, exerciseMasteryBPMMap),
    ).length;
    // One decimal below 10%: the full curriculum is large, and early wins should show.
    const percentage = (met / requirements.length) * 100;
    return percentage < 10 ? Math.floor(percentage * 10) / 10 : Math.floor(percentage);
  }, [scaleMasteryBPMMap, exerciseMasteryBPMMap]);

  const totalMinutes = log.reduce((sum, entry) => sum + entry.durationMinutes, 0);
  const timedSessions = log.filter((entry) => entry.durationMinutes > 0).length;
  const days = streak.current_streak;

  const stats = [
    {
      icon: Activity,
      value: masteryPercentage > 0 ? `${masteryPercentage}%` : '—',
      label: masteryPercentage > 0 ? 'Overall mastery' : 'Getting started',
      tone: 'bg-primary/10 text-primary ring-primary/10',
    },
    {
      icon: Flame,
      value: days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : '—',
      label: days > 0 ? 'Practice streak' : 'Start your streak',
      tone: 'bg-highlight/10 text-highlight ring-highlight/15',
    },
    {
      icon: Clock,
      value: formatMinutes(totalMinutes),
      label: 'Total time',
      tone: 'bg-primary/[0.07] text-primary/80 ring-primary/10',
    },
    {
      icon: Calendar,
      value: timedSessions,
      label: 'Timed sessions',
      tone: 'bg-foreground/[0.06] text-foreground/70 ring-foreground/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {stats.map(({ icon: Icon, value, label, tone }, index) => (
        <Card
          key={index}
          style={{ animationDelay: `${index * 60}ms` }}
          className="surface animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300"
        >
          <CardContent className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
            <div className={cn('rounded-xl p-2.5 ring-1 ring-inset sm:p-3', tone)}>
              <Icon className="size-5 sm:size-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="tnum text-2xl font-black tracking-tight">{value}</p>
              <p className="text-[10px] font-bold uppercase leading-tight tracking-widest text-muted-foreground">
                {label}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default PracticeStats;
