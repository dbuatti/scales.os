import { Link, useLocation } from "react-router-dom";
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart2, BookOpen, Compass, Home, Play } from 'lucide-react';

const SECTIONS = [
  { to: '/', label: 'Practice', icon: Play },
  { to: '/reader', label: 'Reader', icon: BookOpen },
  { to: '/progress', label: 'Progress', icon: BarChart2 },
] as const;

const NotFound = () => {
  const location = useLocation();

  return (
    // AppLayout already renders the page <main>; a nested <main> here would
    // create duplicate landmarks for assistive tech.
    <div className="flex min-h-[50vh] items-center justify-center p-4">
      <Card className="surface w-full max-w-md animate-in fade-in slide-in-from-bottom-2 duration-300">
        <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
          <div className="rounded-xl bg-primary/10 p-3 text-primary" aria-hidden="true">
            <Compass className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Error 404</p>
            <h1 className="font-display text-3xl tracking-tight">Page not found</h1>
            <p className="text-sm text-muted-foreground">
              <span className="break-all font-semibold text-foreground">{location.pathname}</span> doesn&apos;t exist or has moved.
            </p>
          </div>
          <Button asChild className="w-full font-bold focus-scale">
            <Link to="/">
              <Home className="mr-2 h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
          </Button>
          <nav aria-label="Go to a section" className="flex w-full flex-wrap items-center justify-center gap-1 border-t border-border/60 pt-4">
            {SECTIONS.map(({ to, label, icon: Icon }) => (
              <Button key={label} asChild variant="ghost" size="sm" className="min-h-10 font-semibold text-muted-foreground hover:text-primary">
                <Link to={to} aria-label={`Go to ${label}`}>
                  <Icon className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              </Button>
            ))}
          </nav>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
