'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { GA_MEASUREMENT_ID, trackEvent } from '@/lib/analytics/gtag';

// Pages that hold account or sign-in data are left out, so their URLs
// (which can carry sign-in codes) are never sent to Google.
const PRIVATE_PATHS = ['/portal', '/login', '/forgot-password', '/onboarding'];

export default function GoogleAnalytics() {
  const [shouldTrack, setShouldTrack] = useState(false);

  useEffect(() => {
    // Only on the customer-facing site (seaofblue.ca), like MetricoolScript.
    const { hostname, pathname } = window.location;
    if (!hostname.includes('seaofblue.ca')) return;
    if (PRIVATE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;
    setShouldTrack(true);
  }, []);

  useEffect(() => {
    if (!shouldTrack) return;
    // One listener catches every phone and email link on the site.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href^="tel:"], a[href^="mailto:"]');
      if (!link) return;
      const href = link.getAttribute('href') ?? '';
      trackEvent(href.startsWith('tel:') ? 'phone_click' : 'email_click', {
        link_location: window.location.pathname,
      });
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, [shouldTrack]);

  if (!shouldTrack) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
      </Script>
    </>
  );
}
