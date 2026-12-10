/**
 * Post-sign-in destinations.
 *
 * Anonymous visits to protected pages bounce to /login. Carrying the intended
 * destination in `?next=` lets sign-in return the user to exactly where they
 * were heading (e.g. /progress?tab=technique) instead of always dumping them
 * on the practice home screen.
 *
 * `next` is user-supplied, so it is treated as hostile: only same-origin
 * absolute paths survive, and auth pages are excluded to avoid redirect loops.
 */

const MAX_LENGTH = 512;
const BLOCKED_PREFIXES = ['/login', '/reset-password'];

export function sanitizeReturnTo(
  value: string | null | undefined,
  fallback = '/',
): string {
  if (!value || value.length > MAX_LENGTH) return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  // Control characters / whitespace have no place in an internal path.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0020\u007f]/.test(value)) return fallback;

  let url: URL;
  try {
    url = new URL(value, 'http://scales.local');
  } catch {
    return fallback;
  }
  if (url.origin !== 'http://scales.local') return fallback;
  if (BLOCKED_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) {
    return fallback;
  }
  if (url.pathname === '/landing') return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Build the /login URL that remembers where to return after sign-in. */
export function loginPath(returnTo: string): string {
  const safe = sanitizeReturnTo(returnTo);
  return safe === '/' ? '/login' : `/login?next=${encodeURIComponent(safe)}`;
}
