/**
 * The service worker caches Supabase responses (see vite.config.ts) keyed by
 * URL only, not by user. Clear them on sign-out so the next person on a
 * shared device can never be served the previous user's data while offline.
 */
const USER_DATA_CACHES = ['supabase-api', 'pdf-storage'];

export async function clearUserDataCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  await Promise.all(
    USER_DATA_CACHES.map((name) => window.caches.delete(name).catch(() => false)),
  );
}
