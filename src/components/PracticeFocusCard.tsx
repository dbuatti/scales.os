import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, AlertTriangle, Clock, RotateCcw } from 'lucide-react';
import { cn, getScaleFamilyClasses, type ScaleFamily } from '@/lib/utils';
import HandPill from './HandPill';

interface PracticeFocusCardProps {
  title: string;
  meta: string;
  bpm: number;
  targetBpm: number | null;
  onStart: () => void;
  suggestionLabel?: string | null;
  onLoadSuggestion?: () => void;
  isEngagingSuggestion?: boolean;
  /** New: plateau detection from nextFocus */
  plateau?: boolean;
  plateauMessage?: string;
  /** New: recency indicator from nextFocus */
  recentlyPracticed?: boolean;
  /** Review item indicator */
  isReview?: boolean;
  daysOverdue?: number;
  /** Hybrid colour coding: scale family wash + coloured type word. */
  family?: ScaleFamily;
  /** Hybrid colour coding: hand pill (L / R / L+R). Meta should omit the hand segment when set. */
  handConfig?: string;
}

/** The landing view: one exercise, one tempo, one obvious next action. */
const PracticeFocusCard: React.FC<PracticeFocusCardProps> = ({
  title,
  meta,
  bpm,
  targetBpm,
  onStart,
  suggestionLabel,
  onLoadSuggestion,
  isEngagingSuggestion,
  plateau,
  plateauMessage,
  recentlyPracticed,
  isReview,
  daysOverdue,
  family,
  handConfig,
}) => {
  const familyTone = family ? getScaleFamilyClasses(family) : null;
  const titleParts = title.split(' ');
  const keyPart = titleParts[0];
  const typePart = titleParts.slice(1).join(' ');

  return (
  <section className={cn('relative overflow-hidden rounded-2xl border border-primary/15 bg-primary/[0.06] px-6 py-7 shadow-sm sm:px-8 sm:py-9', familyTone?.wash)}>
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute -right-24 -top-28 size-72 rounded-full bg-primary/10 blur-3xl', familyTone?.blob)}
    />
    <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className={cn('text-[11px] font-bold uppercase tracking-[0.22em] text-primary', familyTone?.eyebrow)}>
            {isReview ? "Review due" : "Today's focus"}
          </p>
          {isReview && (
            <span className="flex items-center gap-1 rounded-full border border-highlight/25 bg-highlight/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-highlight">
              <RotateCcw className="size-3" />
              {daysOverdue && daysOverdue > 0 ? `${daysOverdue}d overdue` : "Scheduled"}
            </span>
          )}
          {recentlyPracticed && !isReview && (
            <span className="rounded-full border border-warning/20 bg-warning/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-warning flex items-center gap-1">
              <Clock className="size-3" />
              Practised recently
            </span>
          )}
          {!recentlyPracticed && !isReview && (
            <span className="rounded-full border border-primary/20 bg-background/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Ready
            </span>
          )}
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-4xl leading-[1.05] tracking-[-0.02em] text-foreground sm:text-5xl">
            {familyTone && typePart ? (
              <>
                {keyPart} <span className={familyTone.word}>{typePart}</span>
              </>
            ) : (
              title
            )}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-muted-foreground sm:text-base">{meta}</p>
            {handConfig && <HandPill handConfig={handConfig} />}
          </div>
        </div>
        
        {/* Plateau warning */}
        {plateau && plateauMessage && (
          <div className={cn(
            'rounded-lg border p-3 text-sm',
            'border-warning/30 bg-warning/5 text-warning'
          )}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Plateau detected</p>
                <p className="text-xs text-warning/80 mt-0.5">{plateauMessage}</p>
              </div>
            </div>
          </div>
        )}
        
        {suggestionLabel && onLoadSuggestion && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLoadSuggestion}
            disabled={isEngagingSuggestion}
            className="h-auto min-h-10 max-w-full whitespace-normal border-primary/20 bg-background/70 px-3 py-2 text-left text-xs font-bold text-primary hover:bg-background hover:text-primary focus-scale"
          >
            <Sparkles className="size-3.5" />
            Use suggested: {suggestionLabel}
            <ArrowRight className="size-3.5" />
          </Button>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-5 sm:flex-row sm:items-end lg:gap-8">
        <div className="sm:text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
            Current tempo
          </p>
          <p className="tnum mt-1 text-5xl font-black leading-none tracking-tight text-foreground">
            {bpm}
          </p>
          <p className="mt-1 text-xs font-bold text-muted-foreground">
            {targetBpm ? `Target ${targetBpm} BPM` : 'BPM'}
          </p>
        </div>
        <Button size="lg" onClick={onStart} className="h-12 px-6 text-sm font-bold focus-scale">
          Start practising
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  </section>
  );
};

export default PracticeFocusCard;
