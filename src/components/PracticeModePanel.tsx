import React from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Check, Clock, Timer, TrendingUp, Trophy, Volume2, Play, Square, AlertTriangle } from 'lucide-react';
import { cn, getScaleFamilyClasses, type ScaleFamily } from '@/lib/utils';
import HandPill from './HandPill';
import { usePracticeTransport } from '@/context/PracticeTransportContext';
import { useMetronome } from '@/context/MetronomeContext';

interface PracticeModePanelProps {
  title: string;
  meta: string;
  currentBpm: number;
  targetBpm: number | null;
  exerciseBestBpm: number;
  overallBestBpm: number;
  masteryPercentage: number;
  remainingBpm: number;
  onSave: () => void;
  canSave: boolean;
  /** Plateau detection from nextFocus */
  plateau?: boolean;
  plateauMessage?: string;
  /** Recency indicator from nextFocus */
  recentlyPracticed?: boolean;
  /** Hybrid colour coding: solid family background + hand pill. */
  family?: ScaleFamily;
  handConfig?: string;
}

const formatTimer = (total: number) => {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

/** Active session view: one exercise, one tempo, one obvious next action. */
const PracticeModePanel: React.FC<PracticeModePanelProps> = ({
  title,
  meta,
  currentBpm,
  targetBpm,
  exerciseBestBpm,
  overallBestBpm,
  masteryPercentage,
  remainingBpm,
  onSave,
  canSave,
  plateau,
  plateauMessage,
  recentlyPracticed,
  family,
  handConfig,
}) => {
  const { sessionSeconds, endPractice } = usePracticeTransport();
  const { isRunning, toggleRun, isMuted, toggleMuted, volume, setVolume } = useMetronome();
  const familyTone = family ? getScaleFamilyClasses(family) : null;

  return (
    <section className={cn('relative overflow-hidden rounded-2xl bg-primary px-6 py-8 text-primary-foreground shadow-md sm:px-9 sm:py-10', familyTone?.solidBg)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-40 size-[28rem] rounded-full bg-white/10 blur-3xl"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="size-2 rounded-full bg-white/80" aria-hidden="true" />
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/80">
            Practice mode
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={endPractice}
          className="h-10 gap-1.5 px-3 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          Finish practice
        </Button>
      </div>

      <div className="relative mt-9 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
        <div className="min-w-0 space-y-8">
          <div className="space-y-2">
            <h2 className="font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl">
              {title}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-white/70">{meta}</p>
              {handConfig && <HandPill handConfig={handConfig} />}
            </div>
          </div>

          {/* Plateau warning */}
          {plateau && plateauMessage && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
              <div className="flex items-start gap-2">
                <AlertTriangle className="size-4 shrink-0 mt-0.5 text-warning" />
                <div>
                  <p className="font-bold text-warning">Plateau detected</p>
                  <p className="text-xs text-warning/80 mt-0.5">{plateauMessage}</p>
                </div>
              </div>
            </div>
          )}

          {/* Recently practiced indicator */}
          {recentlyPracticed && !plateau && (
            <div className="rounded-lg border border-white/20 bg-white/5 p-3 text-sm">
              <div className="flex items-center gap-2 text-white/80">
                <Clock className="size-4 shrink-0 text-white/70" aria-hidden="true" />
                <p className="font-bold">Practised recently</p>
                <p className="text-xs text-white/60 ml-2">Consider switching to a different permutation for interleaved practice.</p>
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">
                  Current tempo
                </p>
                <p className="tnum mt-1 text-7xl font-black leading-none tracking-tight sm:text-8xl">
                  {currentBpm}
                </p>
                <p className="mt-2 text-sm font-bold text-white/70">BPM</p>
              </div>
              {targetBpm && (
                <div className="text-left sm:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">
                    Next milestone
                  </p>
                  <p className="tnum mt-1 text-3xl font-black tracking-tight">{targetBpm} BPM</p>
                  <p className="mt-1 text-xs font-bold text-white/70">
                    {remainingBpm > 0 ? `${remainingBpm} BPM to go` : 'Reached'}
                  </p>
                </div>
              )}
            </div>

            <Progress
              value={masteryPercentage}
              className="mt-5 h-2 border-white/10 bg-white/15 [&>div]:bg-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <TrendingUp className="size-4 text-white/70" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Exercise best
                </p>
                <p className="tnum text-lg font-black leading-tight">{exerciseBestBpm > 0 ? `${exerciseBestBpm} BPM` : '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <Trophy className="size-4 text-white/70" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  All-time best
                </p>
                <p className="tnum text-lg font-black leading-tight">{overallBestBpm} BPM</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={onSave}
              disabled={!canSave}
              className="h-12 bg-white px-6 font-bold text-primary hover:bg-white/90"
            >
              <Check className="mr-1.5 size-4" />
              Save progress
            </Button>
            <p className="text-xs text-white/60">S or Enter also saves a snapshot · Space starts and stops the click.</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/10 p-5 backdrop-blur-sm space-y-5">
          {/* Metronome — large, obvious play/stop */}
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">Metronome</p>
            <Button
              onClick={toggleRun}
              size="lg"
              className={cn(
                'w-full h-16 rounded-xl font-bold tracking-wide text-lg focus-scale',
                isRunning
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-destructive/25'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/25'
              )}
            >
              {isRunning ? (
                <>
                  <Square className="mr-2 size-5" />
                  STOP
                </>
              ) : (
                <>
                  <Play className="mr-2 size-5" />
                  START
                </>
              )}
            </Button>
            <div className="flex items-center justify-between gap-3 text-xs text-white/60">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleMuted}
                className="h-10 min-w-10 px-3 text-white/70 hover:bg-white/10 hover:text-white"
              >
                {isMuted ? 'Unmute' : 'Mute'}
              </Button>
              <div className="flex items-center gap-2 flex-1">
                <Volume2 className="size-3.5 text-white/50" />
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={Math.round(volume * 100)}
                  onChange={(e) => setVolume(Number(e.target.value) / 100)}
                  className="flex-1 h-2 accent-primary"
                  aria-label="Metronome volume"
                />
                <span className="tnum w-10 text-right">{Math.round(volume * 100)}%</span>
              </div>
            </div>
          </div>

          {/* Session timer */}
          <div className="border-t border-white/15 pt-5 space-y-2">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">
              <Timer className="size-3.5" />
              This session
            </p>
            <p className="tnum text-5xl font-black leading-none tracking-tight">
              {formatTimer(sessionSeconds)}
            </p>
            <p className="text-xs font-medium text-white/60">
              Recorded when you save your progress.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PracticeModePanel;
