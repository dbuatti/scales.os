import { describe, expect, it } from 'vitest';
import { getGradeRequirements, type GradeRequirement } from './scales';
import { formatScaleId, getRequirementCategory, isRequirementMet } from './mastery';

const grade10 = getGradeRequirements(10);

describe('isRequirementMet', () => {
  it('reads exercise mastery by exercise id', () => {
    const hanon = grade10.find((req) => req.type === 'hanon') as Extract<
      GradeRequirement,
      { type: 'dohnanyi' | 'hanon' }
    >;
    expect(isRequirementMet(hanon, {}, { [hanon.exerciseId]: hanon.requiredBPM })).toBe(true);
    expect(isRequirementMet(hanon, {}, { [hanon.exerciseId]: hanon.requiredBPM - 1 })).toBe(false);
    expect(isRequirementMet(hanon, {}, {})).toBe(false);
  });
});

describe('getRequirementCategory', () => {
  it('separates scales from arpeggios that share a quality', () => {
    const find = (prefix: string) =>
      grade10.find((req) => req.type === 'scale' && req.scalePermutationId.startsWith(prefix))!;
    expect(getRequirementCategory(find('C-Major-'))).toBe('scale');
    expect(getRequirementCategory(find('C-HarmonicMinor-'))).toBe('scale');
    expect(getRequirementCategory(find('C-MajorArpeggio-'))).toBe('arpeggio');
    expect(getRequirementCategory(find('C-Dominant7th-'))).toBe('arpeggio');
  });
});

describe('formatScaleId', () => {
  it('turns stored ids into readable names', () => {
    expect(formatScaleId('C-MajorArpeggio')).toBe('C Major Arpeggio');
    expect(formatScaleId('something-else')).toBe('something-else');
  });
});
