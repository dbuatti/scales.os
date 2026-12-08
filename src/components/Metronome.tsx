"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, Music, Clock, Fingerprint, Settings2, Zap, ZapOff, Hash } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { useMetronome } from '@/context/MetronomeContext';
import { useGlobalBPM } from '@/context/GlobalBPMContext';
import TempoControl from './TempoControl';

interface MetronomeProps {
  showSettings?: boolean;
  layout?: 'horizontal' | 'vertical';
  compact?: boolean;
}

const Metronome: React.FC<MetronomeProps> = ({ showSettings = true, layout = 'horizontal', compact = false }) => {
  const {
    isRunning,
    isMuted,
    volume,
    visualFlashEnabled,
    division,
    isBeatActive,
    isAccentBeat,
    currentMeasure,
    pendulumPos,
    autoIncrementEnabled,
    incrementAmount,
    incrementEvery,
    toggleRun,
    toggleMuted,
    setVolume,
    toggleVisualFlash,
    setDivision,
    setAutoIncrementEnabled,
    setIncrementAmount,
    setIncrementEvery,
    tapTempo,
  } = useMetronome();

  const { currentBPM, setCurrentBPM, handleBpmChange } = useGlobalBPM();

  const runButton = (className?: string) => (
    <Button
      onClick={toggleRun}
      size="lg"
      className={cn(
        'h-10 shrink-0 rounded-lg font-bold tracking-wide focus-scale',
        isRunning
          ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
          : 'bg-primary text-primary-foreground shadow-primary/25 hover:bg-primary/90',
        className,
      )}
    >
      {isRunning ? 'STOP' : 'START'}
    </Button>
  );

  const tapButton = (className?: string) => (
    <Button
      onClick={tapTempo}
      variant="ghost"
      size="sm"
      className={cn(
        'h-10 shrink-0 rounded-lg font-bold text-muted-foreground hover:bg-background/70 hover:text-foreground focus-scale',
        className,
      )}
    >
      <Fingerprint className="mr-1.5 h-3.5 w-3.5" /> TAP
    </Button>
  );

  const muteButton = (className?: string) => (
    <Button
      onClick={toggleMuted}
      variant="ghost"
      size="icon"
      aria-label={isMuted ? 'Unmute metronome' : 'Mute metronome'}
      className={cn(
        'h-10 w-10 shrink-0 rounded-lg text-muted-foreground hover:bg-background/70 hover:text-foreground focus-scale',
        className,
      )}
    >
      {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </Button>
  );

  const divisionToggle = (
    <ToggleGroup
      type="single"
      value={division}
      onValueChange={(value) => value && setDivision(value as 'quarter' | 'eighth')}
      className="flex-shrink-0 rounded-lg border border-border/50 bg-muted/40 p-1"
    >
      <ToggleGroupItem
        value="quarter"
        className="h-10 px-3 text-xs font-bold focus-scale data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <Clock className="mr-1.5 h-3 w-3" /> 1/4
      </ToggleGroupItem>
      <ToggleGroupItem
        value="eighth"
        className="h-10 px-3 text-xs font-bold focus-scale data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <Music className="mr-1.5 h-3 w-3" /> 1/8
      </ToggleGroupItem>
    </ToggleGroup>
  );

  const beatIndicator = (className?: string) => (
    <div
      className={cn(
        'relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-card/50 transition-all duration-150',
        isRunning && 'border-primary/30',
        className,
      )}
    >
      {isRunning && (
        <div className="absolute top-1 right-1 flex items-center gap-0.5 text-[10px] font-bold tabular-nums text-primary/50">
          <Hash className="h-2.5 w-2.5" />
          {currentMeasure}
        </div>
      )}
      <div
        className={cn(
          'absolute bottom-0 w-1 bg-primary/20 transition-transform duration-150 origin-bottom',
          isRunning ? 'h-full' : 'h-0',
        )}
        style={{ transform: `rotate(${pendulumPos * 30}deg)` }}
      />
      <div
        className={cn(
          'w-3 h-3 rounded-full transition-all duration-100 z-10',
          isRunning && isBeatActive
            ? isAccentBeat
              ? 'bg-warning scale-150 shadow-[0_0_15px_hsl(var(--warning))]'
              : 'bg-primary scale-125 shadow-[0_0_10px_hsl(var(--primary))]'
            : 'bg-muted-foreground/20',
        )}
      />
    </div>
  );

  const settingsControl = (className?: string) => showSettings ? (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Metronome settings"
          className={cn(
            'h-10 w-10 shrink-0 rounded-lg text-muted-foreground hover:bg-background/70 hover:text-foreground focus-scale',
            (autoIncrementEnabled || visualFlashEnabled) &&
              'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
            className,
          )}
        >
          <Settings2 className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(18rem,calc(100vw-2rem))] space-y-6 p-4 text-sm">
        <div className="space-y-3">
          <Label className="text-xs font-bold uppercase tracking-widest">Subdivision</Label>
          {divisionToggle}
        </div>

        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs font-bold uppercase tracking-widest">Volume</Label>
              <div className="sm:hidden">{muteButton()}</div>
            </div>
            <span className="text-xs font-bold tabular-nums text-muted-foreground">{Math.round(volume * 100)}%</span>
          </div>
          <div className="flex items-center gap-4">
            <VolumeX className="w-4 h-4 text-muted-foreground" />
            <Slider
              value={[volume * 100]}
              onValueChange={([v]) => setVolume(v / 100)}
              max={100}
              step={1}
              className="flex-1"
              aria-label="Volume"
            />
            <Volume2 className="w-4 h-4 text-muted-foreground" />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-xs font-bold uppercase tracking-widest">Visual Flash</Label>
              <p className="text-xs text-muted-foreground">Flash screen on beat</p>
            </div>
            <Button
              variant={visualFlashEnabled ? 'default' : 'outline'}
              size="sm"
              onClick={toggleVisualFlash}
              aria-label="Visual flash"
              aria-pressed={visualFlashEnabled}
              className="h-10 w-14 p-0"
            >
              {visualFlashEnabled ? <Zap className="w-3 h-3" /> : <ZapOff className="w-3 h-3" />}
            </Button>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-xs font-bold uppercase tracking-widest">Auto-Increment</Label>
              <p className="text-xs text-muted-foreground">Increase BPM over time</p>
            </div>
            <Button
              variant={autoIncrementEnabled ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAutoIncrementEnabled(!autoIncrementEnabled)}
              aria-label="Auto-increment"
              aria-pressed={autoIncrementEnabled}
              className="h-10 px-3 text-xs font-bold"
            >
              {autoIncrementEnabled ? 'ON' : 'OFF'}
            </Button>
          </div>

          {autoIncrementEnabled && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between gap-4">
                <Label className="text-xs text-muted-foreground">Increase by (BPM)</Label>
                <Input
                  type="number"
                  value={incrementAmount}
                  onChange={(e) => setIncrementAmount(Number(e.target.value))}
                  className="h-10 w-16 text-xs"
                  aria-label="Increase by (BPM)"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label className="text-xs text-muted-foreground">Every (Measures)</Label>
                <Input
                  type="number"
                  value={incrementEvery}
                  onChange={(e) => setIncrementEvery(Number(e.target.value))}
                  className="h-10 w-16 text-xs"
                  aria-label="Every (measures)"
                />
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  ) : null;

  // Slim toolbar used in the folder header: keeps every essential control one
  // tap away without turning the header into another card.
  if (compact) {
    return (
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground xl:flex">
          <Music className="size-3.5" />
          Metronome
        </span>
        {runButton('h-10 w-16 rounded-lg px-0 text-xs')}
        <TempoControl
          compact
          value={currentBPM}
          onChange={setCurrentBPM}
          onStep={handleBpmChange}
        />
        <div className="flex items-center gap-0.5">
          {tapButton('h-10 px-2 text-xs')}
          {muteButton('h-10 w-10')}
        </div>
        {settingsControl('h-10 w-10')}
        <div className="hidden lg:block">{beatIndicator('h-8 w-8 rounded-lg')}</div>
      </div>
    );
  }

  if (layout === 'vertical') {
    return (
      <div className="space-y-3 p-1">
        <div className="flex flex-wrap items-center gap-2">
          {runButton('flex-1')}
          {tapButton()}
          {muteButton()}
          {settingsControl()}
        </div>
        <TempoControl
          compact
          value={currentBPM}
          onChange={setCurrentBPM}
          onStep={handleBpmChange}
        />
        <div className="flex items-center justify-between gap-2">
          {divisionToggle}
          {beatIndicator()}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border/60 bg-card/60 p-1  ">
      <div className="hidden lg:block">{beatIndicator()}</div>

      {runButton('w-16 sm:w-20')}

      <TempoControl
        compact
        value={currentBPM}
        onChange={setCurrentBPM}
        onStep={handleBpmChange}
      />

      <div className="flex items-center gap-0.5">
        <div>{tapButton()}</div>
        {settingsControl()}
      </div>

      <div>{muteButton()}</div>
    </div>
  );
};

export default Metronome;
