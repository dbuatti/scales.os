import React from 'react';
import Metronome from './Metronome';
import SessionTimer from './SessionTimer';
import { usePracticeTransport } from '@/context/PracticeTransportContext';

interface HeaderTransportProps {
  /** The session timer belongs to the practice page; other pages show only the metronome. */
  showTimer?: boolean;
}

/** Slim second row of the sticky app header. */
const HeaderTransport: React.FC<HeaderTransportProps> = ({ showTimer = true }) => {
  const {
    sessionSeconds,
    isTimerRunning,
    isPracticeMode,
    startTimer,
    pauseTimer,
    resetTimer,
  } = usePracticeTransport();

  if (!showTimer) {
    return (
      <div className="flex min-w-0 flex-1 items-center justify-end">
        <Metronome compact showSettings />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-[1_1_170px] items-center">
        <SessionTimer
          compact
          seconds={sessionSeconds}
          isRunning={isTimerRunning}
          onStart={startTimer}
          onPause={pauseTimer}
          onReset={resetTimer}
          startLabel={isPracticeMode ? 'Resume timer' : 'Start timer'}
        />
      </div>
      <div className="hidden h-6 w-px shrink-0 bg-border/60 sm:block" aria-hidden="true" />
      <div className="flex min-w-0 flex-[1_1_215px] items-center justify-end">
        <Metronome compact showSettings />
      </div>
    </div>
  );
};

export default HeaderTransport;
