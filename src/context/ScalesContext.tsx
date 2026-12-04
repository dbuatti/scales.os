import React, { createContext, useContext, useState, useMemo, useEffect, useCallback } from 'react';
import { 
  ALL_SCALE_ITEMS, ScaleItem, Articulation, TempoLevel, 
  DirectionType, HandConfiguration, RhythmicPermutation, AccentDistribution, OctaveConfiguration,
  DohnanyiExercise, DohnanyiItem, ALL_DOHNANYI_ITEMS, ALL_DOHNANYI_COMBINATIONS,
  HanonExercise, HanonItem, ALL_HANON_ITEMS, ALL_HANON_COMBINATIONS,
  PRACTICE_GRADES, getGradeRequirements, parseScalePermutationId,
  ARPEGGIO_TYPES,
  REVIEW_INTERVALS, getNextReviewDate, isReviewDue, getDaysOverdue,
  UserElective, getElectives
} from '@/lib/scales';
import { useSupabaseSession } from '@/hooks/use-supabase-session';
import { supabase } from '@/integrations/supabase/client';
import { showSuccess, showError } from '@/utils/toast';
import { nextGoalBPM } from '@/lib/tempo';

// --- Types ---

export type ScaleStatus = 'untouched' | 'practiced' | 'mastered' | 'stasis';

export interface StoredProgressEntry {
  practice_id: string;
  status: 'practiced' | 'mastered' | 'stasis';
}

export interface PracticeStreak {
  current_streak: number;
  longest_streak: number;
  last_practice_date: string;
}

export interface ScaleMasteryEntry {
  scale_permutation_id: string;
  highest_mastered_bpm: number;
}

export interface ExerciseMasteryEntry {
  exercise_id: string;
  highest_mastered_bpm: number;
}

export interface ReviewScheduleEntry {
  scale_permutation_id: string;
  interval_index: number;
  next_review_date: string;
  last_reviewed_at: string | null;
}

export interface PracticeLogItem {
  type: 'scale' | 'dohnanyi' | 'hanon' | 'repertoire';
  scaleId?: string;
  articulation?: Articulation;
  tempo?: TempoLevel;
  direction?: DirectionType;
  handConfig?: HandConfiguration | 'Hands separately';
  rhythm?: RhythmicPermutation;
  accent?: AccentDistribution;
  octaves?: OctaveConfiguration;
  practicedBPM?: number; 
  scalePermutationId?: string;
  dohnanyiName?: DohnanyiExercise;
  bpmTarget?: number;
  hanonName?: HanonExercise;
  hanonBpmTarget?: number;
  repertoireName?: string;
  repertoireBpmTarget?: number;
  repertoirePage?: number;
}

export interface PracticeLogEntry {
  id: string;
  timestamp: number;
  itemsPracticed: PracticeLogItem[];
  notes: string;
  durationMinutes: number;
}

export type NextFocus = 
  | {
      type: 'scale' | 'arpeggio';
      scaleItem: ScaleItem;
      scalePermutationId: string;
      requiredBPM: number;
      currentHighestBPM: number;
      nextBPMGoal: number;
      grade: number;
      description: string;
      recentlyPracticed: boolean;
      plateau: boolean;
      plateauMessage?: string;
    }
  | {
      type: 'dohnanyi';
      name: DohnanyiExercise;
      exerciseId: string;
      requiredBPM: number;
      currentHighestBPM: number;
      nextBPMGoal: number;
      grade: number;
      description: string;
      recentlyPracticed: boolean;
      plateau: boolean;
      plateauMessage?: string;
    }
  | {
      type: 'hanon';
      name: HanonExercise;
      exerciseId: string;
      requiredBPM: number;
      currentHighestBPM: number;
      nextBPMGoal: number;
      grade: number;
      description: string;
      recentlyPracticed: boolean;
      plateau: boolean;
      plateauMessage?: string;
    }
  | {
      type: 'review';
      scaleItem: ScaleItem;
      scalePermutationId: string;
      daysOverdue: number;
      nextReviewDate: Date;
      originalRequiredBPM: number;
      currentHighestBPM: number;
      description: string;
    }
  | null;


