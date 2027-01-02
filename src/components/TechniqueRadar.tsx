"use client";

import { useMemo } from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer
} from 'recharts';
import { useScales } from '@/context/ScalesContext';
import { getGradeRequirements } from '@/lib/scales';
import { getRequirementCategory, isRequirementMet, type TechniqueCategory } from '@/lib/mastery';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';

const TechniqueRadar = () => {
  const { scaleMasteryBPMMap, exerciseMasteryBPMMap } = useScales();

  const data = useMemo(() => {
    const requirements = getGradeRequirements(10);
    const stats: Record<TechniqueCategory, { label: string; total: number; mastered: number }> = {
      scale: { label: 'Scales', total: 0, mastered: 0 },
      arpeggio: { label: 'Arpeggios', total: 0, mastered: 0 },
      dohnanyi: { label: 'Dohnányi', total: 0, mastered: 0 },
      hanon: { label: 'Hanon', total: 0, mastered: 0 },
    };

    requirements.forEach(req => {
      const bucket = stats[getRequirementCategory(req)];
      bucket.total++;
      if (isRequirementMet(req, scaleMasteryBPMMap, exerciseMasteryBPMMap)) bucket.mastered++;
    });

    return Object.values(stats).map(val => ({
      subject: val.label,
      A: val.total > 0 ? Math.round((val.mastered / val.total) * 100) : 0,
      fullMark: 100,
    }));
  }, [scaleMasteryBPMMap, exerciseMasteryBPMMap]);

  return (
    <Card className="surface">
      <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 pb-3">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Target className="size-4" />
        </div>
        <div>
          <CardTitle className="text-sm font-bold">Technique mastery</CardTitle>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Grade 10 readiness
          </p>
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="60%" data={data}>
              <defs>
                <radialGradient id="radarGradient" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.12} />
                </radialGradient>
              </defs>
              <PolarGrid stroke="hsl(var(--primary) / 0.2)" />
              <PolarAngleAxis 
                dataKey="subject" 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 600 }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Mastery"
                dataKey="A"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#radarGradient)"
                dot={{ r: 3, fill: 'hsl(var(--primary))', strokeWidth: 0 }}
                animationDuration={700}
                animationEasing="ease-out"
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default TechniqueRadar;