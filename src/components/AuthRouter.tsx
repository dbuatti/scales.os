import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { Routes, Route, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSupabaseSession } from '@/hooks/use-supabase-session';
import { Skeleton } from '@/components/ui/skeleton';
import { track } from '@/lib/analytics';
import { supabase } from '@/integrations/supabase/client';
import { loginPath, sanitizeReturnTo } from '@/lib/return-to';

import AppLayout from './AppLayout';
import AdminOnly from './AdminOnly';

// Route-level code splitting: the marketing page should not pay for the
// practice UI, charts, or PDF viewer.
// The signed-in shell (practice contexts, transport, settings) is only needed
// once a session exists, so anonymous visitors never download it.
const AuthenticatedShell = lazy(() => import('./AuthenticatedShell'));
const LandingPage = lazy(() => import('@/pages/LandingPage'));
const Login = lazy(() => import('@/pages/Login'));
const Index = lazy(() => import('@/pages/Index'));
const ProgressPage = lazy(() => import('@/pages/Progress'));
const ProPage = lazy(() => import('@/pages/Pro'));
const ReaderPage = lazy(() => import('@/pages/ReaderPage'));
const BusinessPlan = lazy(() => import('@/pages/BusinessPlan'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const Legal = lazy(() => import('@/pages/Legal'));
const Setup = lazy(() => import('@/pages/Setup'));

const PUBLIC_TITLES: Record<string, string> = {
  '/': 'Scales.os — The practice log for piano technique',
  '/landing': 'Scales.os — The practice log for piano technique',
  '/login': 'Sign in · Scales.os',
  '/pro': 'Pro · Scales.os',
  '/privacy': 'Privacy · Scales.os',
  '/terms': 'Terms · Scales.os',
  '/reset-password': 'Reset password · Scales.os',
};

const AUTH_TITLES: Record<string, string> = {
  '/': 'Practice · Scales.os',
  '/progress': 'Progress · Scales.os',
  '/reader': 'Reader · Scales.os',
  '/business-plan': 'Business plan · Scales.os',
  '/pro': 'Pro · Scales.os',
  '/privacy': 'Privacy · Scales.os',
  '/terms': 'Terms · Scales.os',
  '/setup': 'Setup · Scales.os',
  '/reset-password': 'Reset password · Scales.os',
};

const PASSWORD_RECOVERY_KEY = 'scales.password_recovery';

const readPasswordRecoveryState = () => {
  try {
    return window.sessionStorage.getItem(PASSWORD_RECOVERY_KEY) === '1';
  } catch {
    return false;
  }
};

const RouteFallback: React.FC = () => (
  <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
    <div className="size-6 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden="true" />
    <span className="sr-only">Loading</span>
  </div>
);

// Wrapper component to provide children to AppLayout for public routes
const PublicLayoutWrapper: React.FC = () => {
  const { pathname } = useLocation();
  const bleed = pathname === '/' || pathname === '/landing' || pathname === '/login';

  return (
    <AppLayout bleed={bleed}>
      <Outlet />
    </AppLayout>
  );
};

const AuthRouter: React.FC = () => {
  const { session, isLoading } = useSupabaseSession();
  const location = useLocation();
  const navigate = useNavigate();
  const trackedSession = useRef(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = React.useState(readPasswordRecoveryState);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        try {
          window.sessionStorage.setItem(PASSWORD_RECOVERY_KEY, '1');
        } catch {
          // Continue in memory if session storage is unavailable.
        }
        setIsPasswordRecovery(true);
        navigate('/reset-password', { replace: true });
      } else if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') {
        try {
          window.sessionStorage.removeItem(PASSWORD_RECOVERY_KEY);
        } catch {
          // The in-memory state still protects this tab.
        }
        setIsPasswordRecovery(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const titles = session ? AUTH_TITLES : PUBLIC_TITLES;
    document.title = titles[location.pathname] ?? 'Scales.os';
  }, [location.pathname, session]);

  useEffect(() => {
    if (session && !trackedSession.current) {
      trackedSession.current = true;
      track('session_start');
    }
  }, [session]);

  if (isLoading) {
    return (
      <main
        className="flex min-h-[calc(100vh-64px)] items-center justify-center p-6 sm:p-8"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="flex w-full max-w-6xl flex-col gap-4" role="status">
          <span className="sr-only">Loading your workspace</span>
          <Skeleton className="h-8 w-48 bg-card/50" />
          <Skeleton className="h-[min(600px,calc(100vh-180px))] w-full bg-card/50" />
        </div>
      </main>
    );
  }

  const routes = session ? (
    <Routes>
      <Route element={<AuthenticatedShell />}>
        <Route path="/" element={<Index />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/pro" element={<ProPage />} />
        <Route path="/reader" element={<ReaderPage />} />
        <Route path="/business-plan" element={<BusinessPlan />} />
        {/* Recovery links sign the user in, so this must stay reachable with a session */}
        <Route
          path="/reset-password"
          element={isPasswordRecovery ? <ResetPassword /> : <Navigate to="/" replace />}
        />
        <Route path="/privacy" element={<Legal kind="privacy" />} />
        <Route path="/terms" element={<Legal kind="terms" />} />
        <Route path="/setup" element={<AdminOnly fallback={<NotFound />}><Setup /></AdminOnly>} />
      </Route>
      {/* Redirect any public routes to authenticated home if logged in,
          honouring a remembered ?next= destination from the login bounce. */}
      <Route
        path="/login"
        element={<Navigate to={sanitizeReturnTo(new URLSearchParams(location.search).get('next'))} replace />}
      />
      <Route path="/landing" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} /> {/* Catch-all for protected routes */}
    </Routes>
  ) : (
    <Routes>
      <Route element={<PublicLayoutWrapper />}>
        <Route path="/login" element={<Login />} />
        <Route path="/pro" element={<ProPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/" element={<LandingPage />} /> {/* Default public route */}
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy" element={<Legal kind="privacy" />} />
        <Route path="/terms" element={<Legal kind="terms" />} />
        {import.meta.env.DEV && <Route path="/setup" element={<Setup />} />}
      </Route>
      {/* Redirect any protected routes to login if not logged in, remembering
          the intended destination so sign-in can return the user to it. */}
      <Route path="/progress" element={<Navigate to={loginPath(`${location.pathname}${location.search}`)} replace />} />
      <Route path="/reader" element={<Navigate to={loginPath(`${location.pathname}${location.search}`)} replace />} />
      <Route path="/business-plan" element={<Navigate to={loginPath(`${location.pathname}${location.search}`)} replace />} />
      <Route path="*" element={<NotFound />} /> {/* Catch-all for public routes */}
    </Routes>
  );

  return <Suspense fallback={<RouteFallback />}>{routes}</Suspense>;
};

export default AuthRouter;
