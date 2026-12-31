// Google Analytics 4 helpers for the public site (seaofblue.ca).
// Every call is a no-op when the tag is not loaded (other domains, private
// pages, local dev, or an ad blocker), so callers never need to check.

export const GA_MEASUREMENT_ID = 'G-JWS97WMMQC';

type Gtag = (command: 'event' | 'config' | 'js', target: string | Date, params?: Record<string, unknown>) => void;

declare global {
  interface Window {
    gtag?: Gtag;
  }
}

export function trackEvent(name: string, params?: Record<string, unknown>) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', name, params);
    }
  } catch {
    // analytics must never break the page
  }
}

/** A quote or lead form was saved. `form` says which form; no personal details are sent. */
export function trackLead(form: string, path?: string | null) {
  trackEvent('generate_lead', { form, lead_path: path ?? undefined });
}
