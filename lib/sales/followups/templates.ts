/**
 * Email templates for SOB Sales Follow-Up Engine (Appendix C).
 * Pure functions returning { subject, body }.
 */

export interface TemplateContext {
  service_area: string;
  is_same_day?: boolean;
  call_note?: string;
  next_step?: string;
  project_name?: string;
  site_address?: string;
  has_usable_site_address?: boolean;
  site_contact_sentence?: string;
  day?: string;
  time?: string;
  when_future?: string;
  when_past?: string;
  quote_amount?: string;
  scope_phase?: string;
  job_date?: string;
  original_month?: string;
  referrer_first_name?: string;
  referrer_full_name?: string;
  city?: string;
  company_name?: string;
  rep_first_name?: string;
  call_day_simple?: string;
  proof_sentence?: string;
  is_property_management?: boolean;
  is_restaurant?: boolean;
  is_franchise?: boolean;
}

export type TemplateFunction = (ctx: TemplateContext) => { subject: string; body: string };

export const TEMPLATES: Record<string, TemplateFunction> = {
  // C.1 No-answer drip
  drip_1: (ctx) => {
    const proj = ctx.project_name || (ctx.company_name && !['commercial prospect'].includes(ctx.company_name.toLowerCase()) ? ctx.company_name : '');

    const callPhrase = ctx.is_same_day
      ? 'today'
      : (ctx.call_day_simple === 'yesterday' ? 'yesterday' : ctx.call_day_simple);
    const callSentence = callPhrase === 'today' || callPhrase === 'yesterday'
      ? `I called ${callPhrase} and missed you.`
      : (callPhrase ? `I called you on ${callPhrase} and missed you.` : 'I called you recently and missed you.');

    const rep = ctx.rep_first_name || 'Malik';
    const inRegion = ctx.city ? `in ${ctx.city}` : ctx.service_area;
    const proofCity = ctx.city || 'Mississauga';

    if (ctx.is_restaurant) {
      const subject = proj
        ? `Overnight kitchen and dining cleaning for ${proj}`
        : 'Overnight kitchen and dining cleaning for your restaurants';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `Our overnight crews support independent restaurants, bars, and multi-unit QSR locations across ${proofCity} and the GTA with fixed pricing and before and after photos every shift.`;

      return {
        subject,
        body: [
          `${callSentence} I’m ${rep} with Sea of Blue Inc. Our after-hours crews give restaurant owners and GMs ${inRegion} one fixed-price team that finishes and locks up before morning prep. ${proof}`,
          'We cover nightly dining room and washroom cleaning, kitchen floor degreasing, range and exhaust hood cleaning, tile and grout scrubbing, patio pressure washing, and new store fit-out cleans. Which location or upcoming deep clean can we price for you?',
        ].join('\n\n'),
      };
    }

    if (ctx.is_property_management) {
      const subject = proj
        ? `Cleaning, turnovers and building upkeep for ${proj}`
        : 'Cleaning, turnovers and building upkeep for your properties';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `We support condos, rental portfolios, and commercial plazas across ${proofCity} and the GTA with fixed pricing and before and after photos on every job.`;

      return {
        subject,
        body: [
          `${callSentence} I’m ${rep} with Sea of Blue Inc. Instead of coordinating several contractors, we give property and asset managers ${inRegion} one fixed-price team for recurring common area cleaning, unit turnovers, and building upkeep. ${proof}`,
          'We handle day and night porters, garbage and amenity rooms, between-tenant move-out cleans, carpet cleaning, paint touch-ups, drywall patching, and junk removal. Which building or upcoming turnover can we price for you?',
        ].join('\n\n'),
      };
    }

    if (ctx.is_franchise) {
      const subject = proj
        ? `After-hours cleaning and floor care for ${proj}`
        : 'After-hours cleaning and floor care for your locations';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `We support multi-unit franchise stores across ${proofCity} and the GTA with fixed pricing and before and after photos every visit.`;

      return {
        subject,
        body: [
          `${callSentence} I’m ${rep} with Sea of Blue Inc. We give multi-unit franchise operators ${inRegion} one fixed-price after-hours crew for recurring store cleaning, floor care, and new location turnovers. ${proof}`,
          'We handle nightly store and washroom cleaning, strip and wax, carpet extraction, storefront glass, exterior washdowns, and post-renovation cleans. Which store or upcoming clean can we price for you?',
        ].join('\n\n'),
      };
    }

    const subject = proj ? `Closeout clean for ${proj}` : 'Closeout clean for your current projects';
    const proof = ctx.proof_sentence
      ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
      : `Most recently we turned over a 35,000 sq ft commercial facility in ${proofCity}.`;

    return {
      subject,
      body: [
        `${callSentence} I’m ${rep} with Sea of Blue Inc. We do rough, final, and touch-up cleans for commercial construction sites ${inRegion}. ${proof}`,
        'Who books the final clean on your current projects? If it’s you, send me the square footage and finish date for one site and I will send a fixed price.',
      ].join('\n\n'),
    };
  },

  drip_2: (ctx) => {
    if (ctx.is_restaurant) {
      return {
        subject: 'Overnight crews and before-and-after photos',
        body: [
          'Overnight restaurant cleaners often rush past the cookline or skip range and floor degreasing when nobody is there to check before morning prep.',
          'Our after-hours crews send time-stamped before and after photos after every shift or deep clean, bundling nightly FOH, BOH kitchen, range and exhaust degreasing, tile and grout scrubbing, and patio washdowns under one fixed price. Are you open to a quick off-hours walkthrough this week?',
        ].join('\n\n'),
      };
    }
    if (ctx.is_property_management) {
      return {
        subject: 'One vendor for unit turnovers and common areas',
        body: [
          'Chasing separate vendors for move-out cleans, paint and drywall touch-ups, junk removal, and common area upkeep slows down unit turnovers.',
          'We bundle recurring building cleaning, between-tenant unit turnovers, problem-unit resets, and exterior grounds upkeep under one fixed-price team with before and after photos on every job. Do you have any vacant units or buildings up for review this month?',
        ].join('\n\n'),
      };
    }
    if (ctx.is_franchise) {
      return {
        subject: 'One after-hours crew across your locations',
        body: [
          'Chasing different local cleaners for nightly store upkeep, floor strip and wax, storefront windows, and renovation turnovers makes quality hard to control across locations.',
          'We bundle recurring store cleaning, periodic floor care, and exterior upkeep under one fixed-price team with before and after photos every visit. Are any of your stores up for a cleaning review this month?',
        ].join('\n\n'),
      };
    }
    return {
      subject: 'Dust after your last trades',
      body: [
        'Closeout cleans get undone when flooring, paint, or touch-up trades come in after the cleaners leave.',
        'We schedule around your final trades and include a touch-up visit before the owner walkthrough. Which site finishes next?',
      ].join('\n\n'),
    };
  },

  drip_3: (ctx) => {
    const proj = ctx.project_name || (ctx.company_name && !['commercial prospect'].includes(ctx.company_name.toLowerCase()) ? ctx.company_name : '');

    const rep = ctx.rep_first_name || 'Malik';
    const inRegion = ctx.city ? `in ${ctx.city}` : ctx.service_area;
    const proofCity = ctx.city || 'Mississauga';

    let callRef = 'my call recently';
    if (ctx.is_same_day) {
      callRef = 'my call earlier today';
    } else if (ctx.call_day_simple === 'yesterday') {
      callRef = 'my call yesterday';
    } else if (ctx.call_day_simple) {
      callRef = `my call on ${ctx.call_day_simple}`;
    }

    if (ctx.is_restaurant) {
      const subject = proj ? `Fixed cleaning quote for ${proj}` : 'Fixed quote for your kitchen and dining room';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `We serve independent restaurants, bars, and multi-unit QSR franchises across ${proofCity} and the GTA.`;

      return {
        subject,
        body: [
          `I’ve been trying to reach you since ${callRef}. I’m ${rep} with Sea of Blue Inc. Our overnight crews handle nightly FOH cleaning, kitchen floor, range and exhaust degreasing, floor scrubbing, patio washdowns, and new store fit-outs ${inRegion}. ${proof}`,
          'You can book a one-time kitchen and exhaust reset or bundle recurring overnight service at a fixed price. What off-hours time works for a 10-minute walkthrough so I can send a fixed quote with our WSIB and insurance certificates?',
        ].join('\n\n'),
      };
    }

    if (ctx.is_property_management) {
      const subject = proj ? `Fixed pricing for ${proj}’s buildings` : 'Fixed pricing for your buildings and turnovers';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `We serve high-rise and low-rise condos, rental portfolios, commercial offices, and retail plazas in ${proofCity} and the GTA.`;

      return {
        subject,
        body: [
          `I’ve been trying to reach you since ${callRef}. I’m ${rep} with Sea of Blue Inc. We take cleaning, unit turnovers, renovation cleans, and exterior upkeep off your plate ${inRegion}. ${proof}`,
          'You can book services individually or bundle them under one agreement at a fixed price. Send over one building or unit turnover scope and I will send back a fixed quote with our WSIB and insurance certificates attached.',
        ].join('\n\n'),
      };
    }

    if (ctx.is_franchise) {
      const subject = proj ? `Fixed cleaning quote for ${proj}` : 'Fixed cleaning quote for your locations';
      const proof = ctx.proof_sentence
        ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
        : `We serve franchise storefronts and multi-unit operators across ${proofCity} and the GTA.`;

      return {
        subject,
        body: [
          `I’ve been trying to reach you since ${callRef}. I’m ${rep} with Sea of Blue Inc. We take after-hours store cleaning, strip and wax, carpet care, and renovation cleans off your plate ${inRegion}. ${proof}`,
          'Send over one store location or scope and I will send back a fixed price with before and after photo reporting plus our WSIB and insurance certificates attached.',
        ].join('\n\n'),
      };
    }

    const subject = proj ? `Quote for ${proj}’s final clean` : 'Quote for your project’s final clean';
    const proof = ctx.proof_sentence
      ? `${ctx.proof_sentence.replace(/[.]+$/, '')}.`
      : `Our last turnover was a 35,000 sq ft commercial site in ${proofCity}.`;

    return {
      subject,
      body: [
        `I’ve been trying to reach you since ${callRef}. I’m ${rep} with Sea of Blue Inc. We handle post-construction cleans for commercial sites ${inRegion}, from rough clean through final touch-up. ${proof}`,
        'If you send me the square footage and target finish date for one active site, I will send back a fixed price with our insurance and WSIB paperwork attached.',
      ].join('\n\n'),
    };
  },

  drip_4: (ctx) => {
    if (ctx.is_restaurant) {
      return {
        subject: 'Wrong person?',
        body: 'Not sure if kitchen, exhaust, and overnight restaurant cleaning runs through you. If a GM or operations manager on your team handles vendor quotes, point me to them and I’ll leave you alone.',
      };
    }
    if (ctx.is_property_management) {
      return {
        subject: 'Wrong person?',
        body: 'Not sure if building cleaning, unit turnovers, and property upkeep run through you. If another property or asset manager on your team handles vendor quotes, point me to them and I’ll leave you alone.',
      };
    }
    if (ctx.is_franchise) {
      return {
        subject: 'Wrong person?',
        body: 'Not sure if store cleaning and floor care quotes run through you. If an operations or store manager on your team handles vendors, point me to them and I’ll leave you alone.',
      };
    }
    return {
      subject: 'Wrong person?',
      body: 'Not sure if closeout cleaning even runs through you. If someone else on your team books it, point me to them and I’ll leave you alone.',
    };
  },

  // C.2 Pick-up follow-up
  pickup_recap: (ctx) => {
    const greeting = ctx.is_same_day ? 'Thanks for taking my call today.' : 'Thanks for taking my call.';
    return {
      subject: 'Following up on our call',
      body: `${greeting} You mentioned ${ctx.call_note}.\n\nNext step: ${ctx.next_step}.\n\nSo you have it on file: we are WSIB insured with $5 million liability coverage, and each cleaning phase is booked separately at a fixed price.`,
    };
  },

  pickup_day3: (ctx) => {
    if (ctx.project_name) {
      return {
        subject: `Update on ${ctx.project_name}?`,
        body: `Is ${ctx.project_name} still on schedule, and when will it be ready for the final clean?`,
      };
    }
    return {
      subject: 'Your next project',
      body: 'Which of your projects finishes next, and when?',
    };
  },

  pickup_day7: () => ({
    subject: 'Pricing by phase',
    body: 'We price the rough clean, pre-final clean, and final turnover clean separately. Which phases should I price for your next project?',
  }),

  pickup_day14: () => ({
    subject: 'Should I check back later?',
    body: 'If nothing is coming up soon, what month should I check back with you?',
  }),

  // C.3 Info sent follow-up
  info_day2: () => ({
    subject: 'The info I sent',
    body: 'Did the info I sent cover what you need, or should I also send our WSIB clearance certificate and insurance certificate?',
  }),

  info_day6: () => ({
    subject: 'Fixed price for your next project',
    body: 'Which project should I price? Send me the address and square footage, and I will send back a fixed price.',
  }),

  info_day12: () => ({
    subject: 'Closing the loop',
    body: 'Is a cleaner already lined up for your next closeout, or should I check back closer to the date?',
  }),

  // C.4 Walkthrough
  wt_confirm: (ctx) => {
    const contactSentence = ctx.site_contact_sentence || '';
    if (ctx.has_usable_site_address && ctx.site_address) {
      return {
        subject: `Walkthrough confirmed for ${ctx.day} at ${ctx.time}`,
        body: `Confirming our walkthrough at ${ctx.site_address} on ${ctx.day} at ${ctx.time}.${contactSentence} If anything changes on your end, reply here.`,
      };
    }
    return {
      subject: `Walkthrough confirmed for ${ctx.day} at ${ctx.time}`,
      body: `Confirming our walkthrough on ${ctx.day} at ${ctx.time}.${contactSentence} What is the site address?`,
    };
  },

  wt_no_show: (ctx) => {
    if (ctx.has_usable_site_address && ctx.site_address) {
      return {
        subject: 'Missed you at the walkthrough',
        body: `We came to ${ctx.site_address} ${ctx.when_past} and missed you. What day works to reschedule?`,
      };
    }
    return {
      subject: 'Missed you at the walkthrough',
      body: `We came by for the walkthrough ${ctx.when_past} and missed you. What day works to reschedule?`,
    };
  },

  wt_rescheduled: (ctx) => {
    if (ctx.has_usable_site_address && ctx.site_address) {
      return {
        subject: `New walkthrough time: ${ctx.day} at ${ctx.time}`,
        body: `Confirming the new time for our walkthrough at ${ctx.site_address}: ${ctx.day} at ${ctx.time}. If that changes, reply here.`,
      };
    }
    return {
      subject: `New walkthrough time: ${ctx.day} at ${ctx.time}`,
      body: `Confirming the new time for our walkthrough: ${ctx.day} at ${ctx.time}. What is the site address?`,
    };
  },

  wt_quote: (ctx) => {
    const subject = ctx.has_usable_site_address && ctx.site_address
      ? `Your quote for ${ctx.site_address}`
      : 'Your quote';

    let body = 'Your quote is attached. The price is fixed. What date do you need the clean done?';
    if (ctx.quote_amount && ctx.scope_phase) {
      body = `Your quote is attached: ${ctx.quote_amount} for the ${ctx.scope_phase}. The price is fixed. What date do you need the clean done?`;
    } else if (ctx.quote_amount) {
      body = `Your quote is attached: ${ctx.quote_amount}. The price is fixed. What date do you need the clean done?`;
    }

    return { subject, body };
  },

  // C.5 Quote follow-up
  quote_day2: (ctx) => ({
    subject: 'Questions on the quote?',
    body: ctx.has_usable_site_address && ctx.site_address
      ? `Any questions on the quote for ${ctx.site_address}?`
      : 'Any questions on the quote I sent?',
  }),

  quote_day5: () => ({
    subject: 'Locking in your date',
    body: 'What date do you need the clean done? Once you confirm, I will book the crew for that day.',
  }),

  quote_day10: (ctx) => ({
    subject: 'Should I keep the quote open?',
    body: ctx.has_usable_site_address && ctx.site_address
      ? `Should I keep the quote for ${ctx.site_address} open, or has the project changed?`
      : 'Should I keep your quote open, or has the project changed?',
  }),

  // C.6 Callback
  cb_confirm: (ctx) => ({
    subject: `Talk ${ctx.when_future}`,
    body: `Confirming I will call you ${ctx.when_future}. If that time stops working, reply with a better one.`,
  }),

  cb_missed: (ctx) => ({
    subject: `Missed you ${ctx.when_past}`,
    body: `I called you ${ctx.when_past} as planned and missed you. What time works better?`,
  }),

  // C.7 Customer (Job Won)
  won_thanks: (ctx) => {
    const subject = 'Thanks for choosing Sea of Blue';
    if (ctx.job_date && ctx.has_usable_site_address && ctx.site_address) {
      return {
        subject,
        body: `Thanks for choosing Sea of Blue Inc. Your clean is booked for ${ctx.job_date} at ${ctx.site_address}. Who should our crew contact on site that day?`,
      };
    }
    if (ctx.job_date) {
      return {
        subject,
        body: `Thanks for choosing Sea of Blue Inc. Your clean is booked for ${ctx.job_date}. Who should our crew contact on site that day?`,
      };
    }
    return {
      subject,
      body: 'Thanks for choosing Sea of Blue Inc. What date should we book your clean, and who should our crew contact on site?',
    };
  },

  won_referral: (ctx) => ({
    subject: 'Who else should I talk to?',
    body: ctx.has_usable_site_address && ctx.site_address
      ? `Thanks again for having us at ${ctx.site_address}. Who else on your team, or at another company you work with, should I talk to about their next closeout?`
      : 'Thanks again for having us on your project. Who else on your team, or at another company you work with, should I talk to about their next closeout?',
  }),

  won_next_project: () => ({
    subject: 'Your next closeout',
    body: 'When does your next project finish? Send me the date and I will book the crew.',
  }),

  // C.8 Recheck
  recheck_email: (ctx) => ({
    subject: 'Checking back',
    body: `When we spoke in ${ctx.original_month}, you had no projects coming up. Is anything finishing in the next few months?`,
  }),

  // C.9 Referral intro
  ref_intro: (ctx) => ({
    subject: ctx.referrer_first_name
      ? `${ctx.referrer_first_name} gave me your name`
      : 'Closeout cleaning on your projects',
    body: `${ctx.referrer_full_name} gave me your name. Sea of Blue Inc. does post-construction cleaning for non-residential sites ${ctx.service_area}.\n\nWhen does your next project need a final clean?`,
  }),
};
