"use client";

import { useMemo } from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer
} from 'recharts';
import { useScales } from '@/context/ScalesContext';
import { ARPEGGIO_TYPES, getGradeRequirements } from '@/lib/scales';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';

const TechniqueRadar = () => {
  const { scaleMasteryBPMMap, exerciseMasteryBPMMap } = useScales();

  const data = useMemo(() => {
    const requirements = getGradeRequirements(10);
    const stats = {
      Scales: { total: 0, mastered: 0 },
      Arpeggios: { total: 0, mastered: 0 },
      Dohnányi: { total: 0, mastered: 0 },
      Hanon: { total: 0, mastered: 0 }
    };

    requirements.forEach(req => {
      const bpm = req.type === 'scale' 
        ? (scaleMasteryBPMMap[req.scalePermutationId] || 0)
        : (exerciseMasteryBPMMap[req.exerciseId] || 0);
      
      const isMastered = bpm >= req.requiredBPM;
      
      let category: keyof typeof stats;
      if (req.type === 'dohnanyi') category = 'Dohnányi';
      else if (req.type === 'hanon') category = 'Hanon';
      else {
        const isArp = ARPEGGIO_TYPES.some(t => req.description.includes(t.replace(' Arpeggio', '')));
        category = isArp ? 'Arpeggios' : 'Scales';
      }

      stats[category].total++;
      if (isMastered) stats[category].mastered++;
    });

    return Object.entries(stats).map(([subject, val]) => ({
      subject,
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
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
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