interface ScalesContextType {
  progressMap: Record<string, ScaleStatus>;
  scaleMasteryBPMMap: Record<string, number>;
  exerciseMasteryBPMMap: Record<string, number>;
  reviewScheduleMap: Record<string, ReviewScheduleEntry>;
  log: PracticeLogEntry[];
  streak: PracticeStreak;
  isLoading: boolean;
  nextFocus: NextFocus;
  updatePracticeStatus: (practiceId: string, status: ScaleStatus) => Promise<boolean>;
  updateScaleMasteryBPM: (scalePermutationId: string, newBPM: number) => void;
  updateExerciseMasteryBPM: (exerciseId: string, newBPM: number) => void;
  markReviewed: (scalePermutationId: string) => Promise<void>;
  addLogEntry: (entry: Omit<PracticeLogEntry, 'id' | 'timestamp'>) => void;
  allScales: ScaleItem[];
  allDohnanyi: DohnanyiItem[];
  allDohnanyiCombinations: typeof ALL_DOHNANYI_COMBINATIONS;
  allHanon: HanonItem[];
  allHanonCombinations: typeof ALL_HANON_COMBINATIONS;
  refetchData: () => Promise<void>;
  clearExerciseMastery: () => Promise<void>;
  clearScaleMastery: () => Promise<void>;
  clearAllLogs: () => Promise<void>;
  electives: UserElective[];
  saveElective: (elective: UserElective) => void;
  deleteElective: (id: string) => void;
}

const ScalesContext = createContext<ScalesContextType | undefined>(undefined);

const progressArrayToMap = (arr: StoredProgressEntry[]): Record<string, ScaleStatus> => {
  return arr.reduce((acc, item) => {
    acc[item.practice_id] = item.status;
    return acc;
  }, {} as Record<string, ScaleStatus>);
};

