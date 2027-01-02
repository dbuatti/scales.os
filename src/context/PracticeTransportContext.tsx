"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { unclaimedMinutes } from '@/lib/tempo';

interface PracticeTransportContextType {
  sessionSeconds: number;
  isTimerRunning: boolean;
  isPracticeMode: boolean;
  startTimer: () => void;
  startPractice: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  endPractice: () => void;
  /**
   * Whole minutes practised since the last save, marked as saved. Several
   * snapshots in one session therefore add up to the session, not a multiple.
   */
  claimSessionMinutes: () => number;
  /** Hand claimed minutes back when the save failed. */
  releaseSessionMinutes: (minutes: number) => void;
}

const PracticeTransportContext = createContext<PracticeTransportContextType | undefined>(undefined);

/**
 * Shared by the sticky header transport and the practice page. Keeping the
 * timer here means the header control and the saved-session snapshot always
 * read the same elapsed time.
 */
export const PracticeTransportProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(false);

  const sessionSecondsRef = useRef(sessionSeconds);
  sessionSecondsRef.current = sessionSeconds;
  const claimedSecondsRef = useRef(0);

  const claimSessionMinutes = useCallback(() => {
    const minutes = unclaimedMinutes(sessionSecondsRef.current, claimedSecondsRef.current);
    claimedSecondsRef.current += minutes * 60;
    return minutes;
  }, []);
  const releaseSessionMinutes = useCallback((minutes: number) => {
    claimedSecondsRef.current = Math.max(0, claimedSecondsRef.current - minutes * 60);
  }, []);

  const startTimer = useCallback(() => setIsTimerRunning(true), []);
  const startPractice = useCallback(() => {
    setIsPracticeMode(true);
    setIsTimerRunning(true);
  }, []);
  const pauseTimer = useCallback(() => setIsTimerRunning(false), []);
  const resetTimer = useCallback(() => {
    setIsTimerRunning(false);
    setSessionSeconds(0);
    claimedSecondsRef.current = 0;
  }, []);
  const endPractice = useCallback(() => {
    setIsPracticeMode(false);
    setIsTimerRunning(false);
  }, []);

  useEffect(() => {
    if (!isTimerRunning) return;
    const id = window.setInterval(() => setSessionSeconds((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(id);
  }, [isTimerRunning]);

  const value = useMemo(
    () => ({
      sessionSeconds,
      isTimerRunning,
      isPracticeMode,
      startTimer,
      startPractice,
      pauseTimer,
      resetTimer,
      endPractice,
      claimSessionMinutes,
      releaseSessionMinutes,
    }),
    [
      sessionSeconds,
      isTimerRunning,
      isPracticeMode,
      startTimer,
      startPractice,
      pauseTimer,
      resetTimer,
      endPractice,
      claimSessionMinutes,
      releaseSessionMinutes,
    ],
  );

  return (
    <PracticeTransportContext.Provider value={value}>
      {children}
    </PracticeTransportContext.Provider>
  );
};

export const usePracticeTransport = () => {
  const context = useContext(PracticeTransportContext);
  if (context === undefined) {
    throw new Error('usePracticeTransport must be used within a PracticeTransportProvider');
  }
  return context;
};
