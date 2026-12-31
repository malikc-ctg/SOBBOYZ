'use server';

import { headers } from 'next/headers';
import { createServiceClient } from '@/lib/supabase/server';
import { buildHomeLead, parseHomeQuiz } from '@/lib/quote/lead';
import type { HomeQuizSubmission } from '@/lib/quote/types';

export type LeadPath = 'home' | 'construction' | 'pm' | 'business' | 'vendor_docs';

export interface PublicLeadPayload {
  path: LeadPath;
  leadId?: string | null;
  companyName?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  city?: string;
  serviceType?:
    | 'standard_clean'
    | 'deep_clean'
    | 'reset_clean'
    | 'move_in_clean'
    | 'move_out_clean'
    | 'recurring_standard'
    | 'recurring_deep'
    | 'commercial_cleaning'
    | 'post_construction_clean'
    | null;
  preferredDate?: string | null;
  homeBedrooms?: number | null;
  homeBathrooms?: number | null;
  homeSizeSqft?: number | null;
  quotedPrice?: number | null;
  notes?: string;
  honeypot?: string;
  /**
   * Homeowner quiz answers. When present, the server works out the package,
   * prices, priority and internal notes itself and ignores any price, size or
   * service type sent by the browser.
   */
  homeQuiz?: HomeQuizSubmission | null;
}

type SupabaseService = Awaited<ReturnType<typeof createServiceClient>>;

/** Updates the existing lead when there is one, otherwise inserts. */
async function writeLead(
  supabase: SupabaseService,
  record: Record<string, unknown>,
  leadId: string | null | undefined
): Promise<{ id?: string; error?: unknown }> {
  if (leadId) {
    const { data: updated, error: updateError } = await supabase
      .from('leads')
      .update(record)
      .eq('id', leadId)
      .select('id')
      .single();

    if (!updateError && updated) {
      return { id: updated.id };
    }
  }

  const { data, error } = await supabase.from('leads').insert(record).select('id').single();
  if (error || !data) return { error: error ?? new Error('No row returned') };
  return { id: data.id };
}

const ipBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) {
    return false;
  }
  entry.count += 1;
  return true;
}

const SOURCE_MAP: Record<LeadPath, string> = {
  home: 'website_home',
  construction: 'website_construction',
  pm: 'website_pm',
  business: 'website_business',
  vendor_docs: 'website_vendor_docs',
};

export async function savePublicLead(
  payload: PublicLeadPayload
): Promise<{ success: boolean; leadId?: string; error?: string }> {
  try {
    if (payload.honeypot && payload.honeypot.trim().length > 0) {
      return { success: true };
    }

    const hdrs = headers();
    const forwarded = hdrs.get('x-forwarded-for');
    const ip = forwarded?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(ip)) {
      return { success: false, error: 'Too many requests. Please wait a moment and try again.' };
    }

    const name = (payload.customerName || '').trim();
    const phone = (payload.customerPhone || '').trim();
    const email = (payload.customerEmail || '').trim();

    if (!name || !phone) {
      return { success: false, error: 'Name and phone are required.' };
    }

    const isB2B = payload.path !== 'home';
    if (isB2B) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) {
        return { success: false, error: 'A valid email address is required.' };
      }
    }

    // Homeowner quiz: everything priced and scored here, on the server.
    let serviceType = payload.serviceType ?? null;
    let preferredDate = payload.preferredDate || null;
    let homeBedrooms = payload.homeBedrooms ?? null;
    let homeBathrooms = payload.homeBathrooms ?? null;
    let homeSizeSqft = payload.homeSizeSqft ?? null;
    let quotedPrice = payload.quotedPrice ?? null;
    let notes = payload.notes ? payload.notes.trim() : '';
    if (payload.path === 'home' && payload.homeQuiz) {
      const quiz = parseHomeQuiz(payload.homeQuiz);
      if (!quiz) {
        return { success: false, error: 'Please check your answers and try again.' };
      }
      const lead = buildHomeLead(quiz, payload.city);
      serviceType = lead.serviceType;
      preferredDate = null;
      homeBedrooms = lead.homeBedrooms;
      homeBathrooms = lead.homeBathrooms;
      homeSizeSqft = lead.homeSizeSqft;
      quotedPrice = lead.quotedPrice;
      notes = lead.notes;
    }

    const supabase = await createServiceClient();
    const pipelineTag = payload.path === 'home' ? 'residential' : 'b2b';
    const noteLines = [
      `Pipeline: ${pipelineTag} (${payload.path})`,
      notes,
    ].filter(Boolean);

    const record: Record<string, unknown> = {
      source: SOURCE_MAP[payload.path],
      company_name: payload.companyName?.trim() || null,
      customer_name: name,
      customer_phone: phone,
      customer_email: email || null,
      city: payload.city?.trim() || null,
      service_type: serviceType,
      preferred_date: preferredDate,
      home_bedrooms: homeBedrooms,
      home_bathrooms: homeBathrooms,
      home_size_sqft: homeSizeSqft,
      quoted_price: quotedPrice,
      notes: noteLines.join('\n'),
      status: 'new',
    };

    let result = await writeLead(supabase, record, payload.leadId);

    // reset_clean is added by migration 20260622194900. If the live database
    // does not accept it yet, save the lead as move_out_clean so it is not lost.
    if (result.error && record.service_type === 'reset_clean') {
      console.error('savePublicLead reset_clean rejected, retrying as move_out_clean:', result.error);
      result = await writeLead(
        supabase,
        {
          ...record,
          service_type: 'move_out_clean',
          notes: `${record.notes}\nSaved as move_out_clean because the database rejected reset_clean (Full Reset).`,
        },
        payload.leadId
      );
    }

    if (result.error || !result.id) {
      console.error('savePublicLead insert error:', result.error);
      return { success: false, error: 'Could not save request.' };
    }

    return { success: true, leadId: result.id };
  } catch (err) {
    console.error('savePublicLead unexpected error:', err);
    return { success: false, error: 'Unexpected error.' };
  }
}
