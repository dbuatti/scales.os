import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RotateCcw, Music, Gauge, Repeat, Hand, Target, Zap, Palette, Shuffle, ChevronDown } from 'lucide-react';
import { 
  KEYS, SCALE_TYPES, ARPEGGIO_TYPES, ARTICULATIONS, 
  Key, Articulation, 
  DirectionType, HandConfiguration, RhythmicPermutation, AccentDistribution, OctaveConfiguration,
  DIRECTION_TYPES, HAND_CONFIGURATIONS, RHYTHMIC_PERMUTATIONS, ACCENT_DISTRIBUTIONS, OCTAVE_CONFIGURATIONS,
  getScalePermutationId, parseScalePermutationId, cleanString
} from '@/lib/scales';
import { useScales, NextFocus, type PracticeLogEntry } from '@/context/ScalesContext';
import { showSuccess, showError } from '@/utils/toast';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn, shallowEqual, getHandColorClasses, getHandDotClass, getScaleFamily, getScaleFamilyClasses, getScaleTypeColorClasses } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { usePracticeTransport } from '@/context/PracticeTransportContext';
import { useGlobalBPM, SNAPSHOT_DEBOUNCE_MS, ActivePracticeItem } from '@/context/GlobalBPMContext';
import { nextGoalBPM, getConsistencyCount, CONSISTENCY_REQUIRED } from '@/lib/tempo';

interface PermutationSectionProps<T extends string> {
    title: string;
    description: string;
    options: readonly T[];
    selectedValue: T;
    onValueChange: (value: T) => void;
    icon: React.ReactNode;
    getItemClasses?: (option: T) => string;
    /** Optional family dot shown beside the section title (hybrid colour coding). */
    labelDotClass?: string;
}

