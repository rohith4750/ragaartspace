/**
 * Where to go after signing in. The address comes from the page's URL, which
 * anyone can write, so only follow it when it leads back into this site.
 */
export function safeCallbackPath(callbackUrl: string | null) {
  if (!callbackUrl) return null;
  try {
    const url = new URL(callbackUrl, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
