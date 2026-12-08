import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useGlobalBPM } from '@/context/GlobalBPMContext';
import { useMetronome } from '@/context/MetronomeContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { GripVertical, Minimize2, Maximize2, Target, Save, FileText, ChevronDown, ChevronUp, Play } from "lucide-react";
import Metronome from './Metronome';
import { Input } from '@/components/ui/input';

// Keep the panel clear of the sticky app header when dragged.
const MIN_TOP = 72;

interface FloatingTempoIndicatorProps {
  exerciseLabel: string;
  targetBpm: number;
  timeSignature: string;
  page: number;
  pageCount: number;
  mode: string;
  beatsPerMeasure: number;
  onLog: () => void;
  snapshotCount?: number;
  onTargetBpmChange?: (bpm: number) => void;
}

const FloatingTempoIndicator: React.FC<FloatingTempoIndicatorProps> = ({
  exerciseLabel,
  targetBpm,
  timeSignature,
  page,
  pageCount,
  mode,
  beatsPerMeasure,
  onLog,
  snapshotCount = 0,
  onTargetBpmChange,
}) => {
  const { currentBPM } = useGlobalBPM();
  const { isRunning, toggleRun, setBeatsPerMeasure } = useMetronome();
  const panelRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [collapsed, setCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [targetDraft, setTargetDraft] = useState(String(targetBpm));

  useEffect(() => {
    setTargetDraft(String(targetBpm));
  }, [targetBpm]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    setBeatsPerMeasure(beatsPerMeasure);
    return () => setBeatsPerMeasure(4);
  }, [beatsPerMeasure, setBeatsPerMeasure]);

  const onPointerDown = useCallback((event: React.PointerEvent) => {
    if (!panelRef.current) return;
    event.preventDefault();
    const rect = panelRef.current.getBoundingClientRect();
    dragOffsetRef.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };

    const handleMove = (moveEvent: PointerEvent) => {
      const offset = dragOffsetRef.current;
      if (!offset) return;
      const width = panelRef.current?.offsetWidth ?? 300;
      const height = panelRef.current?.offsetHeight ?? 120;
      const maxX = window.innerWidth - width - 8;
      const maxY = window.innerHeight - height - 8;
      setPosition({
        x: Math.min(maxX, Math.max(0, moveEvent.clientX - offset.dx)),
        y: Math.min(maxY, Math.max(MIN_TOP, moveEvent.clientY - offset.dy)),
      });
    };

    const handleUp = () => {
      dragOffsetRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        if (!prev) return prev;
        const width = panelRef.current?.offsetWidth ?? 300;
        const height = panelRef.current?.offsetHeight ?? 120;
        return {
          x: Math.min(prev.x, Math.max(0, window.innerWidth - width - 8)),
          y: Math.max(MIN_TOP, Math.min(prev.y, window.innerHeight - height - 8)),
        };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const style: React.CSSProperties = position
    ? { left: position.x, top: position.y }
    : { right: 24, bottom: isMobile ? 96 : 32 };

  // Color based on metronome state
  const ringColor = isRunning ? 'border-success/50' : 'border-border/60';
  const bgColor = isRunning ? 'bg-card/95' : 'bg-card/90';

  if (collapsed) {
    return (
      <div
        ref={panelRef}
        style={style}
        className={cn(
          'fixed z-[55] flex cursor-grab items-center gap-2 rounded-full border px-3 py-2 shadow-lg  active:cursor-grabbing',
          bgColor,
          ringColor,
        )}
        onPointerDown={onPointerDown}
      >
        {/* Circular start/stop — BPM is the button */}
        <button
          className={cn(
            'relative flex items-center justify-center rounded-full border transition-all duration-200 w-14 h-14 font-black tabular-nums text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            isRunning
              ? 'scale-105 border-success bg-success text-success-foreground  shadow-success/20'
              : 'border-border/60 bg-card/80 text-foreground hover:scale-105 hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98]',
          )}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={toggleRun}
          aria-label={isRunning ? 'Stop metronome' : 'Start metronome'}
        >
          {!isRunning && (
            <Play className="pointer-events-none absolute left-[3px] h-4 w-4 fill-current" />
          )}
          {currentBPM}
          {isRunning && (
            <div className="pointer-events-none absolute inset-[-4px] rounded-full border border-success/40 animate-ping" />
          )}
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 text-success hover:bg-success/10 hover:text-success"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onLog(); }}
          aria-label="Log snapshot"
          title="Log snapshot"
        >
          <Save className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 text-muted-foreground"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setCollapsed(false)}
          aria-label="Expand"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      style={style}
      className={cn(
        'fixed z-[45] overflow-hidden rounded-2xl border border-border/60 shadow-lg  transition-all duration-200',
        expanded ? 'w-[min(480px,calc(100vw-48px))]' : 'w-[min(340px,calc(100vw-48px))]',
        bgColor,
      )}
    >
      {/* Header - drag handle */}
      <div
        onPointerDown={onPointerDown}
        className={cn(
          'flex items-center justify-between gap-2 px-3 py-1.5 cursor-grab active:cursor-grabbing touch-none border-b border-border/40',
          isRunning ? 'bg-success/10' : 'bg-muted/40'
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
          <span className="truncate text-[10px] font-bold uppercase tracking-wider text-muted-foreground" title={exerciseLabel}>
            {exerciseLabel}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 text-muted-foreground"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setExpanded(!expanded)}
            aria-label={expanded ? 'Collapse' : 'Expand'}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 text-muted-foreground"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed(true)}
            aria-label="Minimize"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Main content - horizontal layout */}
      <div className="p-3 space-y-3">
        {/* Top row: Circle + BPM + Target + Controls */}
        <div className="flex items-center gap-3">
          {/* Circular start/stop — BPM is the button */}
          <button
            className={cn(
              'relative flex items-center justify-center rounded-full border transition-all duration-200 shrink-0 w-16 h-16 text-xl font-black tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isRunning
                ? 'scale-105 border-success bg-success text-success-foreground  shadow-success/20'
                : 'border-border/60 bg-card/80 text-foreground hover:scale-105 hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98]',
            )}
            onClick={toggleRun}
            aria-label={isRunning ? 'Stop metronome' : 'Start metronome'}
          >
            {currentBPM}
            {isRunning && (
              <div className="pointer-events-none absolute inset-[-4px] rounded-full border border-success/40 animate-ping" />
            )}
          </button>

          {/* Goal column — tempo itself is edited by the metronome below when expanded */}
          <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <p className="text-[10px] text-muted-foreground">
            Expand for tempo controls · Log a snapshot to auto-nudge +3
          </p>

          {/* Target BPM - editable */}
            <div className="flex items-center gap-1.5 text-xs" title="Set your goal BPM for this exercise. Auto-nudge caps at this + 2 BPM.">
              <Target className={cn('w-3 h-3 shrink-0', targetBpm > 0 ? 'text-primary/70' : 'text-warning')} />
              <span className="text-muted-foreground">Goal</span>
              {targetBpm <= 0 || targetBpm === 60 ? (
                <span className="text-[10px] text-warning font-medium">Set target!</span>
              ) : null}
              {onTargetBpmChange ? (
                <Input
                  type="number"
                  value={targetDraft}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  onBlur={() => {
                    const val = parseInt(targetDraft, 10);
                    if (!isNaN(val) && val >= 40 && val <= 250) {
                      onTargetBpmChange(val);
                    } else {
                      setTargetDraft(String(targetBpm));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                  className="h-10 w-16 rounded-md bg-background/50 px-1 text-center text-xs font-bold tabular-nums"
                  min={40}
                  max={250}
                  aria-label="Goal BPM"
                />
              ) : (
                <span className="font-bold text-foreground tabular-nums">{targetBpm}</span>
              )}
              <span className="text-[10px] text-muted-foreground">BPM</span>
            </div>
          </div>
        </div>

        {/* Info row */}
        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-muted-foreground">
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
            {mode}
          </span>
          <span>{timeSignature}</span>
          <span className="text-muted-foreground/40">·</span>
          <span className="flex items-center gap-1">
            <FileText className="h-3 w-3" />
            {page}/{pageCount}
          </span>
          {snapshotCount > 0 && (
            <>
              <span className="text-muted-foreground/40">·</span>
              <span className="flex items-center gap-1 font-medium text-success">
                <Save className="h-3 w-3" />
                {snapshotCount} snapshot{snapshotCount === 1 ? '' : 's'}
              </span>
            </>
          )}
        </div>

        {/* Expanded section */}
        {expanded && (
          <>
            <div className="h-px bg-border/60" />
            <Metronome showSettings={true} layout="vertical" />
            <div className="h-px bg-border/60" />
            <Button
              variant="secondary"
              size="sm"
              onClick={onLog}
              className="h-10 w-full font-bold focus-scale"
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              Log Snapshot
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default FloatingTempoIndicator;