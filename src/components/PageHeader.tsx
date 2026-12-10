import React from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  /** Tool pages (e.g. Reader): smaller heading and quieter description so the workspace owns the viewport. */
  compact?: boolean;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  actions,
  className,
  compact = false,
}) => (
  <div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', compact && 'gap-2 md:gap-3', className)}>
    <div className={cn('space-y-2', compact && 'space-y-1')}>
      {eyebrow && (
        <p className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
          <span aria-hidden="true" className="h-px w-6 bg-primary/50" />
          {eyebrow}
        </p>
      )}
      <h1 className={cn('font-display tracking-[-0.02em]', compact ? 'text-2xl leading-[1.1] md:text-3xl' : 'text-3xl leading-[1.05] md:text-4xl')}>
        {title}
      </h1>
      {description && (
        <p className={cn('max-w-2xl leading-relaxed text-muted-foreground', compact ? 'hidden text-sm sm:block' : 'text-sm md:text-base')}>
          {description}
        </p>
      )}
    </div>
    {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
  </div>
);

export default PageHeader;