const PermutationSection = <T extends string>({ title, description, options, selectedValue, onValueChange, icon, getItemClasses, labelDotClass }: PermutationSectionProps<T>) => (
    <div className="flex flex-col gap-4 py-2 transition-all duration-200">
        <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {icon}
            </div>
            <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-2">
                    {labelDotClass && <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', labelDotClass)} />}
                    <Label className="text-sm font-bold tracking-tight text-foreground">{title}</Label>
                </span>
                <p className="text-xs leading-snug text-muted-foreground">{description}</p>
            </div>
        </div>
        <ToggleGroup 
            type="single" 
            aria-label={title}
            value={selectedValue} 
            onValueChange={(value) => value && onValueChange(value as T)}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
            {options.map(option => (
                <ToggleGroupItem 
                    key={option}
                    value={option} 
                    className={cn(
                        "h-auto min-h-11 w-full justify-center whitespace-normal rounded-lg border border-transparent bg-muted/40 px-3 py-2 text-center text-xs font-bold leading-snug text-foreground/80 transition-all hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm data-[state=on]:shadow-primary/25 focus-scale",
                        getItemClasses?.(option)
                    )}
                >
                    {option}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    </div>
);


interface ScalePracticePanelProps {
    currentBPM: number;
    addLogEntry: ReturnType<typeof useScales>['addLogEntry'];
    updateScaleMasteryBPM: ReturnType<typeof useScales>['updateScaleMasteryBPM']; 
    scaleMasteryBPMMap: ReturnType<typeof useScales>['scaleMasteryBPMMap']; 
    allScales: ReturnType<typeof useScales>['allScales'];
    activeTab: 'scales' | 'dohnanyi' | 'hanon' | 'repertoire';
    family: 'scale' | 'arpeggio';
    suggestedScalePermutation: (NextFocus & { type: 'scale' | 'arpeggio' | 'review' }) | undefined;
    quickPick?: { kind: 'scale' | 'arpeggio'; nonce: number } | null;
    /** Explicit full-permutation load, separate from the family quick-pick. */
    suggestionRequest?: {
        item: NextFocus & { type: 'scale' | 'arpeggio' | 'review' };
        nonce: number;
    } | null;
    /** Practice log for consistency checking. */
    log: PracticeLogEntry[];
}

const ScalePracticePanel: React.FC<ScalePracticePanelProps> = ({ 
  currentBPM, addLogEntry, updateScaleMasteryBPM, scaleMasteryBPMMap, allScales, 
  activeTab, family, suggestedScalePermutation, quickPick, suggestionRequest,
  log
}) => {
  
  const { 
    setActivePermutationHighestBPM, 
    setActivePracticeItem, 
    setActiveLogSnapshotFunction,
    activePermutationHighestBPM: globalActivePermutationHighestBPM,
    activePracticeItem: globalActivePracticeItem,
    isPermutationManuallyAdjusted,
    setIsPermutationManuallyAdjusted,
    autoNudgeBPMOnSnapshot
  } = useGlobalBPM();

  const { markReviewed } = useScales();
  const { claimSessionMinutes, releaseSessionMinutes } = usePracticeTransport();
  
  const lastSnapshotAtRef = useRef<number>(0);
  const lastHandledQuickPickNonceRef = useRef<number>(0);
  
  const ALL_COMBINED_TYPES = useMemo(() => [...SCALE_TYPES, ...ARPEGGIO_TYPES], []);
  
  const [selectedKey, setSelectedKey] = useState<Key>(KEYS[0]);
  const [selectedType, setSelectedType] = useState<string>(SCALE_TYPES[0]); 
  const [selectedArticulation, setSelectedArticulation] = useState<Articulation>(ARTICULATIONS[0]);
  const [selectedDirection, setSelectedDirection] = useState<DirectionType>(DIRECTION_TYPES[2]);
  const [selectedHandConfig, setSelectedHandConfig] = useState<HandConfiguration>(HAND_CONFIGURATIONS[0]);
  const [selectedRhythm, setSelectedRhythm] = useState<RhythmicPermutation>(RHYTHMIC_PERMUTATIONS[0]);
  const [selectedAccent, setSelectedAccent] = useState<AccentDistribution>(ACCENT_DISTRIBUTIONS[3]);
  const [selectedOctaves, setSelectedOctaves] = useState<OctaveConfiguration>(OCTAVE_CONFIGURATIONS[1]);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const handleResetToStandard = () => {
    setSelectedArticulation(ARTICULATIONS[0]);
    setSelectedDirection(DIRECTION_TYPES[2]);
    setSelectedHandConfig(HAND_CONFIGURATIONS[0]);
    setSelectedRhythm(RHYTHMIC_PERMUTATIONS[0]);
    setSelectedAccent(ACCENT_DISTRIBUTIONS[3]);
    setSelectedOctaves(OCTAVE_CONFIGURATIONS[1]);
    setIsPermutationManuallyAdjusted(false);
    showSuccess("Reset to standard permutations.");
  };

  const handleRandomize = () => {
    const typePool = family === 'arpeggio' ? ARPEGGIO_TYPES : SCALE_TYPES;
    const randomKey = KEYS[Math.floor(Math.random() * KEYS.length)];
    const randomType = typePool[Math.floor(Math.random() * typePool.length)];
    const effectiveKey = randomType === 'Chromatic' ? 'C' : randomKey;
    const randomArticulation = ARTICULATIONS[Math.floor(Math.random() * ARTICULATIONS.length)];
    const randomDirection = DIRECTION_TYPES[Math.floor(Math.random() * DIRECTION_TYPES.length)];
    const randomHand = HAND_CONFIGURATIONS[Math.floor(Math.random() * HAND_CONFIGURATIONS.length)];
    const randomRhythm = RHYTHMIC_PERMUTATIONS[Math.floor(Math.random() * RHYTHMIC_PERMUTATIONS.length)];
    const randomAccent = ACCENT_DISTRIBUTIONS[Math.floor(Math.random() * ACCENT_DISTRIBUTIONS.length)];
    const randomOctave = OCTAVE_CONFIGURATIONS[Math.floor(Math.random() * OCTAVE_CONFIGURATIONS.length)];

    setSelectedKey(effectiveKey);
    setSelectedType(randomType);
    setSelectedArticulation(randomArticulation);
    setSelectedDirection(randomDirection);
    setSelectedHandConfig(randomHand);
    setSelectedRhythm(randomRhythm);
    setSelectedAccent(randomAccent);
    setSelectedOctaves(randomOctave);
    setIsPermutationManuallyAdjusted(true);
    showSuccess(`Randomized: ${effectiveKey} ${randomType}!`);
  };

  // Consume each quick-pick nonce exactly once. Depending on selectedType here
  // would snap every manual type change back to the family's first type.
  useEffect(() => {
    if (activeTab !== 'scales' || !quickPick) return;
    if (quickPick.nonce === lastHandledQuickPickNonceRef.current) return;
    lastHandledQuickPickNonceRef.current = quickPick.nonce;
    const options = quickPick.kind === 'arpeggio' ? ARPEGGIO_TYPES : SCALE_TYPES;
    setSelectedType(options[0]);
    setIsPermutationManuallyAdjusted(true);
  }, [quickPick, activeTab, setIsPermutationManuallyAdjusted]);

  // An explicit "Use suggested" action must load the full permutation. It does
  // not go through quickPick, which only resets the family's default type.
  useEffect(() => {
    if (!suggestionRequest) return;
    const parsed = parseScalePermutationId(suggestionRequest.item.scalePermutationId);
    if (!parsed) return;

    const [key, typeId] = parsed.scaleId.split('-');
    const fullType = ALL_COMBINED_TYPES.find(t => t.replace(/\s/g, '') === typeId) || SCALE_TYPES[0];
    const newHandConfig: HandConfiguration = parsed.handConfig === 'Hands separately'
      ? HAND_CONFIGURATIONS[0]
      : parsed.handConfig as HandConfiguration;

    setSelectedKey(key as Key);
    setSelectedType(fullType);
    setSelectedArticulation(parsed.articulation);
    setSelectedDirection(parsed.direction);
    setSelectedHandConfig(newHandConfig);
    setSelectedRhythm(parsed.rhythm);
    setSelectedAccent(parsed.accent);
    setSelectedOctaves(parsed.octaves);
    setIsPermutationManuallyAdjusted(true);
  }, [suggestionRequest, ALL_COMBINED_TYPES, setIsPermutationManuallyAdjusted]);

  useEffect(() => {
    if (activeTab === 'scales' && suggestedScalePermutation && !isPermutationManuallyAdjusted) {
        const parsed = parseScalePermutationId(suggestedScalePermutation.scalePermutationId);
        if (parsed) {
            const [key, typeId] = parsed.scaleId.split('-');
            const fullType = ALL_COMBINED_TYPES.find(t => t.replace(/\s/g, "") === typeId) || SCALE_TYPES[0];
            
            const newHandConfig: HandConfiguration = parsed.handConfig === 'Hands separately' 
                ? HAND_CONFIGURATIONS[0] 
                : parsed.handConfig as HandConfiguration;

            if (
                selectedKey !== (key as Key) ||
                selectedType !== fullType ||
                selectedArticulation !== parsed.articulation ||
                selectedDirection !== parsed.direction ||
                selectedHandConfig !== newHandConfig ||
                selectedRhythm !== parsed.rhythm ||
                selectedAccent !== parsed.accent ||
                selectedOctaves !== parsed.octaves
            ) {
                setSelectedKey(key as Key);
                setSelectedType(fullType);
                setSelectedArticulation(parsed.articulation);
                setSelectedDirection(parsed.direction);
                setSelectedHandConfig(newHandConfig);
                setSelectedRhythm(parsed.rhythm);
                setSelectedAccent(parsed.accent);
                setSelectedOctaves(parsed.octaves);
            }
        }
    }
  }, [
    suggestedScalePermutation, activeTab, isPermutationManuallyAdjusted, ALL_COMBINED_TYPES,
    selectedKey, selectedType, selectedArticulation, selectedDirection, selectedHandConfig, 
    selectedRhythm, selectedAccent, selectedOctaves
  ]);

  const getScaleItemAndPermutationId = useCallback(() => {
    let scaleItem;
    const isChromatic = selectedType === "Chromatic";
    const selectedTypeId = selectedType.replace(/\s/g, "");

    if (isChromatic) {
        scaleItem = allScales.find(s => s.id === "C-Chromatic");
    } else {
        scaleItem = allScales.find(s => s.key === selectedKey && s.id === `${selectedKey}-${selectedTypeId}`);
    }

    if (!scaleItem) return null;

    const scalePermutationId = getScalePermutationId(
      scaleItem.id, 
      selectedArticulation, 
      selectedDirection, 
      selectedHandConfig, 
      selectedRhythm, 
      selectedAccent,
      selectedOctaves
    );
    
    return { scaleItem, scalePermutationId };
  }, [selectedKey, selectedType, allScales, selectedArticulation, selectedDirection, selectedHandConfig, selectedRhythm, selectedAccent, selectedOctaves]);
  
  const result = useMemo(() => getScaleItemAndPermutationId(), [getScaleItemAndPermutationId]);
  
  const getHighestBPMForCurrentPermutation = useCallback((): number => {
    if (!result) return 0;
    const { scaleItem, scalePermutationId } = result;
    let highestBPM = scaleMasteryBPMMap[scalePermutationId] || 0;

    if (selectedHandConfig === "Left hand only" || selectedHandConfig === "Right hand only") {
      const legacyHandConfig = "Hands separately";
      const legacyId = `${scaleItem.id}-${cleanString(selectedArticulation)}-${cleanString(selectedDirection)}-${cleanString(legacyHandConfig)}-${cleanString(selectedRhythm)}-${cleanString(selectedAccent)}-${cleanString(selectedOctaves)}`;
      const legacyBPM = scaleMasteryBPMMap[legacyId] || 0;
      highestBPM = Math.max(highestBPM, legacyBPM);
    }
    return highestBPM;
  }, [result, scaleMasteryBPMMap, selectedArticulation, selectedDirection, selectedHandConfig, selectedRhythm, selectedAccent, selectedOctaves]);

  // When a review item is suggested, its "current highest BPM" is the mastered BPM
  // from the review schedule (not the live mastery map, which may have moved on).
  const suggestedReviewBPM =
    suggestedScalePermutation && 'currentHighestBPM' in suggestedScalePermutation
      ? suggestedScalePermutation.currentHighestBPM
      : null;
  const isSuggestedReviewForCurrent =
    suggestedReviewBPM !== null &&
    !!result &&
    suggestedScalePermutation?.scalePermutationId === result.scalePermutationId;

  const highestMasteredBPM = isSuggestedReviewForCurrent
    ? Math.max(getHighestBPMForCurrentPermutation(), suggestedReviewBPM)
    : getHighestBPMForCurrentPermutation();
  const nextBPMGoal = nextGoalBPM(highestMasteredBPM);

  const shortHandLabel = selectedHandConfig
    .replace('Hands together', 'Together')
    .replace(' hand only', '')
    .replace('Hands in contrary motion', 'Contrary')
    .replace('Hands in similar motion, staggered entry', 'Staggered');

  const activeAdvancedSettings = [
    {
      active: selectedDirection !== DIRECTION_TYPES[2],
      label: selectedDirection.replace(' (standard)', ''),
    },
    { active: selectedHandConfig !== HAND_CONFIGURATIONS[0], label: shortHandLabel },
    { active: selectedRhythm !== RHYTHMIC_PERMUTATIONS[0], label: selectedRhythm },
    {
      active: selectedAccent !== ACCENT_DISTRIBUTIONS[3],
      label: selectedAccent.replace(' (neutral evenness)', ''),
    },
  ];
  const modifiedAdvancedCount = activeAdvancedSettings.filter((setting) => setting.active).length;
  const advancedSummary = modifiedAdvancedCount
    ? activeAdvancedSettings.filter((setting) => setting.active).map((setting) => setting.label).join(' · ')
    : 'Standard direction, hands, rhythm and accent';

  const handleSaveSnapshot = useCallback(() => {
    if (!result) {
        showError("Please select a valid scale/arpeggio combination.");
        return;
    }
    const { scaleItem, scalePermutationId } = result;
    const now = Date.now();

    // Guard accidental double-taps (the BPM auto-nudges right after a save),
    // but always tell the user instead of silently dropping the tap.
    if (now - lastSnapshotAtRef.current < SNAPSHOT_DEBOUNCE_MS) {
        showSuccess("Snapshot already saved just now.");
        return;
    }
    lastSnapshotAtRef.current = now;

    const goalBpm = nextBPMGoal;
    const reachedGoal = currentBPM >= goalBpm;

    if (currentBPM > highestMasteredBPM) {
        updateScaleMasteryBPM(scalePermutationId, currentBPM);
        if (reachedGoal) {
            showSuccess(`Goal reached! ${scaleItem.key} ${scaleItem.type} mastered at ${currentBPM} BPM.`);
        } else {
            showSuccess(`Mastery updated to ${currentBPM} BPM! ${goalBpm - currentBPM} BPM to goal.`);
        }
    } else {
        if (reachedGoal) {
            showSuccess(`Snapshot logged at ${currentBPM} BPM. Goal reached!`);
        } else {
            showSuccess(`Snapshot logged at ${currentBPM} BPM. ${goalBpm - currentBPM} BPM to goal.`);
        }
    }

    // Check consistency BEFORE adding the new log entry.
    // We need CONSISTENCY_REQUIRED consecutive sessions at/above currentBPM.
    // This new entry will be the most recent, so check if existing log has (CONSISTENCY_REQUIRED - 1).
    const existingConsistency = getConsistencyCount(log, scalePermutationId, currentBPM);
    const consistencyMet = existingConsistency >= CONSISTENCY_REQUIRED - 1;

    const durationMinutes = claimSessionMinutes();
    void addLogEntry({
      durationMinutes,
      itemsPracticed: [{
        type: 'scale',
        scaleId: scaleItem.id,
        articulation: selectedArticulation,
        direction: selectedDirection,
        handConfig: selectedHandConfig,
        rhythm: selectedRhythm,
        accent: selectedAccent,
        octaves: selectedOctaves,
        practicedBPM: currentBPM,
        scalePermutationId: scalePermutationId,
      }],
      notes: `Snapshot: ${scaleItem.key} ${scaleItem.type} at ${currentBPM} BPM`,
    }).then((saved) => {
      if (!saved) releaseSessionMinutes(durationMinutes);
    });

    // Auto-nudge BPM after snapshot only if consistency requirement is met
    if (consistencyMet) {
      autoNudgeBPMOnSnapshot({ increment: 3, overshootAllowance: 2, snapshotBpm: currentBPM });
    } else {
      const remaining = CONSISTENCY_REQUIRED - (existingConsistency + 1);
      showSuccess(`Great! ${remaining} more session${remaining === 1 ? '' : 's'} at this BPM to unlock tempo increase.`);
    }

    // If this is a review item that's now at/above its original required BPM,
    // mark it reviewed so the spaced-repetition schedule advances.
    const suggested = suggestedScalePermutation;
    if (
      suggested &&
      'type' in suggested &&
      suggested.type === 'review' &&
      suggested.scalePermutationId === scalePermutationId &&
      currentBPM >= suggested.originalRequiredBPM
    ) {
      void markReviewed(scalePermutationId);
      showSuccess('Review complete! Next review scheduled.');
    }
  }, [currentBPM, result, highestMasteredBPM, claimSessionMinutes, releaseSessionMinutes, updateScaleMasteryBPM, addLogEntry, selectedArticulation, selectedDirection, selectedHandConfig, selectedRhythm, selectedAccent, selectedOctaves, autoNudgeBPMOnSnapshot, nextBPMGoal, log, suggestedScalePermutation, markReviewed]);

  useEffect(() => {
    const currentHighestBPMForActivePermutation = getHighestBPMForCurrentPermutation();
    if (globalActivePermutationHighestBPM !== currentHighestBPMForActivePermutation) {
        setActivePermutationHighestBPM(currentHighestBPMForActivePermutation);
    }
    
    const newActivePracticeItem: ActivePracticeItem = result ? {
        type: 'scale',
        scalePermutationId: result.scalePermutationId,
        key: result.scaleItem.key,
        scaleType: result.scaleItem.type,
        articulation: selectedArticulation,
        octaves: selectedOctaves,
        handConfig: selectedHandConfig,
        highestBPM: currentHighestBPMForActivePermutation,
        nextGoalBPM: nextBPMGoal,
    } : null;

    if (!shallowEqual(globalActivePracticeItem, newActivePracticeItem)) {
        setActivePracticeItem(newActivePracticeItem);
    }
  }, [highestMasteredBPM, globalActivePermutationHighestBPM, setActivePermutationHighestBPM, setActivePracticeItem, result, selectedArticulation, selectedOctaves, selectedHandConfig, nextBPMGoal, globalActivePracticeItem, getHighestBPMForCurrentPermutation, suggestedReviewBPM, isSuggestedReviewForCurrent]);

  useEffect(() => {
    setActiveLogSnapshotFunction(() => handleSaveSnapshot);
    return () => setActiveLogSnapshotFunction(null);
  }, [setActiveLogSnapshotFunction, handleSaveSnapshot]);

  const isChromatic = selectedType === "Chromatic";
  const availableKeys = isChromatic ? ["C"] : KEYS;

  const setKeyAndAdjust = (key: Key) => { setSelectedKey(key); setIsPermutationManuallyAdjusted(true); };
  const setTypeAndAdjust = (type: string) => { setSelectedType(type); if (type === "Chromatic") setSelectedKey("C"); setIsPermutationManuallyAdjusted(true); };
  const setArticulationAndAdjust = (articulation: Articulation) => { setSelectedArticulation(articulation); setIsPermutationManuallyAdjusted(true); };
  const setDirectionAndAdjust = (direction: DirectionType) => { setSelectedDirection(direction); setIsPermutationManuallyAdjusted(true); };
  const setHandConfigAndAdjust = (handConfig: HandConfiguration) => { setSelectedHandConfig(handConfig); setIsPermutationManuallyAdjusted(true); };
  const setRhythmAndAdjust = (rhythm: RhythmicPermutation) => { setSelectedRhythm(rhythm); setIsPermutationManuallyAdjusted(true); };
  const setAccentAndAdjust = (accent: AccentDistribution) => { setSelectedAccent(accent); setIsPermutationManuallyAdjusted(true); };
  const setOctavesAndAdjust = (octaves: OctaveConfiguration) => { setSelectedOctaves(octaves); setIsPermutationManuallyAdjusted(true); };

  return (
    <CardContent className="flex flex-col gap-8 p-0">

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 surface p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Music className="size-5" />
                            </div>
                            <Label className="text-sm font-bold tracking-tight text-foreground">Key Selection</Label>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleRandomize}
                            className="h-10 shrink-0 px-3 text-xs font-bold text-muted-foreground transition-colors hover:text-primary focus-scale"
                            title="Randomize the permutation"
                            aria-label="Randomize the permutation"
                          >
                            <Shuffle className="h-3.5 w-3.5" />
                            Randomize
                        </Button>
                    </div>

                    <ToggleGroup 
                        type="single" 
                        aria-label="Key"
                        value={selectedKey} 
                        onValueChange={(v) => v && setKeyAndAdjust(v as Key)}
                        className={isChromatic ? 'grid max-w-24 grid-cols-1 gap-2' : 'grid grid-cols-6 gap-2'}
                        disabled={isChromatic}
                    >
                        {availableKeys.map(key => (
                            <ToggleGroupItem key={key} value={key} className="h-11 w-full min-w-0 rounded-lg border border-transparent bg-muted/40 p-0 text-sm font-bold text-foreground/80 transition-all hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm data-[state=on]:shadow-primary/25 focus-scale">
                                {key.split('/')[0]}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                    {isChromatic && (
                        <p className="text-xs text-muted-foreground">Chromatic is written for C only, so the key is locked.</p>
                    )}
                </div>

                <div className="flex flex-col gap-4 surface p-5">
                    <div className="flex items-center gap-3">
                        <div className={cn('flex size-9 items-center justify-center rounded-lg', family === 'arpeggio' ? 'bg-folder-arpeggio/10 text-folder-arpeggio' : 'bg-folder-scale/10 text-folder-scale')}>
                            <Zap className="size-5" />
                        </div>
                        <span className="flex items-center gap-2">
                            <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', getScaleFamilyClasses(getScaleFamily(selectedType)).dot)} />
                            <Label className="text-sm font-bold tracking-tight text-foreground">
                                {family === 'arpeggio' ? 'Arpeggio type' : 'Scale type'}
                            </Label>
                        </span>
                    </div>
                    <ToggleGroup type="single" aria-label={family === 'arpeggio' ? 'Arpeggio type' : 'Scale type'} value={selectedType} onValueChange={(v) => v && setTypeAndAdjust(v)} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(family === 'arpeggio' ? ARPEGGIO_TYPES : SCALE_TYPES).map(t => (
                            <ToggleGroupItem key={t} value={t} className={cn("h-auto min-h-11 justify-start whitespace-normal rounded-lg border border-transparent bg-muted/40 px-4 py-2 text-xs font-semibold leading-snug text-foreground/80 transition-all hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground focus-scale", getScaleTypeColorClasses(t))}>
                                {family === 'arpeggio' ? t.replace(' Arpeggio', '') : t}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                </div>
            </div>

            <div className="flex flex-col gap-6">
                <div className="surface p-5">
                <PermutationSection 
                    title="Articulation" 
                    description="Focus on touch and sound quality."
                    options={ARTICULATIONS} 
                    selectedValue={selectedArticulation} 
                    onValueChange={setArticulationAndAdjust}
                    icon={<Palette className="size-5" />}
                />
                </div>
                <div className="surface p-5">
                <PermutationSection 
                    title="Octaves" 
                    description="Test consistency and endurance."
                    options={OCTAVE_CONFIGURATIONS} 
                    selectedValue={selectedOctaves} 
                    onValueChange={setOctavesAndAdjust}
                    icon={<Music className="size-5" />}
                />
                </div>
            </div>
        </div>

        <div className="flex flex-col gap-6 border-t border-border/60 pt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-bold tracking-tight">Advanced practice settings</h3>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                        {modifiedAdvancedCount > 0 ? `${modifiedAdvancedCount} custom` : 'Standard'}
                      </span>
                    </div>
                    {!advancedOpen && (
                      <p className="truncate text-xs font-medium text-muted-foreground" title={advancedSummary}>
                        {advancedSummary}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      Direction, hands, rhythm and accents — the details that break muscle memory.
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAdvancedOpen((prev) => !prev)}
                    aria-expanded={advancedOpen}
                    className="text-xs font-bold focus-scale"
                  >
                    <ChevronDown className={cn('w-4 h-4 transition-transform', !advancedOpen && '-rotate-90')} />
                    {advancedOpen ? 'Hide' : 'Show'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleResetToStandard} className="text-xs font-bold focus-scale text-muted-foreground hover:text-destructive">
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                  </Button>
                </div>
            </div>
            
            {advancedOpen && (
        <>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Presets:</span>
          <Button size="sm" variant="outline" className="h-10 text-xs font-bold focus-scale" onClick={() => { setArticulationAndAdjust('Legato'); }}>Legato</Button>
          <Button size="sm" variant="outline" className="h-10 text-xs font-bold focus-scale" onClick={() => { setArticulationAndAdjust('Staccato'); }}>Staccato</Button>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <PermutationSection 
                    title="Direction" 
                    description="Removes muscle-memory autopilot."
                    options={DIRECTION_TYPES} 
                    selectedValue={selectedDirection} 
                    onValueChange={setDirectionAndAdjust}
                    icon={<Repeat className="size-5" />}
                />
                <PermutationSection 
                    title="Hands" 
                    description="Tests coordination and LH/RH independence."
                    options={HAND_CONFIGURATIONS} 
                    selectedValue={selectedHandConfig} 
                    onValueChange={setHandConfigAndAdjust}
                    icon={<Hand className="size-5" />}
                    getItemClasses={getHandColorClasses}
                    labelDotClass={getHandDotClass(selectedHandConfig)}
                />
                <PermutationSection 
                    title="Rhythm" 
                    description="Reveals weak fingers and hidden tension."
                    options={RHYTHMIC_PERMUTATIONS} 
                    selectedValue={selectedRhythm} 
                    onValueChange={setRhythmAndAdjust}
                    icon={<Gauge className="size-5" />}
                />
                <PermutationSection 
                    title="Accent" 
                    description="Ensures neutral evenness and control."
                    options={ACCENT_DISTRIBUTIONS} 
                    selectedValue={selectedAccent} 
                    onValueChange={setAccentAndAdjust}
                    icon={<Target className="size-5" />}
                />
            </div>
        </>
            )}
        </div>
    </CardContent>
  );
};

export default ScalePracticePanel;
