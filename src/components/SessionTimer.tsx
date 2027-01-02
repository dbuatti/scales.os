import React from 'react';
import { Button } from '@/components/ui/button';
import { Timer, Play, Pause, RotateCcw, Check } from 'lucide-react';
import { useGlobalBPM } from '@/context/GlobalBPMContext';
import { useScales } from '@/context/ScalesContext';
import { showError, showSuccess } from '@/utils/toast';
import { usePracticeTransport } from '@/context/PracticeTransportContext';

interface SessionTimerProps {
  seconds: number;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  startLabel?: string;
}

const formatTimer = (total: number) => {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const SessionTimer: React.FC<SessionTimerProps> = ({ seconds, isRunning, onStart, onPause, onReset, startLabel = 'Start timer' }) => {
  const { currentBPM } = useGlobalBPM();
  const { addLogEntry } = useScales();
  const { claimSessionMinutes, releaseSessionMinutes } = usePracticeTransport();

  const handleLog = async () => {
    const minutes = claimSessionMinutes();
    if (minutes === 0) {
      showError('These minutes are already saved — keep practising to log more.');
      return;
    }
    onPause();
    const saved = await addLogEntry({
      durationMinutes: minutes,
      itemsPracticed: [],
      notes: `Timed practice session at ${currentBPM} BPM`,
    });
    if (!saved) {
      releaseSessionMinutes(minutes);
      return;
    }
    showSuccess(`Logged ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} of practice.`);
  };

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden text-[10px] font-bold uppercase tracking-widest text-muted-foreground xl:inline">
        Session
      </span>
      <Timer className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="tnum text-base font-black tabular-nums leading-none text-foreground">
        {formatTimer(seconds)}
      </span>
      <div className="ml-auto flex items-center gap-1">
        {isRunning ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onPause}
            aria-label="Pause timer"
            className="h-10 px-2.5 font-bold focus-scale"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pause</span>
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={onStart}
            aria-label={startLabel}
            className="h-10 px-2.5 font-bold focus-scale"
          >
            <Play className="h-3.5 w-3.5" />
            {/* Icon-only on phones so the header row fits beside the metronome. */}
            <span className="hidden sm:inline">{startLabel}</span>
          </Button>
        )}
        <Button
          variant="outline"
          size="icon"
          disabled={seconds < 30}
          onClick={() => void handleLog()}
          title={seconds < 30 ? 'Available after 30 seconds' : 'Log this timed session'}
          aria-label="Log this timed session"
          className="h-10 w-10 focus-scale"
        >
          <Check className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onReset}
          disabled={seconds === 0 && !isRunning}
          title="Reset timer"
          aria-label="Reset session timer"
          className="h-10 w-10 focus-scale"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

export default SessionTimer;
