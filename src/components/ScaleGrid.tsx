import React, { useState, useMemo } from 'react';
import { useScales, ScaleStatus } from '@/context/ScalesContext';
import { 
  KEYS, SCALE_TYPES, ARPEGGIO_TYPES, ScaleItem, ARTICULATIONS, TEMPO_LEVELS, 
  DIRECTION_TYPES, HAND_CONFIGURATIONS, RHYTHMIC_PERMUTATIONS, ACCENT_DISTRIBUTIONS, OCTAVE_CONFIGURATIONS,
  getScalePermutationId, getTempoLevelBPMThreshold, cleanString
} from '@/lib/scales';
import { cn } from '@/lib/utils';
import { Check, Minus, Clock, Search } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ScaleDetailDialog from './ScaleDetailDialog';

const getStatusIcon = (status: ScaleStatus) => {
  switch (status) {
    case 'mastered':
      return <Check />;
    case 'practiced':
      return <Clock />;
    case 'untouched':
    default:
      return <Minus />;
  }
};

const getStatusClasses = (status: ScaleStatus) => {
  switch (status) {
    case 'mastered':
      return 'border-success/40 bg-success/10 text-success hover:bg-success/15 hover:text-success';
    case 'practiced':
      return 'border-warning/40 bg-warning/10 text-warning hover:bg-warning/15 hover:text-warning';
    case 'untouched':
    default:
      return 'border-border/60 bg-transparent text-muted-foreground hover:border-primary/30 hover:bg-muted/60 hover:text-foreground';
  }
};

const getOverallStatus = (scaleItem: ScaleItem, scaleMasteryBPMMap: Record<string, number>): ScaleStatus => {
  let masteredCount = 0;
  let practicedCount = 0;
  let totalCombinations = 0;
  
  const PROFESSIONAL_TEMPO = TEMPO_LEVELS[3];
  const REQUIRED_BPM_FOR_FULL_MASTERY = getTempoLevelBPMThreshold(PROFESSIONAL_TEMPO);

  ARTICULATIONS.forEach(articulation => {
    DIRECTION_TYPES.forEach(direction => {
      HAND_CONFIGURATIONS.forEach(handConfig => {
        RHYTHMIC_PERMUTATIONS.forEach(rhythm => {
          ACCENT_DISTRIBUTIONS.forEach(accent => {
            OCTAVE_CONFIGURATIONS.forEach(octaves => {
              const permutationId = getScalePermutationId(
                scaleItem.id, 
                articulation, 
                direction, 
                handConfig,
                rhythm, 
                accent,
                octaves
              );
              
              let highestBPM = scaleMasteryBPMMap[permutationId] || 0;

              if (handConfig === "Left hand only" || handConfig === "Right hand only") {
                const legacyHandConfig = "Hands separately";
                const legacyId = `${scaleItem.id}-${cleanString(articulation)}-${cleanString(direction)}-${cleanString(legacyHandConfig)}-${cleanString(rhythm)}-${cleanString(accent)}-${cleanString(octaves)}`;
                const legacyBPM = scaleMasteryBPMMap[legacyId] || 0;
                highestBPM = Math.max(highestBPM, legacyBPM);
              }

              totalCombinations++;
              
              if (highestBPM >= REQUIRED_BPM_FOR_FULL_MASTERY) {
                masteredCount++;
              } else if (highestBPM > 0) {
                practicedCount++;
              }
            });
          });
        });
      });
    });
  });

  if (totalCombinations === 0) return 'untouched';
  if (masteredCount === totalCombinations) return 'mastered';
  if (masteredCount > 0 || practicedCount > 0) return 'practiced';
  return 'untouched';
};

const ScaleCell = React.forwardRef<HTMLButtonElement, { item: ScaleItem; status: ScaleStatus }>(({ item, status, ...props }, ref) => {
  const statusText = status === 'mastered' ? 'Mastered' : status === 'practiced' ? 'In progress' : 'Untouched';

  return (
    <Button
      ref={ref}
      variant="outline"
      className={cn(
        "h-10 w-full rounded-md px-2 transition-colors duration-150",
        getStatusClasses(status)
      )}
      aria-label={`${item.key} ${item.type} status: ${statusText}. Click for details.`}
      {...props}
    >
      {getStatusIcon(status)}
      {status !== 'untouched' && <span className="hidden text-xs font-semibold sm:inline">{statusText}</span>}
    </Button>
  );
});

