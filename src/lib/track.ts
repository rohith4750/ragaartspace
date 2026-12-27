// Lightweight client-side attribution & funnel event helper.
// Stores the first traffic source of the browser session (UTM or referrer).

const SOURCE_KEY = 'raaga-traffic-source';

function sanitizeSource(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'direct';
}

function detectSource(): string {
  const params = new URLSearchParams(window.location.search);
  const utm = params.get('utm_source') || params.get('ref');
  if (utm) return sanitizeSource(utm);

  const ref = document.referrer;
  if (!ref) return 'direct';
  try {
    const host = new URL(ref).hostname.toLowerCase();
    if (host === window.location.hostname) return 'direct';
    if (host.includes('instagram')) return 'instagram';
    if (host.includes('youtube') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('whatsapp') || host.includes('wa.me')) return 'whatsapp';
    if (host.includes('facebook') || host.includes('fb.')) return 'facebook';
    if (host.includes('google')) return 'google';
    if (host.includes('pinterest')) return 'pinterest';
    return sanitizeSource(host.replace(/^www\./, '').split('.')[0]);
  } catch {
    return 'direct';
  }
}

export function getTrafficSource(): string {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('utm_source') || params.get('ref')) {
      const fresh = detectSource();
      sessionStorage.setItem(SOURCE_KEY, fresh);
      return fresh;
    }
    const existing = sessionStorage.getItem(SOURCE_KEY);
    if (existing) return existing;
    const detected = detectSource();
    sessionStorage.setItem(SOURCE_KEY, detected);
    return detected;
  } catch {
    return 'direct';
  }
}

export function trackEvent(type: 'view' | 'add_to_cart', artworkId: string) {
  if (typeof window === 'undefined') return;
  try {
    if (type === 'view') {
      const seenKey = `raaga-viewed-${artworkId}`;
      if (sessionStorage.getItem(seenKey)) return;
      sessionStorage.setItem(seenKey, '1');
    }
    const source = getTrafficSource();
    void fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, artworkId, source }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never break shopping.
  }
}
