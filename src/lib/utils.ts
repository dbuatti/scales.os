import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shallowEqual(objA: unknown, objB: unknown): boolean {
  if (objA === objB) return true;
  if (typeof objA !== 'object' || objA === null || typeof objB !== 'object' || objB === null) {
    return false;
  }
  const a = objA as Record<string, unknown>;
  const b = objB as Record<string, unknown>;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    if (!Object.prototype.hasOwnProperty.call(b, keysA[i]) || a[keysA[i]] !== b[keysA[i]]) {
      return false;
    }
  }
  return true;
}

export type ScaleFamily = 'major' | 'minor' | 'neutral';

/** Major family (Major, Major Arpeggio, Dominant 7th) vs minor family vs neutral (Chromatic). */
export const getScaleFamily = (scaleType: string): ScaleFamily => {
  const type = scaleType.toLowerCase();
  if (type === 'major' || type === 'major arpeggio' || type.includes('dominant')) {
    return 'major';
  }
  if (type.includes('minor') || type.includes('diminished')) {
    return 'minor';
  }
  return 'neutral';
};

export type HandKind = 'lh' | 'rh' | 'both';

/** Which hand(s) a configuration exercises. Configs naming both hands are 'both'. */
export const getHandKind = (handConfig: string): HandKind => {
  const lower = handConfig.toLowerCase();
  const hasLeft = lower.includes('left') || /\blh\b/.test(lower);
  const hasRight = lower.includes('right') || /\brh\b/.test(lower);
  if (hasLeft && !hasRight) return 'lh';
  if (hasRight && !hasLeft) return 'rh';
  return 'both';
};

/** Short label for the both-hands pill (e.g. "Contrary", "Together"). */
export const getShortHandLabel = (handConfig: string): string => {
  const lower = handConfig.toLowerCase();
  if (lower.includes('left hand only')) return 'Left hand';
  if (lower.includes('right hand only')) return 'Right hand';
  if (lower.includes('contrary')) return 'Contrary';
  if (lower.includes('dynamic contrast')) return 'Dynamic contrast';
  if (lower.includes('similar motion')) return 'Similar motion';
  if (lower.includes('staggered')) return 'Staggered';
  if (lower.includes('hands separately')) return 'Separately';
  if (lower.startsWith('hands together')) return 'Together';
  return handConfig;
};

/**
 * Hybrid coding: toggles stay neutral until selected, then tint by family.
 * Major = indigo, minor = teal, neutral = slate.
 */
export const getScaleTypeColorClasses = (scaleType: string) => {
  switch (getScaleFamily(scaleType)) {
    case 'major':
      return "data-[state=on]:border-indigo-500 data-[state=on]:bg-indigo-50 data-[state=on]:text-indigo-800 data-[state=on]:shadow-none";
    case 'minor':
      return "data-[state=on]:border-teal-500 data-[state=on]:bg-teal-50 data-[state=on]:text-teal-800 data-[state=on]:shadow-none";
    default:
      return "data-[state=on]:border-slate-400 data-[state=on]:bg-slate-100 data-[state=on]:text-slate-800 data-[state=on]:shadow-none";
  }
};

/** Focus-card wash, word colour and section dot for a scale family. */
export const getScaleFamilyClasses = (family: ScaleFamily) => {
  switch (family) {
    case 'major':
      return {
        wash: 'border-indigo-200 bg-indigo-50',
        solidBg: 'bg-indigo-600',
        blob: 'bg-indigo-500/15',
        word: 'text-indigo-700',
        eyebrow: 'text-indigo-700',
        dot: 'bg-indigo-500',
      };
    case 'minor':
      return {
        wash: 'border-teal-200 bg-teal-50',
        solidBg: 'bg-teal-700',
        blob: 'bg-teal-500/15',
        word: 'text-teal-700',
        eyebrow: 'text-teal-700',
        dot: 'bg-teal-600',
      };
    default:
      return {
        wash: 'border-slate-200 bg-slate-50',
        solidBg: 'bg-slate-700',
        blob: 'bg-slate-400/10',
        word: 'text-slate-600',
        eyebrow: 'text-slate-600',
        dot: 'bg-slate-400',
      };
  }
};

/** Selected-only tint: LH sky, RH amber, both hands success green. */
export const getHandColorClasses = (handConfig: string) => {
  switch (getHandKind(handConfig)) {
    case 'lh':
      return "data-[state=on]:border-sky-500 data-[state=on]:bg-sky-50 data-[state=on]:text-sky-800 data-[state=on]:shadow-none";
    case 'rh':
      return "data-[state=on]:border-amber-500 data-[state=on]:bg-amber-50 data-[state=on]:text-amber-800 data-[state=on]:shadow-none";
    default:
      return "data-[state=on]:border-success/50 data-[state=on]:bg-success/10 data-[state=on]:text-success data-[state=on]:shadow-none";
  }
};

/** Section-label dot colour for the current hand selection. */
export const getHandDotClass = (handConfig: string) => {
  switch (getHandKind(handConfig)) {
    case 'lh':
      return 'bg-sky-500';
    case 'rh':
      return 'bg-amber-500';
    default:
      return 'bg-success';
  }
};

export const isArpeggioType = (scaleType: string): boolean => {
  const type = scaleType.toLowerCase();
  return type.includes('arpeggio') || type.includes('7th');
};

/** Shared tone for the scales/arpeggios manila-folder tabs and their connected header. */
export const getFolderTone = (family: 'scale' | 'arpeggio') =>
  family === 'scale'
    ? {
        solid: 'bg-folder-scale',
        tint: 'bg-folder-scale/10',
        wash: 'bg-folder-scale/[0.04]',
        text: 'text-folder-scale',
        border: 'border-folder-scale/25',
      }
    : {
        solid: 'bg-folder-arpeggio',
        tint: 'bg-folder-arpeggio/10',
        wash: 'bg-folder-arpeggio/[0.04]',
        text: 'text-folder-arpeggio',
        border: 'border-folder-arpeggio/25',
      };

export const getCategoryColorClasses = (category: string) => {
  const lower = category.toLowerCase();
  if (lower.includes('arpeggio') || lower.includes('7th')) {
    return "bg-rose-500/10 text-rose-600 border-rose-500/20";
  }
  if (lower.includes('scale') || lower.includes('chromatic')) {
    return "bg-indigo-500/10 text-indigo-600 border-indigo-500/20";
  }
  if (lower.includes('dohnanyi')) {
    return "bg-cyan-500/10 text-cyan-600 border-cyan-500/20";
  }
  if (lower.includes('hanon')) {
    return "bg-amber-500/10 text-amber-600 border-amber-500/20";
  }
  return "bg-primary/10 text-primary border-primary/20";
};