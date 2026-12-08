import React, { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListMusic, Trash2 } from 'lucide-react';
import { PageMapping, EXERCISE_OPTIONS, TIME_SIGNATURES, MODE_LABELS, RepertoireMode, BookSource, getMappingOverlaps } from '@/lib/repertoire';

interface NumericFieldProps {
  id: string;
  value: number;
  min: number;
  max?: number;
  ariaLabel: string;
  onCommit: (value: number) => void;
}

/** Numeric input that keeps a local draft while focused and commits (clamped) on blur/Enter. */
const NumericField: React.FC<NumericFieldProps> = ({ id, value, min, max, ariaLabel, onCommit }) => {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(String(value));
  }, [value, focused]);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    setFocused(false);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    onCommit(Math.min(Math.max(parsed, min), max ?? Number.MAX_SAFE_INTEGER));
  };

  return (
    <Input
      id={id}
      type="number"
      min={min}
      max={max}
      value={draft}
      aria-label={ariaLabel}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
      }}
      className="h-10 text-xs"
    />
  );
};

interface MappingRowProps {
  mapping: PageMapping;
  allMappings: PageMapping[];
  pageCount: number;
  onChange: (id: string, patch: Partial<PageMapping>) => void;
  onDelete: (id: string) => void;
  isCurrent: boolean;
  currentPage: number;
  bookSource?: BookSource | null;
  onActivate: (id: string) => void;
}

const MappingRow: React.FC<MappingRowProps> = ({
  mapping,
  allMappings,
  pageCount,
  onChange,
  onDelete,
  isCurrent,
  currentPage,
  bookSource,
  onActivate,
}) => {
  const uid = useId().replace(/:/g, '');
  const pageContext = `for pages ${mapping.pageStart}–${mapping.pageEnd}`;
  const overlaps = getMappingOverlaps(mapping, allMappings);
  const coversCurrentPage = currentPage >= mapping.pageStart && currentPage <= mapping.pageEnd;
  // Keep the currently selected exercise visible even if the book detector is wrong.
  const exerciseOptions = bookSource
    ? EXERCISE_OPTIONS.filter((option) => option.source === bookSource || option.id === mapping.exerciseId)
    : EXERCISE_OPTIONS;
  const handleExercise = (value: string) => {
    const option = EXERCISE_OPTIONS.find((opt) => opt.id === value);
    if (option) {
      onChange(mapping.id, { exerciseId: option.id, label: option.label });
    }
  };

  return (
    <div
      className={`rounded-lg border p-3 space-y-3 ${
        isCurrent ? 'border-primary/50 bg-primary/5' : 'border-border/60 bg-card'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ListMusic className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Pages {mapping.pageStart}
            {mapping.pageEnd !== mapping.pageStart ? `–${mapping.pageEnd}` : ''}
          </span>
          {isCurrent && <Badge className="text-[10px]">Current</Badge>}
        </div>
        <div className="flex items-center gap-1">
          {coversCurrentPage && !isCurrent && (
            <Button
              size="sm"
              variant="secondary"
              className="h-10 px-3 text-[10px] font-bold focus-scale"
              onClick={() => onActivate(mapping.id)}
              title="Use this exercise for the current page"
            >
              Use here
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(mapping.id)}
            title="Delete bookmark"
            aria-label={`Delete bookmark for pages ${mapping.pageStart}${mapping.pageEnd !== mapping.pageStart ? `–${mapping.pageEnd}` : ''}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-exercise`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Exercise<span className="sr-only"> {pageContext}</span>
          </Label>
          <Select value={mapping.exerciseId || undefined} onValueChange={handleExercise}>
            <SelectTrigger id={`${uid}-exercise`} className="h-10 w-full min-w-0 text-xs">
              <SelectValue className="truncate" placeholder="Choose exercise" />
            </SelectTrigger>
            <SelectContent className="max-h-[280px]">
              {exerciseOptions.map((option) => (
                <SelectItem key={option.id} value={option.id} className="text-xs">
                  {option.label}
                  <span className="ml-2 text-muted-foreground capitalize">{option.source}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {bookSource && (
            <p className="text-[10px] leading-snug text-muted-foreground">
              Showing {bookSource === 'hanon' ? 'Hanon' : 'Dohnányi'} exercises for this book.
            </p>
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-label`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Label<span className="sr-only"> {pageContext}</span>
          </Label>
          <Input
            id={`${uid}-label`}
            value={mapping.label}
            onChange={(e) => onChange(mapping.id, { label: e.target.value })}
            placeholder="e.g. Czerny No. 1"
            className="h-10 text-xs"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-from`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            From page
          </Label>
          <NumericField
            id={`${uid}-from`}
            value={mapping.pageStart}
            min={1}
            max={pageCount || undefined}
            ariaLabel={`From page ${pageContext}`}
            onCommit={(value) =>
              onChange(mapping.id, {
                pageStart: value,
                pageEnd: Math.max(value, mapping.pageEnd),
              })
            }
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-to`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            To page
          </Label>
          <NumericField
            id={`${uid}-to`}
            value={mapping.pageEnd}
            min={mapping.pageStart}
            max={pageCount || undefined}
            ariaLabel={`To page ${pageContext}`}
            onCommit={(value) =>
              onChange(mapping.id, { pageEnd: Math.max(mapping.pageStart, value) })
            }
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-bpm`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Target BPM<span className="sr-only"> {pageContext}</span>
          </Label>
          <NumericField
            id={`${uid}-bpm`}
            value={mapping.targetBpm}
            min={40}
            max={250}
            ariaLabel={`Target BPM ${pageContext}`}
            onCommit={(value) => onChange(mapping.id, { targetBpm: value })}
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-time`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Time signature<span className="sr-only"> {pageContext}</span>
          </Label>
          <Select
            value={mapping.timeSignature}
            onValueChange={(value) => onChange(mapping.id, { timeSignature: value })}
          >
            <SelectTrigger id={`${uid}-time`} className="h-10 w-full min-w-0 text-xs">
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent>
              {TIME_SIGNATURES.map((sig) => (
                <SelectItem key={sig} value={sig} className="text-xs">
                  {sig}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-2 min-w-0 space-y-1.5">
          <Label htmlFor={`${uid}-mode`} className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Mode<span className="sr-only"> {pageContext}</span>
          </Label>
          <Select
            value={mapping.mode}
            onValueChange={(value) => onChange(mapping.id, { mode: value as RepertoireMode })}
          >
            <SelectTrigger id={`${uid}-mode`} className="h-10 w-full min-w-0 text-xs">
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(MODE_LABELS) as RepertoireMode[]).map((mode) => (
                <SelectItem key={mode} value={mode} className="text-xs">
                  {MODE_LABELS[mode]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {overlaps.length > 0 && (
          <div className="col-span-2 space-y-1">
            {overlaps.map((overlap) => (
              <p
                key={overlap.otherId}
                className="rounded-md bg-muted/60 px-2 py-1 text-xs leading-snug text-muted-foreground"
              >
                Shares page{overlap.pages.length > 1 ? 's' : ''}{' '}
                <span className="font-semibold text-foreground">{overlap.pages.join(', ')}</span> with{' '}
                <span className="font-semibold text-foreground">{overlap.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MappingRow;