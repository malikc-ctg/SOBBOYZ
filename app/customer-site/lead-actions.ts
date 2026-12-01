'use server';

import { headers } from 'next/headers';
import { createServiceClient } from '@/lib/supabase/server';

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

    const supabase = await createServiceClient();
    const pipelineTag = payload.path === 'home' ? 'residential' : 'b2b';
    const noteLines = [
      `Pipeline: ${pipelineTag} (${payload.path})`,
      payload.notes ? payload.notes.trim() : '',
    ].filter(Boolean);

    const record: Record<string, unknown> = {
      source: SOURCE_MAP[payload.path],
      company_name: payload.companyName?.trim() || null,
      customer_name: name,
      customer_phone: phone,
      customer_email: email || null,
      city: payload.city?.trim() || null,
      service_type: payload.serviceType ?? null,
      preferred_date: payload.preferredDate || null,
      home_bedrooms: payload.homeBedrooms ?? null,
      home_bathrooms: payload.homeBathrooms ?? null,
      home_size_sqft: payload.homeSizeSqft ?? null,
      quoted_price: payload.quotedPrice ?? null,
      notes: noteLines.join('\n'),
      status: 'new',
    };

    if (payload.leadId) {
      const { data: updated, error: updateError } = await supabase
        .from('leads')
        .update(record)
        .eq('id', payload.leadId)
        .select('id')
        .single();

      if (!updateError && updated) {
        return { success: true, leadId: updated.id };
      }
    }

    const { data, error } = await supabase
      .from('leads')
      .insert(record)
      .select('id')
      .single();

    if (error) {
      console.error('savePublicLead insert error:', error);
      return { success: false, error: 'Could not save request.' };
    }

    return { success: true, leadId: data.id };
  } catch (err) {
    console.error('savePublicLead unexpected error:', err);
    return { success: false, error: 'Unexpected error.' };
  }
}
