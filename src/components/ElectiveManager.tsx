import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Save, X, Target, Pencil, Music, Dumbbell, Zap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  UserElective, GradeRequirement,
  SCALE_TYPES, ARPEGGIO_TYPES, ARTICULATIONS, DIRECTION_TYPES, 
  HAND_CONFIGURATIONS, RHYTHMIC_PERMUTATIONS, ACCENT_DISTRIBUTIONS, OCTAVE_CONFIGURATIONS,
  KEYS, DOHNANYI_EXERCISES, HANON_EXERCISES, DOHNANYI_BPM_TARGETS, HANON_BPM_TARGETS,
  getScalePermutationId,
  getDohnanyiPracticeId, getHanonPracticeId, getDohnanyiExerciseBaseId,
  getHanonExerciseBaseId
} from '@/lib/scales';
import { useScales } from '@/context/ScalesContext';

interface ElectiveManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REQUIREMENT_TYPES = [
  { value: 'scale', label: 'Scale / Arpeggio', icon: Music },
  { value: 'dohnanyi', label: 'Dohnányi Exercise', icon: Dumbbell },
  { value: 'hanon', label: 'Hanon Exercise', icon: Zap },
] as const;

const ElectiveManager: React.FC<ElectiveManagerProps> = ({ open, onOpenChange }) => {
  const { electives, saveElective, deleteElective } = useScales();
  
  const [editingElective, setEditingElective] = useState<UserElective | null>(null);
  const [pendingDelete, setPendingDelete] = useState<UserElective | null>(null);
  const [name, setName] = useState('');
  const [requirements, setRequirements] = useState<GradeRequirement[]>([]);
  
  // Form state for adding a new requirement
  const [reqType, setReqType] = useState<'scale' | 'dohnanyi' | 'hanon'>('scale');
  const [scaleKey, setScaleKey] = useState<typeof KEYS[number]>(KEYS[0]);
  const [scaleType, setScaleType] = useState<typeof SCALE_TYPES[number] | typeof ARPEGGIO_TYPES[number]>(SCALE_TYPES[0]);
  const [articulation, setArticulation] = useState<typeof ARTICULATIONS[number]>(ARTICULATIONS[0]);
  const [direction, setDirection] = useState<typeof DIRECTION_TYPES[number]>(DIRECTION_TYPES[2]);
  const [handConfig, setHandConfig] = useState<typeof HAND_CONFIGURATIONS[number]>(HAND_CONFIGURATIONS[0]);
  const [rhythm, setRhythm] = useState<typeof RHYTHMIC_PERMUTATIONS[number]>(RHYTHMIC_PERMUTATIONS[0]);
  const [accent, setAccent] = useState<typeof ACCENT_DISTRIBUTIONS[number]>(ACCENT_DISTRIBUTIONS[3]);
  const [octaves, setOctaves] = useState<typeof OCTAVE_CONFIGURATIONS[number]>(OCTAVE_CONFIGURATIONS[1]);
  const [scaleBpm, setScaleBpm] = useState(80);
  const [dohnanyiExercise, setDohnanyiExercise] = useState<typeof DOHNANYI_EXERCISES[number]>(DOHNANYI_EXERCISES[0]);
  const [dohnanyiBpm, setDohnanyiBpm] = useState<string>(String(DOHNANYI_BPM_TARGETS[1]));
  const [hanonExercise, setHanonExercise] = useState<typeof HANON_EXERCISES[number]>(HANON_EXERCISES[0]);
  const [hanonBpm, setHanonBpm] = useState<string>(String(HANON_BPM_TARGETS[1]));

  const scalePermutationId = useMemo(() => {
    const scaleId = `${scaleKey}-${scaleType.replace(/\s/g, "")}`;
    return getScalePermutationId(scaleId, articulation, direction, handConfig, rhythm, accent, octaves);
  }, [scaleKey, scaleType, articulation, direction, handConfig, rhythm, accent, octaves]);

  const dohnanyiPracticeId = useMemo(() => 
    getDohnanyiPracticeId(dohnanyiExercise, parseInt(dohnanyiBpm, 10) as typeof DOHNANYI_BPM_TARGETS[number]), 
    [dohnanyiExercise, dohnanyiBpm]
  );
  const dohnanyiExerciseId = useMemo(() => 
    getDohnanyiExerciseBaseId(dohnanyiExercise), 
    [dohnanyiExercise]
  );
  const hanonPracticeId = useMemo(() => 
    getHanonPracticeId(hanonExercise, parseInt(hanonBpm, 10) as typeof HANON_BPM_TARGETS[number]), 
    [hanonExercise, hanonBpm]
  );
  const hanonExerciseId = useMemo(() => 
    getHanonExerciseBaseId(hanonExercise), 
    [hanonExercise]
  );

  const handleAddRequirement = () => {
    let newReq: GradeRequirement;
    let description = '';

    if (reqType === 'scale') {
      description = `${scaleKey} ${scaleType} (${articulation}, ${octaves}, ${handConfig}) @ ${scaleBpm} BPM`;
      newReq = {
        type: 'scale',
        scalePermutationId,
        requiredBPM: scaleBpm,
        description,
      };
    } else if (reqType === 'dohnanyi') {
      const dohnanyiBpmNum = parseInt(dohnanyiBpm, 10);
      description = `${dohnanyiExercise} @ ${dohnanyiBpmNum} BPM`;
      newReq = {
        type: 'dohnanyi',
        practiceId: dohnanyiPracticeId,
        exerciseId: dohnanyiExerciseId,
        requiredBPM: dohnanyiBpmNum,
        description,
      };
    } else {
      const hanonBpmNum = parseInt(hanonBpm, 10);
      description = `${hanonExercise} @ ${hanonBpmNum} BPM`;
      newReq = {
        type: 'hanon',
        practiceId: hanonPracticeId,
        exerciseId: hanonExerciseId,
        requiredBPM: hanonBpmNum,
        description,
      };
    }

    setRequirements(prev => [...prev, newReq]);
  };

  const handleRemoveRequirement = (index: number) => {
    setRequirements(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveElective = () => {
    if (!name.trim() || requirements.length === 0) return;

    const elective: UserElective = editingElective
      ? { ...editingElective, name: name.trim(), requirements }
      : { id: crypto.randomUUID(), name: name.trim(), requirements, createdAt: Date.now() };

    saveElective(elective);
    resetForm();
  };

  const handleEditElective = (elective: UserElective) => {
    setEditingElective(elective);
    setName(elective.name);
    setRequirements([...elective.requirements]);
  };

  const handleDeleteElective = (elective: UserElective) => {
    setPendingDelete(elective);
  };

  const resetForm = () => {
    setEditingElective(null);
    setName('');
    setRequirements([]);
    setReqType('scale');
    setScaleKey(KEYS[0]);
    setScaleType(SCALE_TYPES[0]);
    setArticulation(ARTICULATIONS[0]);
    setDirection(DIRECTION_TYPES[2]);
    setHandConfig(HAND_CONFIGURATIONS[0]);
    setRhythm(RHYTHMIC_PERMUTATIONS[0]);
    setAccent(ACCENT_DISTRIBUTIONS[3]);
    setOctaves(OCTAVE_CONFIGURATIONS[1]);
    setScaleBpm(80);
    setDohnanyiExercise(DOHNANYI_EXERCISES[0]);
    setDohnanyiBpm(String(DOHNANYI_BPM_TARGETS[1]));
    setHanonExercise(HANON_EXERCISES[0]);
    setHanonBpm(String(HANON_BPM_TARGETS[1]));
  };

  const handleCancel = () => {
    resetForm();
  };

  React.useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-xl p-0">
        <DialogHeader className="border-b border-border/60 px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary">
              <Target className="h-4 w-4" />
            </span>
            Electives
          </DialogTitle>
          <DialogDescription className="text-xs">
            Create custom practice goals by combining scales, Dohnányi, and Hanon exercises with target BPMs.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* Left panel - Form */}
          <div className="flex w-full shrink-0 flex-col border-b border-border/60 bg-background md:w-96 md:border-b-0 md:border-r">
            <div className="space-y-4 p-4 md:flex-1 md:overflow-y-auto">
              <div className="space-y-2">
                <Label htmlFor="elective-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Elective name
                </Label>
                <Input
                  id="elective-name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., Jazz Prep, Competition Set, Morning Warmup"
                  className="text-sm"
                />
              </div>

              <div className="border-t border-border/60 my-2" />

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Add requirement
                </Label>
                <Select value={reqType} onValueChange={v => setReqType(v as 'scale' | 'dohnanyi' | 'hanon')}>
                  <SelectTrigger className="h-10 w-full min-w-0 text-sm">
                    <SelectValue className="truncate" placeholder="Select requirement type" />
                  </SelectTrigger>
                  <SelectContent>
                    {REQUIREMENT_TYPES.map(({ value, label, icon: Icon }) => (
                      <SelectItem key={value} value={value} className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {reqType === 'scale' && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Music className="h-3 w-3" />
                      Scale / Arpeggio Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Key</Label>
                        <Select value={scaleKey} onValueChange={v => setScaleKey(v as typeof KEYS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {KEYS.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Type</Label>
                        <Select value={scaleType} onValueChange={v => setScaleType(v as typeof SCALE_TYPES[number] | typeof ARPEGGIO_TYPES[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {[...SCALE_TYPES, ...ARPEGGIO_TYPES].map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Articulation</Label>
                        <Select value={articulation} onValueChange={v => setArticulation(v as typeof ARTICULATIONS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {ARTICULATIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Direction</Label>
                        <Select value={direction} onValueChange={v => setDirection(v as typeof DIRECTION_TYPES[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {DIRECTION_TYPES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Hands</Label>
                        <Select value={handConfig} onValueChange={v => setHandConfig(v as typeof HAND_CONFIGURATIONS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {HAND_CONFIGURATIONS.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Rhythm</Label>
                        <Select value={rhythm} onValueChange={v => setRhythm(v as typeof RHYTHMIC_PERMUTATIONS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {RHYTHMIC_PERMUTATIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Octaves</Label>
                        <Select value={octaves} onValueChange={v => setOctaves(v as typeof OCTAVE_CONFIGURATIONS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {OCTAVE_CONFIGURATIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Accent</Label>
                        <Select value={accent} onValueChange={v => setAccent(v as typeof ACCENT_DISTRIBUTIONS[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {ACCENT_DISTRIBUTIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-border/40">
                      <Label className="text-[11px] text-muted-foreground">Target BPM</Label>
                      <Input
                        type="number"
                        value={scaleBpm}
                        onChange={e => setScaleBpm(Math.max(40, Math.min(250, parseInt(e.target.value) || 40)))}
                        className="h-9 text-sm w-24"
                        min={40}
                        max={250}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {reqType === 'dohnanyi' && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Dumbbell className="h-3 w-3" />
                      Dohnányi Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Exercise</Label>
                        <Select value={dohnanyiExercise} onValueChange={v => setDohnanyiExercise(v as typeof DOHNANYI_EXERCISES[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {DOHNANYI_EXERCISES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Target BPM</Label>
                        <Select value={dohnanyiBpm} onValueChange={v => setDohnanyiBpm(String(parseInt(v, 10)))}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {DOHNANYI_BPM_TARGETS.map(bpm => <SelectItem key={bpm} value={String(bpm)}>{bpm} BPM</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {reqType === 'hanon' && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Zap className="h-3 w-3" />
                      Hanon Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Exercise</Label>
                        <Select value={hanonExercise} onValueChange={v => setHanonExercise(v as typeof HANON_EXERCISES[number])}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {HANON_EXERCISES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label className="text-[11px] text-muted-foreground">Target BPM</Label>
                        <Select value={hanonBpm} onValueChange={v => setHanonBpm(String(parseInt(v, 10)))}>
                          <SelectTrigger className="h-10 w-full min-w-0 text-left text-xs">
                            <SelectValue className="truncate" />
                          </SelectTrigger>
                          <SelectContent>
                            {HANON_BPM_TARGETS.map(bpm => <SelectItem key={bpm} value={String(bpm)}>{bpm} BPM</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Button 
                onClick={handleAddRequirement} 
                variant="secondary"
                className="w-full"
              >
                <Plus className="h-3.5 w-3.5" />
                Add requirement
              </Button>

              <div className="border-t border-border/60 my-2" />

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Target className="h-3 w-3" />
                  Requirements ({requirements.length})
                </Label>
                <div className="max-h-56 overflow-y-auto">
                  {requirements.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No requirements added yet</p>
                  ) : (
                    <div className="space-y-2 pr-2">
                      {requirements.map((req, index) => {
                        const ReqIcon = req.type === 'scale' ? Music : req.type === 'dohnanyi' ? Dumbbell : Zap;
                        const label = req.description.replace(/\s@\s\d+\sBPM$/, '');
                        return (
                          <div
                            key={index}
                            className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/50 px-3 py-2.5"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <ReqIcon className="h-4 w-4" />
                            </span>
                            <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={label}>
                              {label}
                            </p>
                            <Badge variant="secondary" className="shrink-0 tabular-nums">
                              {req.requiredBPM} BPM
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveRequirement(index)}
                              className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10"
                              aria-label="Remove requirement"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-border/60 p-3 flex gap-2">
              <Button variant="outline" onClick={handleCancel} className="flex-1">
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
              <Button onClick={handleSaveElective} className="flex-1" disabled={!name.trim() || requirements.length === 0}>
                <Save className="h-3.5 w-3.5" />
                {editingElective ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>

          {/* Right panel - List of electives */}
          <div className="flex flex-1 flex-col md:overflow-hidden">
            <div className="space-y-3 p-4 md:flex-1 md:overflow-y-auto">
              {electives.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-muted-foreground">
                  <div className="space-y-2">
                    <Target className="h-12 w-12 mx-auto opacity-30" />
                    <p className="text-sm font-medium">No electives yet</p>
                    <p className="text-xs">Create custom practice goals using the form</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {electives.map(elective => (
                    <Card key={elective.id} className="bg-card/50">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="truncate text-sm font-bold" title={elective.name}>{elective.name}</h4>
                              <Badge variant="secondary" className="shrink-0 text-[10px]">
                                {elective.requirements.length} {elective.requirements.length === 1 ? 'requirement' : 'requirements'}
                              </Badge>
                            </div>
                            <ul className="mt-2 space-y-1">
                              {elective.requirements.map((r, i) => {
                                const label = r.description.replace(/\s@\s\d+\sBPM$/, '');
                                return (
                                  <li key={i} className="flex items-center justify-between gap-3 text-xs">
                                    <span className="min-w-0 truncate text-muted-foreground" title={label}>{label}</span>
                                    <span className="shrink-0 font-semibold tabular-nums text-foreground">{r.requiredBPM} BPM</span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditElective(elective)}
                              className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                              aria-label={`Edit ${elective.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteElective(elective)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              aria-label={`Delete ${elective.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={pendingDelete !== null} onOpenChange={(isOpen) => { if (!isOpen) setPendingDelete(null); }}>
      <AlertDialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete elective?</AlertDialogTitle>
          <AlertDialogDescription>
            Delete &ldquo;{pendingDelete?.name}&rdquo; and its requirements? This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: 'destructive' })}
            onClick={() => {
              if (pendingDelete) {
                deleteElective(pendingDelete.id);
                if (editingElective?.id === pendingDelete.id) resetForm();
              }
              setPendingDelete(null);
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default ElectiveManager;