import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Link } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useZenMode } from '@/context/ZenModeContext';
import ClearPracticeDataButton from './ClearPracticeDataButton';
import DeleteAccountButton from './DeleteAccountButton';

interface SettingsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SettingsSheet: React.FC<SettingsSheetProps> = ({ open, onOpenChange }) => {
  const { isZenMode, toggleZenMode } = useZenMode();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="text-left">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">Settings</p>
          <SheetTitle className="font-display text-2xl tracking-tight">Make it yours</SheetTitle>
          <SheetDescription className="text-sm">
            Focus options. Practice data is unaffected.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-border/60 pt-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold leading-tight">
              <Crown className="size-4 text-primary" aria-hidden="true" />
              Scales Pro
            </p>
            <p className="text-[10px] text-muted-foreground">Unlimited method books and your full tempo history.</p>
          </div>
          <Button type="button" variant="outline" size="sm" asChild className="h-10 shrink-0 font-bold">
            <Link to="/pro" onClick={() => onOpenChange(false)}>View</Link>
          </Button>
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-border/60 pt-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">Zen mode</p>
            <p className="text-[10px] text-muted-foreground">Hide the chrome and focus on the keys.</p>
          </div>
          <Button type="button" variant={isZenMode ? 'default' : 'outline'} size="sm" onClick={toggleZenMode} aria-label="Zen mode" aria-pressed={isZenMode} className="h-10 min-w-14 shrink-0 font-bold">
            {isZenMode ? 'On' : 'Off'}
          </Button>
        </div>
        <div className="mt-6 space-y-2 border-t border-border/60 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Danger zone</p>
          <ClearPracticeDataButton />
          <div className="pt-3">
            <p className="mb-2 text-xs leading-relaxed text-muted-foreground">
              Want everything gone instead? This also removes your method books and
              Pro access. Your shared sign-in stays active.
            </p>
            <DeleteAccountButton onDeleted={() => onOpenChange(false)} />
          </div>
        </div>
        <SheetFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full font-bold">
            Done
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default SettingsSheet;