import { describe, expect, it } from 'vitest';
import {
  getHandColorClasses,
  getHandDotClass,
  getHandKind,
  getScaleFamily,
  getScaleTypeColorClasses,
  getShortHandLabel,
} from './utils';

describe('getScaleFamily', () => {
  it('maps major-family types to major', () => {
    expect(getScaleFamily('Major')).toBe('major');
    expect(getScaleFamily('Major Arpeggio')).toBe('major');
    expect(getScaleFamily('Dominant 7th')).toBe('major');
  });

  it('maps minor-family types to minor', () => {
    expect(getScaleFamily('Harmonic Minor')).toBe('minor');
    expect(getScaleFamily('Melodic Minor')).toBe('minor');
    expect(getScaleFamily('Minor Arpeggio')).toBe('minor');
    expect(getScaleFamily('Diminished 7th')).toBe('minor');
  });

  it('maps everything else to neutral', () => {
    expect(getScaleFamily('Chromatic')).toBe('neutral');
  });
});

describe('getHandKind', () => {
  it('identifies single-hand configurations', () => {
    expect(getHandKind('Left hand only')).toBe('lh');
    expect(getHandKind('Right hand only')).toBe('rh');
  });

  it('treats configurations naming both hands as both', () => {
    expect(getHandKind('Hands together')).toBe('both');
    expect(getHandKind('Hands together, RH legato / LH staccato')).toBe('both');
    expect(getHandKind('Dynamic contrast: RH crescendo / LH diminuendo')).toBe('both');
    expect(getHandKind('Hands in contrary motion')).toBe('both');
  });
});

describe('colour classes', () => {
  it('tints selected scale toggles by family', () => {
    expect(getScaleTypeColorClasses('Major')).toContain('bg-indigo-50');
    expect(getScaleTypeColorClasses('Harmonic Minor')).toContain('bg-teal-50');
    expect(getScaleTypeColorClasses('Chromatic')).toContain('bg-slate-100');
  });

  it('tints selected hand toggles by hand kind only', () => {
    expect(getHandColorClasses('Left hand only')).toContain('sky');
    expect(getHandColorClasses('Right hand only')).toContain('amber');
    expect(getHandColorClasses('Hands together')).toContain('success');
    // Unselected toggles stay neutral in the hybrid scheme.
    expect(getHandColorClasses('Left hand only')).not.toContain('text-sky-700');
  });

  it('returns a dot class per hand kind', () => {
    expect(getHandDotClass('Left hand only')).toBe('bg-sky-500');
    expect(getHandDotClass('Right hand only')).toBe('bg-amber-500');
    expect(getHandDotClass('Hands together')).toBe('bg-success');
  });
});

describe('getShortHandLabel', () => {
  it('shortens common configurations', () => {
    expect(getShortHandLabel('Hands together')).toBe('Together');
    expect(getShortHandLabel('Left hand only')).toBe('Left hand');
    expect(getShortHandLabel('Hands in contrary motion')).toBe('Contrary');
    expect(getShortHandLabel('Dynamic contrast: RH crescendo / LH diminuendo')).toBe('Dynamic contrast');
    expect(getShortHandLabel('Hands separately, RH leads 1 beat')).toBe('Separately');
  });
});
