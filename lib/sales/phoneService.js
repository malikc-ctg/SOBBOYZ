import { supabase } from './supabase';
import { insertLocalEvent, markEventSynced } from './db';

/**
 * B2B COMMERCIAL & POST-CONSTRUCTION PHONE SALES SERVICE
 * Powers inside tele-sales for construction companies, general contractors,
 * commercial property managers, click-to-call, lead management, and disposition logging.
 */

export const CALL_OUTCOMES = [
  { key: 'WALKTHROUGH', label: 'Site Walkthrough Booked', color: '#3b82f6', description: 'Booked jobsite walkthrough assessment' },
  { key: 'VENDOR_LIST', label: 'Vendor List / Bids & Tenders', color: '#6366f1', description: 'Company uses vendor pre-qual list or formal tender bids' },
  { key: 'SEND_QUOTE', label: 'Send Bid / Spec Sheet', color: '#06b6d4', description: 'Requested WSIB certificate and pricing spec sheet' },
  { key: 'CALLBACK', label: 'Callback Scheduled', color: '#8b5cf6', description: 'Scheduled follow-up with Project Manager or Decision Maker' },
  { key: 'GATEKEEPER', label: 'Gatekeeper / Found DM', color: '#f59e0b', description: 'Identified Project Manager or Site Super name and direct line' },
  { key: 'CONVO', label: 'Qualified Interest', color: '#10b981', description: 'Connected with decision maker, active build in pipeline' },
  { key: 'VOICEMAIL', label: 'Left Voicemail', color: '#a855f7', description: 'Left 30-sec trade capabilities voicemail' },
  { key: 'NO_ANSWER', label: 'No Answer / Ringing', color: '#6b7280', description: 'Rang out, no answer' },
  { key: 'NOT_INTERESTED', label: 'Not Interested', color: '#ef4444', description: 'Declined or no upcoming projects' },
  { key: 'BAD_NUMBER', label: 'Bad Number', color: '#9ca3af', description: 'Disconnected or incorrect number' },
  { key: 'SALE', label: 'Contract / Job Won', color: '#10b981', description: 'Signed cleaning subcontract or purchase order issued' },
];

export const PICKUP_OUTCOMES = [
  'CONVO',
  'CONNECTED',
  'SALE',
  'WALKTHROUGH',
  'WALKTHROUGH_BOOKED',
  'SEND_QUOTE',
  'QUOTE_SENT',
  'CALLBACK',
  'JOB_WON',
  'WON',
  'INFO_SENT',
  'VENDOR_LIST',
  'NOT_INTERESTED',
  'GATEKEEPER',
];

/**
 * Normalizes and extracts phone number and extension.
 * Returns { phone, ext, display, dialable }
 */
