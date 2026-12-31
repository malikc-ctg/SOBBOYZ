/**
 * Returns `target` only when it is a page on this site. Values such as
 * `//evil.com` or `javascript:...` in a login link would otherwise run or open
 * right after someone signs in.
 */
export function safeRedirectPath(target: string | null | undefined, fallback: string): string {
  if (!target || !target.startsWith('/')) return fallback;
  try {
    const base = 'https://site.invalid';
    const url = new URL(target, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