export const ScalesProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { userId, isLoading: isSessionLoading } = useSupabaseSession();
  const [progressMap, setProgressMap] = useState<Record<string, ScaleStatus>>({});
  const [scaleMasteryBPMMap, setScaleMasteryBPMMap] = useState<Record<string, number>>({});
  const [exerciseMasteryBPMMap, setExerciseMasteryBPMMap] = useState<Record<string, number>>({});
  const [reviewScheduleMap, setReviewScheduleMap] = useState<Record<string, ReviewScheduleEntry>>({});
  const [log, setLog] = useState<PracticeLogEntry[]>([]);
  const [streak, setStreak] = useState<PracticeStreak>({ current_streak: 0, longest_streak: 0, last_practice_date: '' });
  const [electives, setElectives] = useState<UserElective[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  const isLoading = isSessionLoading || isDataLoading;

  const fetchData = useCallback(async (id: string): Promise<boolean> => {
    let ok = true;

    try {
      const { data: progressData, error: progressError } = await supabase
        .from('user_progress')
        .select('practice_id, status')
        .eq('user_id', id);

      if (progressError) {
        showError("Failed to load practice progress.");
        ok = false;
      } else if (progressData) {
        setProgressMap(progressArrayToMap(progressData as StoredProgressEntry[]));
      }

      const { data: scaleMasteryData, error: scaleMasteryError } = await supabase
        .from('scale_permutations_mastery')
        .select('scale_permutation_id, highest_mastered_bpm')
        .eq('user_id', id);

      if (scaleMasteryError) {
        showError("Failed to load scale BPM progress.");
        ok = false;
      } else if (scaleMasteryData) {
        const bpmMap = scaleMasteryData.reduce((acc, item) => {
          acc[item.scale_permutation_id] = item.highest_mastered_bpm;
          return acc;
        }, {} as Record<string, number>);
        setScaleMasteryBPMMap(bpmMap);
      }

      const { data: exerciseMasteryData, error: exerciseMasteryError } = await supabase
        .from('exercise_mastery')
        .select('exercise_id, highest_mastered_bpm')
        .eq('user_id', id);

      if (exerciseMasteryError) {
        showError("Failed to load exercise BPM progress.");
        ok = false;
      } else if (exerciseMasteryData) {
        const bpmMap = exerciseMasteryData.reduce((acc, item) => {
          acc[item.exercise_id] = item.highest_mastered_bpm;
          return acc;
        }, {} as Record<string, number>);
        setExerciseMasteryBPMMap(bpmMap);
      }

      const { data: logData, error: logError } = await supabase
        .from('practice_logs')
        .select('id, duration_minutes, scales_practiced, notes, created_at')
        .eq('user_id', id)
        .order('created_at', { ascending: false });

      if (logError) {
        showError("Failed to load practice logs.");
        ok = false;
      } else if (logData) {
        const formattedLog: PracticeLogEntry[] = logData.map(item => ({
          id: item.id,
          timestamp: new Date(item.created_at).getTime(),
          durationMinutes: item.duration_minutes,
          itemsPracticed: item.scales_practiced || [],
          notes: item.notes || '',
        }));
        setLog(formattedLog);
      }

      const { data: streakData, error: streakError } = await supabase
        .from('practice_streaks')
        .select('current_streak, longest_streak, last_practice_date')
        .eq('user_id', id)
        .maybeSingle();

      if (streakError) {
        // The practice_streaks table may not be migrated yet; degrade silently
        // instead of surfacing a 404 to the user.
        const missingTable =
          streakError.code === 'PGRST205' ||
          streakError.code === '42P01' ||
          (streakError as { status?: number }).status === 404 ||
          /does not exist/i.test(streakError.message || '');
        if (!missingTable) {
          showError("Failed to load practice streak.");
          ok = false;
        }
      } else if (streakData) {
        setStreak(streakData as PracticeStreak);
      }

      // Load review schedule
      const { data: reviewScheduleData, error: reviewScheduleError } = await supabase
        .from('scale_review_schedule')
        .select('scale_permutation_id, interval_index, next_review_date, last_reviewed_at')
        .eq('user_id', id);

      if (reviewScheduleError) {
        // Table may not exist yet; degrade silently
        const missingTable =
          reviewScheduleError.code === 'PGRST205' ||
          reviewScheduleError.code === '42P01' ||
          (reviewScheduleError as { status?: number }).status === 404 ||
          /does not exist/i.test(reviewScheduleError.message || '');
        if (!missingTable) {
          showError("Failed to load review schedule.");
          ok = false;
        }
      } else if (reviewScheduleData) {
        const reviewMap = reviewScheduleData.reduce((acc, item) => {
          acc[item.scale_permutation_id] = item as ReviewScheduleEntry;
          return acc;
        }, {} as Record<string, ReviewScheduleEntry>);
        setReviewScheduleMap(reviewMap);
      }
    } catch (error) {
      console.error('Failed to load practice data', error);
      showError("Failed to load practice data.");
      ok = false;
    } finally {
      setIsDataLoading(false);
    }

    return ok;
  }, []);

  const loadElectives = useCallback(() => {
    setElectives(getElectives());
  }, []);

  const saveElective = useCallback((elective: UserElective) => {
    saveElective(elective);
    loadElectives();
  }, [loadElectives]);

  const deleteElective = useCallback((id: string) => {
    deleteElective(id);
    loadElectives();
  }, [loadElectives]);

  useEffect(() => {
    if (userId) {
      setIsDataLoading(true);
      void fetchData(userId);
      loadElectives();
    } else if (!isSessionLoading) {
      setProgressMap({});
      setScaleMasteryBPMMap({});
      setExerciseMasteryBPMMap({});
      setReviewScheduleMap({});
      setLog([]);
      setStreak({ current_streak: 0, longest_streak: 0, last_practice_date: '' });
      setElectives([]);
      setIsDataLoading(false);
    }
  }, [userId, isSessionLoading, fetchData, loadElectives]);

  const refetchData = useCallback(async () => {
    if (!userId) {
      showError("Cannot refresh data: User not logged in.");
      return;
    }
    const ok = await fetchData(userId);
    loadElectives();
    if (ok) showSuccess("Practice data refreshed!");
  }, [userId, fetchData, loadElectives]);

  const clearExerciseMastery = useCallback(async () => {
    if (!userId) return;
    const { error } = await supabase.from('exercise_mastery').delete().eq('user_id', userId).like('exercise_id', 'Dohnanyi-%');
    if (error) {
      showError("Failed to clear Dohnányi mastery.");
      return;
    }
    const { error: hanonError } = await supabase.from('exercise_mastery').delete().eq('user_id', userId).like('exercise_id', 'Hanon-%');
    if (hanonError) {
      showError("Failed to clear Hanon mastery.");
      return;
    }
    await fetchData(userId);
    showSuccess("Exercise mastery cleared!");
  }, [userId, fetchData]);

  const clearScaleMastery = useCallback(async () => {
    if (!userId) return;
    const { error } = await supabase.from('scale_permutations_mastery').delete().eq('user_id', userId);
    if (error) {
      showError("Failed to clear scale mastery.");
      return;
    }
    await fetchData(userId);
    showSuccess("Scale mastery cleared!");
  }, [userId, fetchData]);

  const clearAllLogs = useCallback(async () => {
    if (!userId) return;
    const { error } = await supabase.from('practice_logs').delete().eq('user_id', userId);
    if (error) {
      showError("Failed to clear practice logs.");
      return;
    }
    await fetchData(userId);
    showSuccess("Practice logs cleared!");
  }, [userId, fetchData]);

  const nextFocus: NextFocus = useMemo(() => {
    if (isSessionLoading || isDataLoading) return null;
    
    // Merge grade requirements with elective requirements
    const electiveRequirements = electives.flatMap(e => e.requirements);
    
    const nextGrade = PRACTICE_GRADES.find(grade => {
        const requirements = getGradeRequirements(grade.id);
        const allRequirements = [...requirements, ...electiveRequirements];
        return allRequirements.some(req => {
            const id = req.type === 'scale' ? req.scalePermutationId : req.exerciseId;
            if (progressMap[id] === 'stasis') return false;
            if (req.type === 'scale') {
                return (scaleMasteryBPMMap[req.scalePermutationId] || 0) < req.requiredBPM;
            } else {
                return (exerciseMasteryBPMMap[req.exerciseId] || 0) < req.requiredBPM;
            }
        });
    });

    if (!nextGrade) return null;
    
    const gradeRequirements = getGradeRequirements(nextGrade.id);
    const requirements = [...gradeRequirements, ...electiveRequirements];
    
    // --- Recency Analysis: find permutations practiced in last 3 sessions ---
    const recentSessionPermutations = new Set<string>();
    const recentSessions = log.slice(0, 3); // last 3 log entries
    for (const session of recentSessions) {
      for (const item of session.itemsPracticed) {
        if (item.type === 'scale' && item.scalePermutationId) {
          recentSessionPermutations.add(item.scalePermutationId);
        } else if (item.type === 'dohnanyi' && item.dohnanyiName) {
          recentSessionPermutations.add(`Dohnanyi-${item.dohnanyiName}-${item.bpmTarget}BPM`);
        } else if (item.type === 'hanon' && item.hanonName) {
          recentSessionPermutations.add(`Hanon-${item.hanonName}-${item.hanonBpmTarget}BPM`);
        }
      }
    }
    
    // --- Plateau Detection: check last 30 days for stagnation ---
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const plateauCache = new Map<string, { plateau: boolean; message?: string }>();
    
    const checkPlateau = (id: string, type: 'scale' | 'dohnanyi' | 'hanon'): { plateau: boolean; message?: string } => {
      if (plateauCache.has(id)) return plateauCache.get(id)!;
      
      // Gather all practice sessions for this permutation in last 30 days
      const relevantEntries = log
        .filter(e => e.timestamp >= thirtyDaysAgo)
        .filter(e => e.itemsPracticed.some(item => {
          if (type === 'scale') return item.scalePermutationId === id;
          if (type === 'dohnanyi') return `Dohnanyi-${item.dohnanyiName}-${item.bpmTarget}BPM` === id;
          if (type === 'hanon') return `Hanon-${item.hanonName}-${item.hanonBpmTarget}BPM` === id;
          return false;
        }))
        .sort((a, b) => a.timestamp - b.timestamp); // chronological
      
      if (relevantEntries.length < 8) {
        const result = { plateau: false };
        plateauCache.set(id, result);
        return result;
      }
      
      // Extract BPMs from those sessions
      const bpms: number[] = [];
      for (const entry of relevantEntries) {
        for (const item of entry.itemsPracticed) {
          let bpm: number | undefined;
          if (type === 'scale' && item.scalePermutationId === id) bpm = item.practicedBPM;
          if (type === 'dohnanyi' && `Dohnanyi-${item.dohnanyiName}-${item.bpmTarget}BPM` === id) bpm = item.bpmTarget;
          if (type === 'hanon' && `Hanon-${item.hanonName}-${item.hanonBpmTarget}BPM` === id) bpm = item.hanonBpmTarget;
          if (bpm && bpm > 0) bpms.push(bpm);
        }
      }
      
      if (bpms.length < 8) {
        const result = { plateau: false };
        plateauCache.set(id, result);
        return result;
      }
      
      const firstBPM = bpms[0];
      const lastBPM = bpms[bpms.length - 1];
      const improvement = lastBPM - firstBPM;
      
      let result: { plateau: boolean; message?: string };
      if (improvement < 3) {
        result = { 
          plateau: true, 
          message: `Plateau detected: ${bpms.length} sessions in 30 days, only +${improvement} BPM improvement. Try different articulation, rhythm, or hand config.` 
        };
      } else {
        result = { plateau: false };
      }
      plateauCache.set(id, result);
      return result;
    };
    
    // --- REVIEW SYSTEM: Check for overdue reviews (highest priority) ---
    // Find the best review candidate across all mastered scale permutations.
    const reviewCandidates: Array<{
      scaleItem: ScaleItem;
      scalePermutationId: string;
      daysOverdue: number;
      nextReviewDate: Date;
      originalRequiredBPM: number;
      currentHighestBPM: number;
      description: string;
    }> = [];
    
    // Check all mastered scale permutations for review due dates
    for (const [scalePermutationId, highestBPM] of Object.entries(scaleMasteryBPMMap)) {
      // Find the requirement for this permutation to get the required BPM
      const req = requirements.find(r => r.type === 'scale' && r.scalePermutationId === scalePermutationId);
      if (!req) continue; // Not in current grade requirements
      
      const requiredBPM = req.requiredBPM;
      // Only consider for review if mastered (BPM >= requiredBPM)
      if (highestBPM < requiredBPM) continue;
      
      // Check if in stasis
      if (progressMap[scalePermutationId] === 'stasis') continue;
      
      const reviewEntry = reviewScheduleMap[scalePermutationId];
      if (!reviewEntry) {
        // First time mastered - schedule initial review at interval 0 (3 days)
        const now = new Date();
        const nextReviewDate = getNextReviewDate(now, 0);
        reviewCandidates.push({
          scaleItem: ALL_SCALE_ITEMS.find(s => {
            const parsed = parseScalePermutationId(scalePermutationId);
            return parsed && s.id === parsed.scaleId;
          })!,
          scalePermutationId,
          daysOverdue: 0,
          nextReviewDate,
          originalRequiredBPM: requiredBPM,
          currentHighestBPM: highestBPM,
          description: `Review: ${req.description}`,
        });
        continue;
      }
      
      const lastReviewed = reviewEntry.last_reviewed_at ? new Date(reviewEntry.last_reviewed_at) : new Date(reviewEntry.next_review_date);
      const intervalIndex = reviewEntry.interval_index;
      
      if (isReviewDue(lastReviewed, intervalIndex)) {
        const daysOverdue = getDaysOverdue(lastReviewed, intervalIndex);
        const nextReviewDate = new Date(reviewEntry.next_review_date);
        
        const parsed = parseScalePermutationId(scalePermutationId);
        const scaleItem = parsed ? ALL_SCALE_ITEMS.find(s => s.id === parsed.scaleId) : undefined;
        if (scaleItem) {
          reviewCandidates.push({
            scaleItem,
            scalePermutationId,
            daysOverdue,
            nextReviewDate,
            originalRequiredBPM: requiredBPM,
            currentHighestBPM: highestBPM,
            description: `Review: ${req.description}`,
          });
        }
      }
    }
    
    // Sort review candidates by most overdue first
    if (reviewCandidates.length > 0) {
      reviewCandidates.sort((a, b) => b.daysOverdue - a.daysOverdue);
      const topReview = reviewCandidates[0];
      return {
        type: 'review',
        scaleItem: topReview.scaleItem,
        scalePermutationId: topReview.scalePermutationId,
        daysOverdue: topReview.daysOverdue,
        nextReviewDate: topReview.nextReviewDate,
        originalRequiredBPM: topReview.originalRequiredBPM,
        currentHighestBPM: topReview.currentHighestBPM,
        description: topReview.description,
      };
    }
    
    // --- Technique Balance Assessment ---
    const categories = ['scale', 'arpeggio', 'dohnanyi', 'hanon', 'elective'] as const;
    const stats = categories.reduce((acc, cat) => {
        acc[cat] = { total: 0, mastered: 0 };
        return acc;
    }, {} as Record<string, { total: 0, mastered: 0 }>);

    requirements.forEach(req => {
        let category: typeof categories[number];
        if (req.type === 'scale') {
            const parsed = parseScalePermutationId(req.scalePermutationId);
            if (!parsed) return;
            const scaleItem = ALL_SCALE_ITEMS.find(s => s.id === parsed.scaleId);
            if (!scaleItem) return;
            category = (ARPEGGIO_TYPES as readonly string[]).includes(scaleItem.type) ? 'arpeggio' : 'scale';
        } else if (req.type === 'dohnanyi' || req.type === 'hanon') {
            // Check if this requirement comes from an elective
            const isElective = electiveRequirements.some(er => 
                er.type === req.type && er.exerciseId === req.exerciseId && er.requiredBPM === req.requiredBPM
            );
            category = isElective ? 'elective' : req.type;
        } else {
            category = req.type;
        }

        stats[category].total++;
        const bpm = req.type === 'scale' ? (scaleMasteryBPMMap[req.scalePermutationId] || 0) : (exerciseMasteryBPMMap[req.exerciseId] || 0);
        if (bpm >= req.requiredBPM) stats[category].mastered++;
    });

    // Sort categories by completion percentage (ascending) to prioritize what's lacking
    // Electives get a priority boost (user explicitly chose them) - sort them first if not complete
    const balancedCategoryPriority = categories
        .filter(cat => stats[cat].total > 0)
        .sort((a, b) => {
            const completionA = stats[a].mastered / stats[a].total;
            const completionB = stats[b].mastered / stats[b].total;
            
            // Electives get priority boost: if not 100% complete, they come first
            if (a === 'elective' && completionA < 1 && completionB < 1) return -1;
            if (b === 'elective' && completionA < 1 && completionB < 1) return 1;
            
            return completionA - completionB;
        });

    for (const category of balancedCategoryPriority) {
        const candidates = requirements.filter(req => {
            if (category === 'elective') {
                // Elective category includes dohnanyi and hanon from electives
                if (req.type !== 'dohnanyi' && req.type !== 'hanon') return false;
                const isElective = electiveRequirements.some(er => 
                    er.type === req.type && er.exerciseId === req.exerciseId && er.requiredBPM === req.requiredBPM
                );
                if (!isElective) return false;
            } else if (category === 'dohnanyi' || category === 'hanon') {
                if (req.type !== category) return false;
                // Exclude elective requirements from regular categories
                const isElective = electiveRequirements.some(er => 
                    er.type === req.type && er.exerciseId === req.exerciseId && er.requiredBPM === req.requiredBPM
                );
                if (isElective) return false;
            } else {
                if (req.type !== 'scale') return false;
                const parsed = parseScalePermutationId(req.scalePermutationId);
                if (!parsed) return false;
                const scaleItem = ALL_SCALE_ITEMS.find(s => s.id === parsed.scaleId);
                if (!scaleItem) return false;
                const isArpeggio = (ARPEGGIO_TYPES as readonly string[]).includes(scaleItem.type);
                if (category === 'arpeggio' && !isArpeggio) return false;
                if (category === 'scale' && isArpeggio) return false;
            }

            const id = req.type === 'scale' ? req.scalePermutationId : req.exerciseId;
            if (progressMap[id] === 'stasis') return false;
            const bpm = req.type === 'scale' ? (scaleMasteryBPMMap[req.scalePermutationId] || 0) : (exerciseMasteryBPMMap[req.exerciseId] || 0);
            return bpm < req.requiredBPM;
        });

        if (candidates.length > 0) {
            // Within the lacking category, pick the one closest to mastery to encourage finishing
            // BUT apply recency penalty: subtract 10 from effective BPM if practiced recently
            const sortedCandidates = candidates.sort((a, b) => {
                const idA = a.type === 'scale' ? a.scalePermutationId : a.exerciseId;
                const idB = b.type === 'scale' ? b.scalePermutationId : b.exerciseId;
                const bpmA = a.type === 'scale' ? (scaleMasteryBPMMap[a.scalePermutationId] || 0) : (exerciseMasteryBPMMap[a.exerciseId] || 0);
                const bpmB = b.type === 'scale' ? (scaleMasteryBPMMap[b.scalePermutationId] || 0) : (exerciseMasteryBPMMap[b.exerciseId] || 0);
                
                // Recency penalty: if practiced in last 3 sessions, reduce effective BPM for sorting
                const effectiveA = recentSessionPermutations.has(idA) ? bpmA - 10 : bpmA;
                const effectiveB = recentSessionPermutations.has(idB) ? bpmB - 10 : bpmB;
                
                return effectiveB - effectiveA;
            });

            const selectedRequirement = sortedCandidates[0];
            const selectedId = selectedRequirement.type === 'scale' ? selectedRequirement.scalePermutationId : selectedRequirement.exerciseId;
            const recentlyPracticed = recentSessionPermutations.has(selectedId);
            const plateauInfo = checkPlateau(selectedId, selectedRequirement.type as 'scale' | 'dohnanyi' | 'hanon');

            if (selectedRequirement.type === 'scale') {
                const highestBPM = scaleMasteryBPMMap[selectedRequirement.scalePermutationId] || 0;
                const parsed = parseScalePermutationId(selectedRequirement.scalePermutationId);
                if (!parsed) continue;
                const scaleItem = ALL_SCALE_ITEMS.find(s => s.id === parsed.scaleId);
                if (scaleItem) return {
                    type: category as 'scale' | 'arpeggio',
                    scaleItem,
                    scalePermutationId: selectedRequirement.scalePermutationId,
                    requiredBPM: selectedRequirement.requiredBPM,
                    currentHighestBPM: highestBPM,
                    nextBPMGoal: nextGoalBPM(highestBPM),
                    grade: nextGrade.id,
                    description: selectedRequirement.description,
                    recentlyPracticed,
                    plateau: plateauInfo.plateau,
                    plateauMessage: plateauInfo.message,
                };
            } else if (selectedRequirement.type === 'dohnanyi') {
                const item = ALL_DOHNANYI_ITEMS.find(c => c.id === selectedRequirement.exerciseId);
                if (item) {
                    const highestBPM = exerciseMasteryBPMMap[selectedRequirement.exerciseId] || 0;
                    return {
                        type: 'dohnanyi',
                        name: item.name,
                        exerciseId: item.id,
                        requiredBPM: selectedRequirement.requiredBPM,
                        currentHighestBPM: highestBPM,
                        nextBPMGoal: nextGoalBPM(highestBPM),
                        grade: nextGrade.id,
                        description: selectedRequirement.description,
                        recentlyPracticed,
                        plateau: plateauInfo.plateau,
                        plateauMessage: plateauInfo.message,
                    };
                }
            } else {
                const item = ALL_HANON_ITEMS.find(c => c.id === selectedRequirement.exerciseId);
                if (item) {
                    const highestBPM = exerciseMasteryBPMMap[selectedRequirement.exerciseId] || 0;
                    return {
                        type: 'hanon',
                        name: item.name,
                        exerciseId: item.id,
                        requiredBPM: selectedRequirement.requiredBPM,
                        currentHighestBPM: highestBPM,
                        nextBPMGoal: nextGoalBPM(highestBPM),
                        grade: nextGrade.id,
                        description: selectedRequirement.description,
                        recentlyPracticed,
                        plateau: plateauInfo.plateau,
                        plateauMessage: plateauInfo.message,
                    };
                }
            }
        }
    }
    
    return null;
  }, [scaleMasteryBPMMap, exerciseMasteryBPMMap, progressMap, log, reviewScheduleMap, electives, isSessionLoading, isDataLoading]);

  const updatePracticeStatus = useCallback(async (practiceId: string, status: ScaleStatus): Promise<boolean> => {
    if (!userId) return false;

    if (status === 'untouched') {
      const { error } = await supabase.from('user_progress').delete().eq('user_id', userId).eq('practice_id', practiceId);
      if (error) {
        showError("Failed to update practice status.");
        return false;
      }
      setProgressMap(prev => {
        const newState = { ...prev };
        delete newState[practiceId];
        return newState;
      });
      return true;
    }

    const { error } = await supabase.from('user_progress').upsert({ user_id: userId, practice_id: practiceId, status }, { onConflict: 'user_id, practice_id' });
    if (error) {
      showError("Failed to update practice status.");
      return false;
    }
    setProgressMap(prev => ({ ...prev, [practiceId]: status }));
    return true;
  }, [userId]);

  const updateScaleMasteryBPM = useCallback(async (scalePermutationId: string, newBPM: number) => {
    if (!userId) return;
    const { error } = await supabase.from('scale_permutations_mastery').upsert({ user_id: userId, scale_permutation_id: scalePermutationId, highest_mastered_bpm: newBPM, last_practiced_at: new Date().toISOString() }, { onConflict: 'user_id, scale_permutation_id' });
    if (error) {
      showError("Failed to save scale progress.");
      return;
    }
    setScaleMasteryBPMMap(prev => ({ ...prev, [scalePermutationId]: newBPM }));
  }, [userId]);

  const updateExerciseMasteryBPM = useCallback(async (exerciseId: string, newBPM: number) => {
    if (!userId) return;
    const { error } = await supabase.from('exercise_mastery').upsert({ user_id: userId, exercise_id: exerciseId, highest_mastered_bpm: newBPM, last_practiced_at: new Date().toISOString() }, { onConflict: 'user_id, exercise_id' });
    if (error) {
      showError("Failed to update exercise mastery.");
      return;
    }
    setExerciseMasteryBPMMap(prev => ({ ...prev, [exerciseId]: newBPM }));
  }, [userId]);

  const markReviewed = useCallback(async (scalePermutationId: string) => {
    if (!userId) return;
    const now = new Date();
    const currentEntry = reviewScheduleMap[scalePermutationId];
    const currentIntervalIndex = currentEntry?.interval_index ?? 0;
    const nextIntervalIndex = Math.min(currentIntervalIndex + 1, REVIEW_INTERVALS.length - 1);
    const nextReviewDate = getNextReviewDate(now, nextIntervalIndex);

    const { error } = await supabase.from('scale_review_schedule').upsert({
      user_id: userId,
      scale_permutation_id: scalePermutationId,
      interval_index: nextIntervalIndex,
      next_review_date: nextReviewDate.toISOString(),
      last_reviewed_at: now.toISOString(),
    }, { onConflict: 'user_id, scale_permutation_id' });

    if (error) {
      showError("Failed to mark review as complete.");
      return;
    }

    setReviewScheduleMap(prev => ({
      ...prev,
      [scalePermutationId]: {
        scale_permutation_id: scalePermutationId,
        interval_index: nextIntervalIndex,
        next_review_date: nextReviewDate.toISOString(),
        last_reviewed_at: now.toISOString(),
      },
    }));
  }, [userId, reviewScheduleMap]);

  const recalculateAndSaveStreak = useCallback(async () => {
    if (!userId) return;
    const sortedLogs = [...log].sort((a, b) => b.timestamp - a.timestamp);
    if (sortedLogs.length === 0) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const practicedToday = sortedLogs.some(l => {
      const d = new Date(l.timestamp);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === today.getTime();
    });
    const practicedYesterday = sortedLogs.some(l => {
      const d = new Date(l.timestamp);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === yesterday.getTime();
    });

    if (!practicedToday && !practicedYesterday) return;

    let checkDate = practicedToday ? today : yesterday;
    let currentStreak = 0;
    while (sortedLogs.some(l => {
      const d = new Date(l.timestamp);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === checkDate.getTime();
    })) {
      currentStreak++;
      checkDate = new Date(checkDate);
      checkDate.setDate(checkDate.getDate() - 1);
    }

    const longestStreak = Math.max(currentStreak, streak.longest_streak);

    const { error } = await supabase.from('practice_streaks').upsert({
      user_id: userId,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_practice_date: today.toISOString().split('T')[0],
    }, { onConflict: 'user_id' });

    if (!error) {
      setStreak({ current_streak: currentStreak, longest_streak: longestStreak, last_practice_date: today.toISOString().split('T')[0] });
    }
  }, [userId, log, streak.longest_streak]);

  const addLogEntry = useCallback(async (entry: Omit<PracticeLogEntry, 'id' | 'timestamp'>) => {
    if (!userId) {
      showError("Please log in to save progress.");
      return;
    }
    const { data, error } = await supabase.from('practice_logs').insert({ user_id: userId, duration_minutes: entry.durationMinutes, scales_practiced: entry.itemsPracticed, notes: entry.notes }).select('id, created_at').single();
    if (error || !data) {
      showError("Failed to save practice session.");
      return;
    }
    const finalEntry: PracticeLogEntry = { ...entry, id: data.id, timestamp: new Date(data.created_at).getTime() };
    setLog(prev => [finalEntry, ...prev]);
    await recalculateAndSaveStreak();
  }, [userId, recalculateAndSaveStreak]);

  const contextValue = useMemo(() => ({
    progressMap, scaleMasteryBPMMap, exerciseMasteryBPMMap, reviewScheduleMap, log, streak, isLoading, nextFocus,
    updatePracticeStatus, updateScaleMasteryBPM, updateExerciseMasteryBPM, markReviewed, addLogEntry,
    allScales: ALL_SCALE_ITEMS, allDohnanyi: ALL_DOHNANYI_ITEMS, allDohnanyiCombinations: ALL_DOHNANYI_COMBINATIONS,
    allHanon: ALL_HANON_ITEMS, allHanonCombinations: ALL_HANON_COMBINATIONS, refetchData, clearExerciseMastery, clearScaleMastery, clearAllLogs,
    electives, saveElective, deleteElective
  }), [progressMap, scaleMasteryBPMMap, exerciseMasteryBPMMap, reviewScheduleMap, log, streak, isLoading, nextFocus, updatePracticeStatus, updateScaleMasteryBPM, updateExerciseMasteryBPM, markReviewed, addLogEntry, refetchData, clearExerciseMastery, clearScaleMastery, clearAllLogs, electives, saveElective, deleteElective]);

  return <ScalesContext.Provider value={contextValue}>{children}</ScalesContext.Provider>;
};

export const useScales = () => {
  const context = useContext(ScalesContext);
  if (context === undefined) throw new Error('useScales must be used within a ScalesProvider');
  return context;
};