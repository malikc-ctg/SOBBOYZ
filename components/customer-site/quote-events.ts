// Fire-and-forget funnel logging for the quote form. Never throws and never
// blocks: it uses sendBeacon (or a keepalive fetch) instead of a server action,
// so a slow or failing log call cannot delay saving the lead.

import type { FunnelQuestion, FunnelStep, QuoteEvent } from '@/lib/quote/events';
import type { QuotePath } from '@/content/quote-paths';

const ENDPOINT = '/api/quote-events';

/** Random v4 UUID; not tied to the person in any way. */
export function newQuoteSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  } catch {
    return '';
  }
}

function send(event: QuoteEvent) {
  try {
    if (!event.sessionId) return;
    const body = JSON.stringify(event);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))) return;
    }
    void fetch(ENDPOINT, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function logStepView(sessionId: string, path: QuotePath | null, step: FunnelStep) {
  send({ sessionId, path, event: 'step_view', step, question: null, answer: null });
}

export function logAnswer(
  sessionId: string,
  path: QuotePath | null,
  step: FunnelStep,
  question: FunnelQuestion,
  answer: string
) {
  send({ sessionId, path, event: 'answer', step, question, answer });
}