ScaleCell.displayName = "ScaleCell";

const ScaleGrid = () => {
  const { allScales, scaleMasteryBPMMap } = useScales();
  const [searchQuery, setSearchQuery] = useState('');

  // Each status scans every permutation, so compute once per mastery change, not per keystroke.
  const statusByScaleId = useMemo(() => {
    const practised = Object.keys(scaleMasteryBPMMap).filter((id) => scaleMasteryBPMMap[id] > 0);
    return Object.fromEntries(
      allScales.map((item): [string, ScaleStatus] => [
        item.id,
        practised.some((id) => id.startsWith(`${item.id}-`))
          ? getOverallStatus(item, scaleMasteryBPMMap)
          : 'untouched',
      ]),
    );
  }, [allScales, scaleMasteryBPMMap]);

  const scaleTypes = useMemo(() => [...SCALE_TYPES, ...ARPEGGIO_TYPES], []);

  const filteredKeys = useMemo(() => {
    if (!searchQuery) return KEYS;
    const matches = KEYS.filter(key => key.toLowerCase().includes(searchQuery.toLowerCase()));
    // A type search ("minor") matches no key; keep every row and filter columns instead.
    return matches.length > 0 ? matches : KEYS;
  }, [searchQuery]);

  const filteredTypes = useMemo(() => {
    if (!searchQuery) return scaleTypes;
    const matchesKey = KEYS.some(key => key.toLowerCase().includes(searchQuery.toLowerCase()));
    if (matchesKey) return scaleTypes;
    return scaleTypes.filter(type => type.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery, scaleTypes]);

  const isEmpty = filteredKeys.length === 0 || filteredTypes.length === 0;

  const getScaleItem = (key: string, type: string): ScaleItem | undefined => {
    if (type === "Chromatic") {
      return key === "C" ? allScales.find(s => s.type === "Chromatic") : undefined;
    }
    return allScales.find(s => s.key === key && s.type === type);
  };

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search keys or scale types..."
          aria-label="Search keys or scale types"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>
      <p className="sr-only" role="status">
        {isEmpty ? 0 : filteredKeys.length} of {KEYS.length} keys shown
      </p>

      {!isEmpty && (
      <div className="surface overflow-x-auto">
        <table className="min-w-full divide-y divide-border/60">
          <caption className="sr-only">Mastery status by key and scale type. Activate a cell for details.</caption>
          <thead>
            <tr className="bg-muted/50">
              <th scope="col" className="sticky left-0 z-10 px-4 py-2 text-left text-xs font-medium text-muted-foreground border-r bg-muted">Key</th>
              {filteredTypes.map(type => (
                <th key={type} scope="col" className="px-4 py-2 min-w-[104px] text-center text-xs font-medium text-muted-foreground">
                  {type.replace(' Minor', ' Min').replace(' Major', ' Maj').replace(' Arpeggio', ' Arp')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredKeys.map(key => (
              <tr key={key} className="hover:bg-muted/40 transition-colors">
                <th scope="row" className="sticky left-0 z-10 px-4 py-2 text-left whitespace-nowrap text-sm font-medium bg-card border-r">
                  {key}
                </th>
                {filteredTypes.map(type => {
                  const item = getScaleItem(key, type);
                  if (type === "Chromatic" && key !== "C") return <td key={type} className="px-1.5 py-1.5"></td>;
                  if (!item) return <td key={type} className="px-1.5 py-1.5"></td>;

                  const status = statusByScaleId[item.id];
                  const statusText = status === 'mastered' ? 'Mastered' : status === 'practiced' ? 'In progress' : 'Untouched';

                  return (
                    <td key={type} className="px-1.5 py-1.5">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <ScaleDetailDialog scaleItem={item}>
                            <ScaleCell item={item} status={status} />
                          </ScaleDetailDialog>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-bold">{item.key} {item.type}</p>
                          <p>Status: <span className={cn(status === 'mastered' ? 'text-success' : status === 'practiced' ? 'text-warning' : 'text-muted-foreground')}>{statusText}</span></p>
                        </TooltipContent>
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
      {isEmpty && (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
          <Search className="h-6 w-6 opacity-50" />
          <p className="text-sm">No keys or scale types match &ldquo;{searchQuery}&rdquo;</p>
        </div>
      )}
    </div>
  );
};

export default ScaleGrid;