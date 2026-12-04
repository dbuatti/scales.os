import React from 'react';
import { useIsAdmin } from '@/hooks/use-admin';

interface AdminOnlyProps {
  children: React.ReactNode;
  /** Rendered for everyone who is not an admin (defaults to nothing). */
  fallback?: React.ReactNode;
}

/**
 * Hides operator-only tooling (Supabase setup, migrations) from customers.
 * Always visible in local development so setup stays frictionless.
 */
const AdminOnly: React.FC<AdminOnlyProps> = ({ children, fallback = null }) => {
  const { isAdmin, isLoading } = useIsAdmin();
  if (import.meta.env.DEV || isAdmin) return <>{children}</>;
  if (isLoading) return null;
  return <>{fallback}</>;
};

export default AdminOnly;
