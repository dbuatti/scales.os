import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PracticeStats from '@/components/PracticeStats';
import PracticeHeatmap from '@/components/PracticeHeatmap';
import RepertoireStats from '@/components/RepertoireStats';
import ScaleGrid from '@/components/ScaleGrid';
import PracticeLog from '@/components/PracticeLog';
import PageContainer from '@/components/PageContainer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useScales } from '@/context/ScalesContext';
import { Skeleton } from '@/components/ui/skeleton';
import GradeTracker from '@/components/GradeTracker';
import TempoProgressionChart from '@/components/TempoProgressionChart';
import WeeklyActivityChart from '@/components/WeeklyActivityChart';
import TechniqueRadar from '@/components/TechniqueRadar';
import ShareProgress from '@/components/ShareProgress';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { RefreshCw, PlayCircle, AlertCircle, LayoutDashboard, Piano, History, Download, BookOpen, Target, MoreHorizontal } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { cn } from '@/lib/utils';
import { useSupabaseSession } from '@/hooks/use-supabase-session';
import { useRepertoire } from '@/context/RepertoireContext';
import { buildExport, downloadJson, exportFilename } from '@/lib/export-data';
import { showSuccess } from '@/utils/toast';
import EmptyState from '@/components/EmptyState';

const PROGRESS_TABS = ['overview', 'technique', 'history'] as const;
type ProgressTab = (typeof PROGRESS_TABS)[number];
const TAB_TITLES: Record<ProgressTab, string> = {
  overview: 'Progress — Overview · Scales.os',
  technique: 'Progress — Technique · Scales.os',
  history: 'Progress — History · Scales.os',
};

const ProgressPage: React.FC = () => {
  const { isLoading, refetchData, progressMap, updatePracticeStatus, log, scaleMasteryBPMMap, exerciseMasteryBPMMap } = useScales();
  const { session } = useSupabaseSession();
  const { documents } = useRepertoire();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  // Tabs are URL state (?tab=technique) so a view can be refreshed, bookmarked
  // and arrived at from the 404 page / a login bounce — not lost on reload.
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: ProgressTab = (PROGRESS_TABS as readonly string[]).includes(tabParam ?? '')
    ? (tabParam as ProgressTab)
    : 'overview';

  const handleTabChange = (value: string) => {
    const next = (PROGRESS_TABS as readonly string[]).includes(value) ? value : 'overview';
    setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true });
  };

  React.useEffect(() => {
    document.title = TAB_TITLES[activeTab];
  }, [activeTab]);

  const handleExport = () => {
    downloadJson(
      buildExport({
        email: session?.user?.email ?? null,
        log,
        scaleMasteryBPMMap,
        exerciseMasteryBPMMap,
        documents,
      }),
      exportFilename(),
    );
    showSuccess('Export downloaded.');
  };

  React.useEffect(() => {
    try {
      localStorage.setItem('scales.progress.visited', '1');
    } catch {
      // storage unavailable
    }
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetchData();
    setIsRefreshing(false);
  };

  const stasisItems = Object.entries(progressMap).filter(([_, status]) => status === 'stasis');

  if (isLoading) {
    return (
      <PageContainer aria-busy="true" aria-live="polite">
        <PageHeader eyebrow="Progress" title="Your Mastery" description="See your mastery across every technique, and spot what has stalled." />
        <Skeleton className="h-40 w-full bg-card/50" />
        <Skeleton className="h-[500px] w-full bg-card/50" />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Progress"
        title="Your Mastery"
        description="See your mastery across every technique, and spot what has stalled."
        actions={
          log.length > 0 ? (
            <div className="flex items-center gap-2">
              <ShareProgress />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-primary focus-scale"
                    aria-label="More progress actions"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={handleExport} className="min-h-10 font-medium">
                    <Download className="mr-2 h-4 w-4" />
                    Export data
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => void handleRefresh()}
                    disabled={isRefreshing}
                    className="min-h-10 font-medium"
                  >
                    <RefreshCw className={cn('mr-2 h-4 w-4', isRefreshing && 'animate-spin')} />
                    Sync now
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null
        }
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="flex flex-col gap-8">
        <TabsList aria-label="Progress sections" className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border/60 bg-transparent p-0">
          <TabsTrigger
            value="overview"
            className="shrink-0 gap-2 rounded-none border-b-2 border-transparent px-2 py-2.5 text-sm font-bold text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary sm:px-3"
          >
            <LayoutDashboard className="h-4 w-4 max-sm:hidden" />
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="technique"
            className="shrink-0 gap-2 rounded-none border-b-2 border-transparent px-2 py-2.5 text-sm font-bold text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary sm:px-3"
          >
            <Piano className="h-4 w-4 max-sm:hidden" />
            Technique
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="shrink-0 gap-2 rounded-none border-b-2 border-transparent px-2 py-2.5 text-sm font-bold text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary sm:px-3"
          >
            <History className="h-4 w-4 max-sm:hidden" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="flex flex-col gap-8">
          {log.length === 0 ? (
            <EmptyState
              icon={LayoutDashboard}
              title="No practice data yet"
              description="Start a practice session to see your mastery, consistency, and tempo progress here."
              action={
                <Button asChild variant="default" className="mt-2 font-bold">
                  <Link to="/">Start a session</Link>
                </Button>
              }
              className="py-16"
            />
          ) : (
            <>
              <div>
                <p className="mb-2 text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  Overview
                </p>
                <PracticeStats />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <PracticeHeatmap log={log} />
                </div>
                <div className="lg:col-span-1">
                  <WeeklyActivityChart />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TempoProgressionChart />
                <div>
                  <p className="mb-2 text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Technique Mastery
                  </p>
                  <TechniqueRadar />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <p className="mb-2 text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    Repertoire
                  </p>
                  <RepertoireStats />
                </div>
                <GradeTracker />
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="technique" className="flex flex-col gap-8">
          {stasisItems.length > 0 && (
            <div className="border border-warning/40 bg-warning/5 p-4">
              <p className="flex items-center gap-2 text-warning font-bold">
                <AlertCircle className="w-5 h-5" />
                Technique Stasis
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                These items were marked as "Too Hard" and are currently hidden from suggestions.
              </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {stasisItems.map(([id]) => (
                    <div key={id} className="flex items-center justify-between rounded-xl border border-border/50 bg-card/60 p-3 shadow-sm backdrop-blur-xl">
                      <span className="max-w-[200px] truncate text-sm font-medium">{id.split('-').slice(0, 2).join(' ')}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updatePracticeStatus(id, 'untouched')}
                        className="text-xs text-primary hover:bg-primary/10"
                      >
                        <PlayCircle className="w-4 h-4 mr-1" />
                        Reactivate
                      </Button>
                    </div>
                  ))}
                </div>
            </div>
          )}

          <ScaleGrid />
        </TabsContent>

        <TabsContent value="history" className="flex flex-col gap-8">
          <PracticeLog />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
};

export default ProgressPage;
