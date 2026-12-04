import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Save, X, Target, Music, Dumbbell, Zap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { ScrollArea } from '@/components/ui/scroll-area';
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

  const handleDeleteElective = (id: string) => {
    if (confirm('Delete this elective?')) {
      deleteElective(id);
    }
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-3xl flex-col gap-0 overflow-hidden rounded-xl p-0">
        <DialogHeader className="border-b border-border/60 px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
            <span className="rounded-lg bg-primary/10 p-1.5 text-primary">
              <Target className="h-4 w-4" />
            </span>
            User Electives
          </DialogTitle>
          <DialogDescription className="text-xs">
            Create custom practice goals by combining scales, Dohnányi, and Hanon exercises with target BPMs.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Left panel - Form */}
          <div className="flex w-96 flex-col border-r border-border/60 bg-background">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="elective-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Elective Name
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
                  Add Requirement
                </Label>
                <Select value={reqType} onValueChange={v => setReqType(v as 'scale' | 'dohnanyi' | 'hanon')}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Select requirement type" />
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
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Key</Label>
                        <Select value={scaleKey} onValueChange={v => setScaleKey(v as typeof KEYS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {KEYS.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Type</Label>
                        <Select value={scaleType} onValueChange={v => setScaleType(v as typeof SCALE_TYPES[number] | typeof ARPEGGIO_TYPES[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[...SCALE_TYPES, ...ARPEGGIO_TYPES].map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Articulation</Label>
                        <Select value={articulation} onValueChange={v => setArticulation(v as typeof ARTICULATIONS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ARTICULATIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Direction</Label>
                        <Select value={direction} onValueChange={v => setDirection(v as typeof DIRECTION_TYPES[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DIRECTION_TYPES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Hands</Label>
                        <Select value={handConfig} onValueChange={v => setHandConfig(v as typeof HAND_CONFIGURATIONS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {HAND_CONFIGURATIONS.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Rhythm</Label>
                        <Select value={rhythm} onValueChange={v => setRhythm(v as typeof RHYTHMIC_PERMUTATIONS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {RHYTHMIC_PERMUTATIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Accent</Label>
                        <Select value={accent} onValueChange={v => setAccent(v as typeof ACCENT_DISTRIBUTIONS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ACCENT_DISTRIBUTIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Octaves</Label>
                        <Select value={octaves} onValueChange={v => setOctaves(v as typeof OCTAVE_CONFIGURATIONS[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {OCTAVE_CONFIGURATIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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
                        className="text-sm w-24"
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
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Exercise</Label>
                        <Select value={dohnanyiExercise} onValueChange={v => setDohnanyiExercise(v as typeof DOHNANYI_EXERCISES[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DOHNANYI_EXERCISES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Target BPM</Label>
                        <Select value={dohnanyiBpm} onValueChange={v => setDohnanyiBpm(String(parseInt(v, 10)))}>
                          <SelectTrigger className="h-8 text-xs w-24">
                            <SelectValue />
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
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Exercise</Label>
                        <Select value={hanonExercise} onValueChange={v => setHanonExercise(v as typeof HANON_EXERCISES[number])}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {HANON_EXERCISES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">Target BPM</Label>
                        <Select value={hanonBpm} onValueChange={v => setHanonBpm(String(parseInt(v, 10)))}>
                          <SelectTrigger className="h-8 text-xs w-24">
                            <SelectValue />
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
                className="w-full gap-2"
                disabled={!name.trim()}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Requirement
              </Button>

              <div className="border-t border-border/60 my-2" />

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Target className="h-3 w-3" />
                  Requirements ({requirements.length})
                </Label>
                <ScrollArea className="h-48">
                  {requirements.length === 0 ? (
                    <p className="text-center text-xs text-muted-foreground py-4">No requirements added yet</p>
                  ) : (
                    <div className="space-y-2">
                      {requirements.map((req, index) => (
                        <div 
                          key={index} 
                          className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-card/50 p-2 text-xs"
                        >
                          <div className="flex-1 min-w-0 truncate">
                            <span className="font-medium text-foreground">
                              {req.type === 'scale' ? 'Scale' : req.type === 'dohnanyi' ? 'Dohnányi' : 'Hanon'}
                            </span>
                            <span className="ml-2 text-muted-foreground">@ {req.requiredBPM} BPM</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveRequirement(index)}
                            className="h-6 w-6 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>

            <div className="border-t border-border/60 p-3 flex gap-2">
              <Button variant="outline" onClick={handleCancel} className="flex-1">
                <X className="h-3.5 w-3.5 mr-1.5" />
                Cancel
              </Button>
              <Button onClick={handleSaveElective} className="flex-1" disabled={!name.trim() || requirements.length === 0}>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                {editingElective ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>

          {/* Right panel - List of electives */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {electives.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-muted-foreground">
                  <div className="space-y-2">
                    <Target className="h-12 w-12 mx-auto opacity-30" />
                    <p className="text-sm font-medium">No electives yet</p>
                    <p className="text-xs">Create custom practice goals using the form on the left</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {electives.map(elective => (
                    <Card key={elective.id} className="bg-card/50">
                      <CardContent className="pt-3 pb-3 pr-3 pl-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm truncate">{elective.name}</h4>
                              <Badge variant="secondary" className="text-[10px]">
                                {elective.requirements.length} requirements
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {elective.requirements.map(r => 
                                `${r.type === 'scale' ? 'Scale' : r.type === 'dohnanyi' ? 'Dohnányi' : 'Hanon'} @ ${r.requiredBPM} BPM`
                              ).join(', ')}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditElective(elective)}
                              className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            >
                              <Target className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteElective(elective.id)}
                              className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
  );
};

export default ElectiveManager;