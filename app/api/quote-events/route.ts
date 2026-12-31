import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { rateLimit } from '@/lib/rate-limit';
import { validateQuoteEvent } from '@/lib/quote/events';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 2048;

/**
 * Quote form funnel logging. Public and anonymous: accepts only the fixed
 * step and answer ids in lib/quote/events.ts, writes with the service role,
 * and always answers 204 so the form never waits on or reacts to it.
 */
export async function POST(request: Request) {
  const done = new NextResponse(null, { status: 204 });
  try {
    const limited = await rateLimit(request, { maxRequests: 120, windowMs: 60_000 });
    if (limited) return done;

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return done;

    const event = validateQuoteEvent(JSON.parse(text));
    if (!event) return done;

    const supabase = await createServiceClient();
    const { error } = await supabase.from('quote_funnel_events').insert({
      session_id: event.sessionId,
      path: event.path,
      event: event.event,
      step: event.step,
      question: event.question,
      answer: event.answer,
    });
    if (error) console.warn('quote-events insert failed:', error.message);
  } catch {
    // Logging must never affect the form.
  }
  return done;
}
