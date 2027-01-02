import React, { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useScales } from '@/context/ScalesContext';
import { Share2, CheckCircle } from 'lucide-react';
import { showError, showSuccess } from '@/utils/toast';
import { cn } from '@/lib/utils';
import { getGradeRequirements } from '@/lib/scales';
import { getRequirementBpm } from '@/lib/mastery';

type ShareData = { title?: string; text?: string; url?: string };

interface ShareProgressProps {
  className?: string;
}

// Share links must point at the domain the app is actually served from.
// Hardcoding a made-up domain broke every shared link (act 338, 11 Dec 2026).
const APP_URL =
  typeof window !== 'undefined' && window.location.origin
    ? window.location.origin
    : 'https://scalesos.vercel.app';

const ShareProgress: React.FC<ShareProgressProps> = ({ className }) => {
  const { log, scaleMasteryBPMMap, exerciseMasteryBPMMap, streak } = useScales();
  const [copied, setCopied] = useState(false);

  const shareText = useMemo(() => {
    const allGrade10 = getGradeRequirements(10);
    let mastered = 0;
    let topBpm = 0;

    allGrade10.forEach(req => {
      const bpm = getRequirementBpm(req, scaleMasteryBPMMap, exerciseMasteryBPMMap);
      if (bpm >= req.requiredBPM) mastered++;
      if (bpm > topBpm) topBpm = bpm;
    });

    const totalMinutes = log.reduce((sum, e) => sum + e.durationMinutes, 0);
    const streakText = streak.current_streak > 0
      ? `${streak.current_streak}-day streak`
      : 'Just started';

    return `🎹 ${streakText} on Scales.os — ${mastered}/${allGrade10.length} mastered, top BPM ${topBpm}, ${totalMinutes}m logged.`;
  }, [log, scaleMasteryBPMMap, exerciseMasteryBPMMap, streak]);

  const handleShare = useCallback(async () => {
    const navigatorShare = (navigator as { share?: (data: ShareData) => Promise<void> }).share;
    if (navigatorShare) {
      try {
        await navigatorShare({
          title: 'My Scales.os practice progress',
          text: `${shareText} ${APP_URL}`,
        });
        return;
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${APP_URL}`);
    } catch {
      showError('Could not copy your progress.');
      return;
    }
    showSuccess('Progress copied to clipboard.');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shareText]);

  return (
    <Button
      onClick={handleShare}
      variant="outline"
      size="sm"
      className={cn('flex h-10 items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary focus-scale', className)}
    >
      {copied ? (
        <CheckCircle className="h-3.5 w-3.5 text-success" />
      ) : (
        <Share2 className="h-3.5 w-3.5" />
      )}
      {copied ? 'Copied!' : 'Share progress'}
    </Button>
  );
};

export default ShareProgress;