export function parsePhoneAndExt(rawPhone, rawExt = '') {
  if (!rawPhone && !rawExt) return { phone: '', ext: '', display: '', dialable: '' };

  let phone = String(rawPhone || '').trim();
  let ext = String(rawExt || '').trim();

  // If ext is inside rawPhone (e.g. "+1 416-546-8550 ext 223" or "416-555-1234 x102" or "#102")
  const extMatch = phone.match(/\b(?:ext\.?|extension|x|#)\s*([0-9]{1,6})\b/i);
  if (extMatch) {
    if (!ext) {
      ext = extMatch[1];
    }
    phone = phone.replace(/\s*\b(?:ext\.?|extension|x|#)\s*[0-9]{1,6}\b/i, '').trim();
  }

  const baseDigits = phone.replace(/[^0-9+]/g, '');
  const dialable = ext ? `tel:${baseDigits},${ext}` : `tel:${baseDigits}`;

  return {
    phone,
    ext,
    display: ext ? `${phone} ext ${ext}` : phone,
    dialable,
  };
}

/**
 * Fetch B2B contacts queue from API (with filter)
 */
export async function fetchSalesContacts(filter = 'all') {
  try {
    const res = await fetch(`/api/sales/leads?filter=${filter}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.contacts || [];
  } catch (err) {
    console.warn('[PhoneService] API fetch failed:', err);
    return [];
  }
}

/**
 * Update B2B lead status in database
 */
export async function updateLeadStatus(leadId, status, notes = '', callbackTime = null) {
  try {
    const res = await fetch('/api/sales/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lead_id: leadId,
        status,
        notes,
        callback_time: callbackTime
      })
    });
    return await res.json();
  } catch (e) {
    console.error('[PhoneService] Update lead status failed:', e);
    return null;
  }
}

/**
 * Live In-Call Quick Enrichment & Queue Double-Click Update
 */
export async function updateLeadContact(leadId, fields = {}) {
  try {
    const res = await fetch('/api/sales/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lead_id: leadId,
        ...fields,
      })
    });
    const data = await res.json();
    if (!res.ok) {
      console.error('[PhoneService] Update lead contact failed with status', res.status, data);
      return { success: false, error: data?.error || `HTTP ${res.status}` };
    }
    return data;
  } catch (e) {
    console.error('[PhoneService] Update lead contact failed:', e);
    return { success: false, error: e.message };
  }
}

/**
 * Create a new B2B phone lead
 */
export async function createNewPhoneLead(leadData) {
  try {
    const res = await fetch('/api/sales/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leadData)
    });
    return await res.json();
  } catch (e) {
    console.error('[PhoneService] Create B2B lead failed:', e);
    return null;
  }
}

/**
 * Batch Import Leads
 */
export async function batchImportApolloLeads(leadsArray, duplicateStrategy = 'merge') {
  try {
    const res = await fetch('/api/sales/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leads: leadsArray,
        duplicate_strategy: duplicateStrategy,
      })
    });
    return await res.json();
  } catch (e) {
    console.error('[PhoneService] Batch import leads failed:', e);
    return { success: false, error: e.message };
  }
}

/**
 * Log call event (with offline SQLocal queue + Supabase sync)
 */
export async function logCallEvent({
  contactId,
  contactName,
  companyName,
  phoneNumber,
  city,
  callType = 'OUTBOUND',
  outcomeType,
  durationSeconds = 0,
  notes = '',
  callbackTime = null,
  saleDetails = null,
  repId,
  repName,
  leadStatus = null,
  followup = null
}) {
  const eventId = crypto.randomUUID();
  const timestamp = new Date().toISOString();

  let resolvedRepName = normalizeRepName(repName);
  let resolvedRepId = repId || null;

  const payload = {
    event_id: eventId,
    contact_id: contactId,
    contact_name: contactName,
    company_name: companyName || '',
    phone_number: phoneNumber,
    city: city || 'GTA',
    call_type: callType,
    outcome_type: outcomeType,
    duration_seconds: durationSeconds,
    notes: notes,
    callback_time: callbackTime,
    sale_details: saleDetails,
    rep_id: resolvedRepId,
    rep_name: resolvedRepName,
    lead_status: leadStatus,
    followup: followup,
    timestamp: timestamp,
  };

  // 1. Save locally in SQLocal
  try {
    await insertLocalEvent(eventId, 'PHONE_CALL', payload);
  } catch (err) {
    console.warn('[PhoneService] Local SQLite write failed, proceeding:', err);
  }

  // 2. Post to server endpoint with service credentials
  let serverJson = null;
  try {
    const res = await fetch('/api/sales/calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_id: eventId,
        contact_id: contactId,
        contact_name: contactName,
        company_name: companyName || '',
        phone_number: phoneNumber,
        city: city,
        call_type: callType,
        outcome_type: outcomeType,
        duration_seconds: durationSeconds,
        notes: notes,
        callback_time: callbackTime,
        sale_details: saleDetails,
        rep_id: resolvedRepId,
        rep_name: resolvedRepName,
        lead_status: leadStatus,
        followup: followup
      })
    });
    if (res.ok) {
      await markEventSynced(eventId);
      try {
        serverJson = await res.json();
      } catch (_) {
        serverJson = null;
      }
    }
  } catch (err) {
    console.warn('[PhoneService] Cloud API call log failed, will sync via engine:', err);
  }

  // Notify listeners to update stats
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sync-local-events'));
  }

  return {
    success: true,
    event_id: eventId,
    followup: serverJson ? serverJson.followup || null : null
  };
}


/**
 * Checks if a name belongs to a non-sales cleaner / field employee (e.g., Joshwa Joefield)
 */
export function isExcludedNonSalesRep(name) {
  if (!name) return false;
  const lower = String(name).trim().toLowerCase();
  return lower.includes('joshwa');
}

/**
 * Checks if a rep name or event is an automated telephony / VoIP / SMS source
 */
export function isAutomatedSource(name) {
  if (!name) return false;
  const lower = String(name).trim().toLowerCase();
  return (
    lower.includes('quo') ||
    lower.includes('voip') ||
    lower.includes('sms') ||
    lower.includes('system') ||
    lower.includes('bot') ||
    lower === 'unassigned'
  );
}

/**
 * Normalizes rep names across calls
 * Maps aliases (Ryan -> Raahim Ahmed) and variations
 */
export function normalizeRepName(name) {
  if (!name) return 'Unassigned';
  const clean = String(name).trim();
  const lower = clean.toLowerCase();
  if (lower === 'malik' || lower === 'malik campbell') return 'Malik Campbell';
  if (lower === 'ryan' || lower === 'raahim' || lower === 'raahim ahmed') return 'Raahim Ahmed';
  if (lower === 'ayaan' || lower === 'ayaan baig') return 'Ayaan Baig';
  return clean;
}

/**
 * Get call history with support for daily shift resets, historical date archives, and per-rep tracking
 * options: {
 *   period: 'today' | 'yesterday' | 'week' | 'all' | 'custom',
 *   rep: 'all' | string,
 *   date: 'YYYY-MM-DD' | null
 * }
 */
export async function getTodayCallStats(options = {}) {
  const { period = 'today', rep = 'all', date = null } = options;

  let rawCalls = [];
  try {
    const res = await fetch('/api/sales/calls?lite=1');
    if (res.ok) {
      const data = await res.json();
      rawCalls = data.calls || [];
    }
  } catch (apiErr) {
    console.warn('[PhoneService] /api/sales/calls fetch error, falling back to supabase client:', apiErr);
  }

  if (rawCalls.length === 0) {
    try {
      const PAGE_SIZE = 1000;
      const MAX_ROWS = 50000;
      const allEvents = [];
      let offset = 0;

      while (offset < MAX_ROWS) {
        const { data: batch, error } = await supabase
          .from('events')
          .select('event_id, created_at, rep_id, payload')
          .eq('type', 'PHONE_CALL')
          .order('created_at', { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);
        if (error || !batch || batch.length === 0) break;
        allEvents.push(...batch);
        if (batch.length < PAGE_SIZE) break;
        offset += PAGE_SIZE;
      }

      if (allEvents.length > 0) {
        rawCalls = allEvents.map(e => {
          let payload = e.payload;
          if (typeof payload === 'string') {
            try { payload = JSON.parse(payload); } catch { payload = {}; }
          }
          return {
            event_id: e.event_id || e.id,
            created_at: e.created_at || payload.timestamp,
            rep_id: e.rep_id || payload.rep_id,
            rep_name: payload.rep_name || 'Malik Campbell',
            contact_id: payload.contact_id,
            contact_name: payload.contact_name,
            company_name: payload.company_name,
            phone_number: payload.phone_number,
            city: payload.city,
            call_type: payload.call_type || 'OUTBOUND',
            outcome_type: payload.outcome_type,
            duration_seconds: payload.duration_seconds || 0,
            notes: payload.notes || '',
            ai_summary: payload.ai_summary || null,
            transcript: null,
            recording_url: null,
            timestamp: payload.timestamp || e.created_at,
            callback_time: payload.callback_time,
            sale_details: payload.sale_details,
          };
        });
      }
    } catch (sbErr) {
      console.warn('[PhoneService] Supabase fallback error:', sbErr);
    }
  }

  // Normalize all call records
  const allCalls = rawCalls.map(c => {
    const isAuto = isAutomatedSource(c.rep_name);
    const repName = isAuto ? c.rep_name : normalizeRepName(c.rep_name);
    const dateObj = new Date(c.created_at || c.timestamp || Date.now());
    const localDate = dateObj.toLocaleDateString('en-CA'); // YYYY-MM-DD
    return {
      ...c,
      rep_name: repName,
      isAutomated: isAuto,
      localDate,
      dateObj
    };
  });

  // Calculate today and yesterday local date strings
  const now = new Date();
  const todayStr = now.toLocaleDateString('en-CA');
  const yesterdayObj = new Date(now);
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterdayStr = yesterdayObj.toLocaleDateString('en-CA');

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Group calls by date (Shift archives)
  const dateMap = {};
  allCalls.forEach(c => {
    const d = c.localDate;
    if (!dateMap[d]) {
      dateMap[d] = {
        date: d,
        calls: [],
        reps: new Set(),
      };
    }
    dateMap[d].calls.push(c);
    if (!isAutomatedSource(c.rep_name) && !isExcludedNonSalesRep(c.rep_name)) {
      dateMap[d].reps.add(normalizeRepName(c.rep_name));
    }
  });

  const byDate = Object.keys(dateMap)
    .sort((a, b) => b.localeCompare(a))
    .map(d => {
      const dayCalls = dateMap[d].calls;
      const repDayCalls = dayCalls.filter(c => !c.isAutomated && !c.outcome_type?.startsWith('SMS'));
      const dials = repDayCalls.length;
      const pickups = repDayCalls.filter(c => PICKUP_OUTCOMES.includes(c.outcome_type)).length;
      const noAnswers = repDayCalls.filter(c => ['NO_ANSWER', 'VOICEMAIL', 'BUSY'].includes(c.outcome_type)).length;
      const infoSent = repDayCalls.filter(c => ['SEND_QUOTE', 'INFO_SENT', 'QUOTE_SENT', 'VENDOR_LIST'].includes(c.outcome_type)).length;
      const walkthroughs = repDayCalls.filter(c => ['WALKTHROUGH', 'WALKTHROUGH_BOOKED'].includes(c.outcome_type)).length;
      const jobsWon = repDayCalls.filter(c => ['SALE', 'JOB_WON', 'WON'].includes(c.outcome_type)).length;
      const connectRate = dials > 0 ? ((pickups / dials) * 100).toFixed(1) : '0.0';

      let label = d;
      if (d === todayStr) label = 'Today (Live Shift)';
      else if (d === yesterdayStr) label = 'Yesterday';
      else {
        try {
          const parts = d.split('-');
          const dt = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
          label = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        } catch {
          label = d;
        }
      }

      return {
        date: d,
        label,
        isToday: d === todayStr,
        isYesterday: d === yesterdayStr,
        dials,
        pickups,
        noAnswers,
        infoSent,
        walkthroughs,
        jobsWon,
        connectRate,
        reps: Array.from(dateMap[d].reps),
        calls: dayCalls
      };
    });

  const matchesPeriod = (c) => {
    if (date) return c.localDate === date;
    if (period === 'today') return c.localDate === todayStr;
    if (period === 'yesterday') return c.localDate === yesterdayStr;
    if (period === 'week') return c.dateObj >= sevenDaysAgo;
    return true; // 'all'
  };

  // Group calls by rep (Pre-seed real team reps dynamically from database with titles)
  const repMap = {};
  try {
    const { data: dbReps } = await supabase.from('reps').select('user_id, display_name, title');
    (dbReps || []).forEach(r => {
      const name = r.display_name;
      if (name && !isExcludedNonSalesRep(name) && !repMap[name]) {
        repMap[name] = {
          repName: name,
          repTitle: r.title || 'Sales Representative',
          repId: r.user_id,
          totalCalls: [],
          todayCalls: [],
          yesterdayCalls: [],
          periodCalls: []
        };
      }
    });
  } catch (err) {
    console.warn('[PhoneService] Error seeding reps from view:', err);
  }

  allCalls.forEach(c => {
    // Exclude automated system / VoIP / SMS bots and non-sales cleaners from sales rep cards
    if (isAutomatedSource(c.rep_name) || isExcludedNonSalesRep(c.rep_name) || (c.source === 'quo_webhook' && isAutomatedSource(c.rep_name)) || c.outcome_type?.startsWith('SMS')) {
      return;
    }
    const r = normalizeRepName(c.rep_name);
    if (!repMap[r]) {
      repMap[r] = {
        repName: r,
        totalCalls: [],
        todayCalls: [],
        yesterdayCalls: [],
        periodCalls: []
      };
    }
    repMap[r].totalCalls.push(c);
    if (c.localDate === todayStr) repMap[r].todayCalls.push(c);
    if (c.localDate === yesterdayStr) repMap[r].yesterdayCalls.push(c);
    if (matchesPeriod(c)) repMap[r].periodCalls.push(c);
  });

  const byRep = Object.keys(repMap)
    .filter(r => !isAutomatedSource(r) && !isExcludedNonSalesRep(r))
    .map(r => {
      const repData = repMap[r];
      const repCalls = repData.totalCalls;
      const periodCalls = repData.periodCalls;
      const dials = repCalls.length;
      const todayDials = repData.todayCalls.length;
      const pickups = repCalls.filter(c => PICKUP_OUTCOMES.includes(c.outcome_type)).length;
      const todayPickups = repData.todayCalls.filter(c => PICKUP_OUTCOMES.includes(c.outcome_type)).length;
      const noAnswers = repCalls.filter(c => ['NO_ANSWER', 'VOICEMAIL', 'BUSY'].includes(c.outcome_type)).length;
      const walkthroughs = repCalls.filter(c => ['WALKTHROUGH', 'WALKTHROUGH_BOOKED'].includes(c.outcome_type)).length;
      const infoSent = repCalls.filter(c => ['SEND_QUOTE', 'INFO_SENT', 'QUOTE_SENT', 'VENDOR_LIST'].includes(c.outcome_type)).length;
      const jobsWon = repCalls.filter(c => ['SALE', 'JOB_WON', 'WON'].includes(c.outcome_type)).length;
      const connectRate = dials > 0 ? ((pickups / dials) * 100).toFixed(1) : '0.0';
      const todayConnectRate = todayDials > 0 ? ((todayPickups / todayDials) * 100).toFixed(1) : '0.0';

      const periodDials = periodCalls.length;
      const periodPickups = periodCalls.filter(c => PICKUP_OUTCOMES.includes(c.outcome_type)).length;
      const periodNoAnswers = periodCalls.filter(c => ['NO_ANSWER', 'VOICEMAIL', 'BUSY'].includes(c.outcome_type)).length;
      const periodWalkthroughs = periodCalls.filter(c => ['WALKTHROUGH', 'WALKTHROUGH_BOOKED'].includes(c.outcome_type)).length;
      const periodInfoSent = periodCalls.filter(c => ['SEND_QUOTE', 'INFO_SENT', 'QUOTE_SENT', 'VENDOR_LIST'].includes(c.outcome_type)).length;
      const periodJobsWon = periodCalls.filter(c => ['SALE', 'JOB_WON', 'WON'].includes(c.outcome_type)).length;
      const periodConnectRate = periodDials > 0 ? ((periodPickups / periodDials) * 100).toFixed(1) : '0.0';
      
      const sortedCalls = [...repCalls].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const lastCallAt = sortedCalls[0]?.created_at || null;

      return {
        repName: r,
        totalDials: dials,
        todayDials,
        pickups,
        todayPickups,
        noAnswers,
        walkthroughs,
        infoSent,
        jobsWon,
        connectRate,
        todayConnectRate,
        periodDials,
        periodPickups,
        periodNoAnswers,
        periodWalkthroughs,
        periodInfoSent,
        periodJobsWon,
        periodConnectRate,
        lastCallAt,
        calls: repCalls
      };
    })
    .sort((a, b) => (b.periodDials - a.periodDials) || (b.totalDials - a.totalDials));

  const repNames = byRep.map(r => r.repName);

  // Filter calls based on options (period, rep, date)
  let filteredCalls = allCalls;

  if (rep && rep !== 'all') {
    const targetRep = normalizeRepName(rep).toLowerCase();
    filteredCalls = filteredCalls.filter(c => normalizeRepName(c.rep_name).toLowerCase() === targetRep);
  }

  if (date) {
    filteredCalls = filteredCalls.filter(c => c.localDate === date);
  } else if (period === 'today') {
    filteredCalls = filteredCalls.filter(c => c.localDate === todayStr);
  } else if (period === 'yesterday') {
    filteredCalls = filteredCalls.filter(c => c.localDate === yesterdayStr);
  } else if (period === 'week') {
    filteredCalls = filteredCalls.filter(c => c.dateObj >= sevenDaysAgo);
  } // 'all' keeps all

  const repCallsInView = filteredCalls.filter(c => !c.isAutomated && !c.outcome_type?.startsWith('SMS'));
  const dials = repCallsInView.length;
  const pickups = repCallsInView.filter(c => PICKUP_OUTCOMES.includes(c.outcome_type)).length;
  const noAnswers = repCallsInView.filter(c => ['NO_ANSWER', 'VOICEMAIL', 'BUSY'].includes(c.outcome_type)).length;
  const infoSent = repCallsInView.filter(c => ['SEND_QUOTE', 'INFO_SENT', 'QUOTE_SENT', 'VENDOR_LIST'].includes(c.outcome_type)).length;
  const jobsWon = repCallsInView.filter(c => ['SALE', 'JOB_WON', 'WON'].includes(c.outcome_type)).length;
  const walkthroughs = repCallsInView.filter(c => ['WALKTHROUGH', 'WALKTHROUGH_BOOKED'].includes(c.outcome_type)).length;
  const callbacks = repCallsInView.filter(c => c.outcome_type === 'CALLBACK').length;

  let revenue = 0;
  repCallsInView.forEach(c => {
    if (['SALE', 'JOB_WON', 'WON'].includes(c.outcome_type) && c.sale_details?.job_total) {
      revenue += parseFloat(String(c.sale_details.job_total).replace(/[^0-9.]/g, '')) || 0;
    }
  });

  const connectRate = dials > 0 ? ((pickups / dials) * 100).toFixed(1) : '0.0';
  const closeRate = pickups > 0 ? ((jobsWon / pickups) * 100).toFixed(1) : '0.0';

  const todayCalls = allCalls.filter(c => c.localDate === todayStr);

  return {
    dials,
    pickups,
    noAnswers,
    infoSent,
    jobsWon,
    totalCalls: dials,
    connects: pickups,
    walkthroughs,
    callbacks,
    sales: jobsWon,
    connectRate,
    closeRate,
    revenue,
    calls: filteredCalls,
    todayCalls,
    allCalls,
    byDate,
    byRep,
    repNames,
    todayStr,
    yesterdayStr,
    currentPeriod: period,
    currentRep: rep,
    selectedDate: date
  };
}
