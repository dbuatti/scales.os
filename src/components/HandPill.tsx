import React from 'react';
import { getHandKind, getShortHandLabel } from '@/lib/utils';

interface HandPillProps {
  handConfig: string;
}

/** Hand pill: solid for single-hand work, split L/R when both hands are involved. */
const HandPill: React.FC<HandPillProps> = ({ handConfig }) => {
  const kind = getHandKind(handConfig);
  if (kind === 'lh') {
    return (
      <span title={handConfig} className="inline-flex max-w-full items-center truncate rounded-full bg-sky-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
        L · Left hand
      </span>
    );
  }
  if (kind === 'rh') {
    return (
      <span title={handConfig} className="inline-flex max-w-full items-center truncate rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
        R · Right hand
      </span>
    );
  }
  return (
    <span title={handConfig} className="inline-flex max-w-full items-center overflow-hidden rounded-full border border-border/60 text-[10px] font-bold uppercase tracking-wider">
      <span className="bg-sky-100 px-2 py-1 text-sky-800">L</span>
      <span className="bg-amber-100 px-2 py-1 text-amber-800">R</span>
      <span className="truncate bg-muted/60 px-2 py-1 font-semibold normal-case tracking-normal text-muted-foreground">
        {getShortHandLabel(handConfig)}
      </span>
    </span>
  );
};

export default HandPill;
