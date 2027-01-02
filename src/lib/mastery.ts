import {
  ALL_SCALE_ITEMS,
  ARPEGGIO_TYPES,
  parseScalePermutationId,
  type GradeRequirement,
} from '@/lib/scales';

type BpmMap = Record<string, number>;

/**
 * Best recorded tempo for a requirement. Exercise mastery is stored per
 * exercise (`exerciseId`), not per exercise-and-tempo (`practiceId`).
 */
export const getRequirementBpm = (
  req: GradeRequirement,
  scaleMastery: BpmMap,
  exerciseMastery: BpmMap,
): number =>
  (req.type === 'scale' ? scaleMastery[req.scalePermutationId] : exerciseMastery[req.exerciseId]) || 0;

export const isRequirementMet = (
  req: GradeRequirement,
  scaleMastery: BpmMap,
  exerciseMastery: BpmMap,
): boolean => getRequirementBpm(req, scaleMastery, exerciseMastery) >= req.requiredBPM;

export type TechniqueCategory = 'scale' | 'arpeggio' | 'dohnanyi' | 'hanon';

const SCALE_ITEMS_BY_ID = new Map(ALL_SCALE_ITEMS.map((item) => [item.id, item]));

export const getRequirementCategory = (req: GradeRequirement): TechniqueCategory => {
  if (req.type !== 'scale') return req.type;
  const scaleId = parseScalePermutationId(req.scalePermutationId)?.scaleId;
  const type = scaleId ? SCALE_ITEMS_BY_ID.get(scaleId)?.type : undefined;
  return type && (ARPEGGIO_TYPES as readonly string[]).includes(type) ? 'arpeggio' : 'scale';
};

/** "C-MajorArpeggio" -> "C Major Arpeggio"; unknown ids pass through unchanged. */
export const formatScaleId = (scaleId: string): string => {
  const item = SCALE_ITEMS_BY_ID.get(scaleId);
  return item ? `${item.key} ${item.type}` : scaleId;
};
