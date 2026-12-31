'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ENABLE_BID_UPLOAD } from '@/content/flags';
import { company } from '@/content/site';
import { discountPct, pathTiles, QuotePath, wizardCopy } from '@/content/quote-paths';
import { savePublicLead } from '@/app/customer-site/lead-actions';
import type { PackageType, PropertyType } from '@/lib/pricing/constants';
import { coverageFor } from '@/lib/quote/coverage';
import { joinMulti, type FunnelQuestion, type FunnelStep } from '@/lib/quote/events';
import { isRecurring, matchPackage } from '@/lib/quote/match';
import { BATH_LIMITS, clampBaths, findSize, sizeChoices } from '@/lib/quote/place';
import {
  addOnIncludedIn,
  addOnPrice,
  formatDollars,
  quoteQuiz,
  relevantAddOns,
  type PriceResult,
} from '@/lib/quote/pricing';
import {
  PLACE_TYPES,
  type HomeQuizSubmission,
  type HowOften,
  type LastCleaned,
  type Problem,
  type QuizAddOnId,
  type QuizAnswers,
  type QuoteStage,
  type Situation,
  type Timing,
} from '@/lib/quote/types';
import { logAnswer, logStepView, newQuoteSessionId } from '@/components/customer-site/quote-events';
import { trackEvent, trackLead } from '@/lib/analytics/gtag';

/* ============ PATHS AND STEPS ============ */

/** First homeowner step. Every place that starts the home path uses this. */
const HOME_FIRST_STEP = 'h_situation';

const FIRST_STEP: Record<QuotePath, string> = {
  home: HOME_FIRST_STEP,
  construction: 'c_phases',
  pm: 'pm_type',
  business: 'b_space',
};

/** Homeowner steps. Before a situation is picked, assume the longest path. */
function homeSteps(situation: Situation | null): string[] {
  return [
    HOME_FIRST_STEP,
    situation === 'move' ? 'h_empty' : 'h_last',
    'h_problems',
    'h_place',
    ...(situation === null || situation === 'upkeep' ? ['h_freq'] : []),
    'h_contact',
    'result',
  ];
}

function parseForParam(raw: string | null | undefined): QuotePath | null {
  if (raw === 'home' || raw === 'construction' || raw === 'pm' || raw === 'business') {
    return raw;
  }
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const home = wizardCopy.home;

export function QuoteWizard({
  initialPath,
  onPathChange,
}: {
  initialPath?: QuotePath | null;
  onPathChange?: (p: QuotePath | null) => void;
}) {
  const [selectedPath, setSelectedPath] = useState<QuotePath | null>(initialPath ?? null);
  const [stepKey, setStepKey] = useState<string>(() => (initialPath ? FIRST_STEP[initialPath] : 'who'));

  // Sync URL ?for= on client mount
  useEffect(() => {
    if (initialPath) return;
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('for');
    const parsed = parseForParam(param);
    if (parsed) {
      setSelectedPath(parsed);
      onPathChange?.(parsed);
      setStepKey(FIRST_STEP[parsed]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Home quiz state
  const [situation, setSituation] = useState<Situation | null>(null);
  const [empty, setEmpty] = useState<boolean | null>(null);
  const [lastCleaned, setLastCleaned] = useState<LastCleaned | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [placeType, setPlaceType] = useState<PropertyType | null>(null);
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [fullBaths, setFullBaths] = useState(1);
  const [halfBaths, setHalfBaths] = useState(0);
  const [howOften, setHowOften] = useState<HowOften | null>(null);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [addOnIds, setAddOnIds] = useState<QuizAddOnId[]>([]);

  // Construction state
  const [cPhases, setCPhases] = useState<string[]>(['Final']);
  const [cProjectType, setCProjectType] = useState(wizardCopy.construction.projectTypes[0]);
  const [cSqftAddress, setCSqftAddress] = useState('');
  const [cTargetDate, setCTargetDate] = useState('');
  const [cFileName, setCFileName] = useState('');

  // Property management state
  const [pmBuildingType, setPmBuildingType] = useState(wizardCopy.pm.buildingTypes[0]);
  const [pmServices, setPmServices] = useState<string[]>(['Common areas']);
  const [pmScale, setPmScale] = useState('');
  const [pmTiming, setPmTiming] = useState(wizardCopy.pm.timings[0]);

  // Business state
  const [bSpaceType, setBSpaceType] = useState(wizardCopy.business.spaceTypes[0]);
  const [bSizeBand, setBSizeBand] = useState(wizardCopy.business.sizeBands[1]);
  const [bVisits, setBVisits] = useState(wizardCopy.business.visitsPerWeek[2]);
  const [bCity, setBCity] = useState('');

  // Shared contact state
  const [companyName, setCompanyName] = useState('');
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCity, setLeadCity] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [savedLeadId, setSavedLeadId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const stepsForPath = useMemo(() => {
    const prefix = initialPath ? [] : ['who'];
    if (!selectedPath) {
      return ['who', ...homeSteps(null)];
    }
    if (selectedPath === 'home') {
      return [...prefix, ...homeSteps(situation)];
    }
    if (selectedPath === 'construction') {
      return [...prefix, 'c_phases', 'c_details', 'c_contact', 'b2b_done'];
    }
    if (selectedPath === 'pm') {
      return [...prefix, 'pm_type', 'pm_scale', 'pm_contact', 'b2b_done'];
    }
    return [...prefix, 'b_space', 'b_schedule', 'b_contact', 'b2b_done'];
  }, [initialPath, selectedPath, situation]);

  const stepIdx = Math.max(0, stepsForPath.indexOf(stepKey));
  const totalSteps = stepsForPath.length - 1;
  const isTerminal = stepKey === 'result' || stepKey === 'b2b_done';
  const fillWidth = `${(Math.min(stepIdx, totalSteps) / Math.max(1, totalSteps)) * 100}%`;
  const stepLabel = isTerminal
    ? selectedPath === 'home'
      ? wizardCopy.quoteReadyLabel
      : wizardCopy.requestSentLabel
    : `Step ${stepIdx + 1} of ${totalSteps}`;

  /* ---------- Funnel logging (anonymous, never blocks the form) ---------- */
  const sessionRef = useRef('');
  const sid = () => (sessionRef.current ||= newQuoteSessionId());
  const track = (step: string, question: FunnelQuestion, answer: string) =>
    logAnswer(sid(), selectedPath, step as FunnelStep, question, answer);

  useEffect(() => {
    logStepView(sid(), selectedPath, stepKey as FunnelStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  /* ---------- Keyboard focus: move to the new step's heading ---------- */
  const cardRef = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  useEffect(() => {
    if (!interacted.current) return;
    const target = cardRef.current?.querySelector<HTMLElement>('.qstep h3, .qstep .rprice, .qstep .confirm');
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  }, [stepKey]);

  const choosePath = (p: QuotePath) => {
    setSelectedPath(p);
    onPathChange?.(p);
    setFormError(null);
    setStepKey(FIRST_STEP[p]);
  };

  /** Logs the choices made on steps that end with Continue. */
  const logContinue = (step: string) => {
    if (step === 'h_problems') track(step, 'problems', joinMulti('problems', problems));
    else if (step === 'h_place') {
      if (placeType) track(step, 'place_type', placeType);
      if (sizeId) track(step, 'size', sizeId);
      track(step, 'full_baths', String(fullBaths));
      track(step, 'half_baths', String(halfBaths));
    } else if (step === 'c_phases') track(step, 'c_phases', joinMulti('c_phases', cPhases));
    else if (step === 'c_details') track(step, 'c_project_type', cProjectType);
    else if (step === 'pm_type') {
      track(step, 'pm_building_type', pmBuildingType);
      track(step, 'pm_services', joinMulti('pm_services', pmServices));
    } else if (step === 'pm_scale') track(step, 'pm_timing', pmTiming);
    else if (step === 'b_space') {
      track(step, 'b_space_type', bSpaceType);
      track(step, 'b_size', bSizeBand);
    } else if (step === 'b_schedule') track(step, 'b_visits', bVisits);
  };

  const goNext = () => {
    setFormError(null);
    if (stepKey === 'h_place' && (!placeType || !sizeId)) {
      setFormError(home.place.missingError);
      return;
    }
    logContinue(stepKey);
    const next = stepsForPath[stepIdx + 1];
    if (next) setStepKey(next);
  };

  const goBack = () => {
    setFormError(null);
    const prev = stepsForPath[stepIdx - 1];
    if (prev) {
      if (prev === 'who') {
        setSelectedPath(null);
        onPathChange?.(null);
      }
      setStepKey(prev);
    }
  };

  const restart = () => {
    setFormError(null);
    setConfirmed(false);
    setSavedLeadId(null);
    setSituation(null);
    setEmpty(null);
    setLastCleaned(null);
    setProblems([]);
    setPlaceType(null);
    setSizeId(null);
    setFullBaths(1);
    setHalfBaths(0);
    setHowOften(null);
    setTiming(null);
    setAddOnIds([]);
    if (initialPath) {
      choosePath(initialPath);
    } else {
      setSelectedPath(null);
      onPathChange?.(null);
      setStepKey('who');
    }
  };

  /* ---------- Home quiz: answers, match and price ---------- */

  /** Answers with anything left over from a path they backed out of removed. */
  const answers = useMemo<QuizAnswers | null>(
    () =>
      situation
        ? {
            situation,
            problems,
            empty: situation === 'move' ? empty : null,
            lastCleaned: situation === 'move' ? null : lastCleaned,
            howOften: situation === 'upkeep' ? howOften : null,
          }
        : null,
    [situation, problems, empty, lastCleaned, howOften]
  );
  const match = useMemo(() => (answers ? matchPackage(answers) : null), [answers]);
  const size = placeType && sizeId ? findSize(placeType, sizeId) : null;
  const quote = useMemo(
    () =>
      answers && placeType && size
        ? quoteQuiz(answers, { propertyType: placeType, sqft: size.sqft, fullBaths, halfBaths }, addOnIds)
        : null,
    [answers, placeType, size, fullBaths, halfBaths, addOnIds]
  );
  const recurringPlan = answers ? isRecurring(answers) : false;
  const offeredAddOns = answers && match ? relevantAddOns(answers.problems, match) : [];

  /** First homeowner step still missing an answer, or null when all are answered. */
  const firstMissingStep = (): string | null => {
    if (!situation) return HOME_FIRST_STEP;
    if (situation === 'move' && empty === null) return 'h_empty';
    if (situation !== 'move' && !lastCleaned) return 'h_last';
    if (!placeType || !sizeId) return 'h_place';
    if (situation === 'upkeep' && !howOften) return 'h_freq';
    return null;
  };

  const buildSubmission = (stage: QuoteStage): HomeQuizSubmission | null => {
    if (!answers || !placeType || !sizeId || !timing) return null;
    return {
      answers,
      place: { type: placeType, sizeId, fullBaths, halfBaths },
      addOnIds: offeredAddOns.filter((id) => addOnIds.includes(id)),
      timing,
      stage,
    };
  };

  const chooseSituation = (s: Situation) => {
    setSituation(s);
    track('h_situation', 'situation', s);
    setStepKey(homeSteps(s)[1]);
  };

  const choosePlaceType = (t: PropertyType) => {
    if (t !== placeType) {
      setPlaceType(t);
      setSizeId(null);
    }
  };

  const chooseSize = (id: string) => {
    if (!placeType) return;
    const choice = findSize(placeType, id);
    if (!choice) return;
    setSizeId(id);
    setFullBaths(choice.fullBaths);
    setHalfBaths(choice.halfBaths);
  };

  const toggleProblem = (p: Problem) =>
    setProblems((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  const toggleAddOn = (id: QuizAddOnId) => {
    const on = !addOnIds.includes(id);
    setAddOnIds((list) => (on ? [...list, id] : list.filter((x) => x !== id)));
    track('result', 'add_on', `${id}:${on ? 'on' : 'off'}`);
  };

  const saveHomeLead = async (stage: QuoteStage) => {
    const homeQuiz = buildSubmission(stage);
    if (!homeQuiz) return;
    const res = await savePublicLead({
      path: 'home',
      leadId: savedLeadId,
      customerName: leadName,
      customerPhone: leadPhone,
      customerEmail: leadEmail,
      city: leadCity,
      homeQuiz,
      honeypot,
    });
    if (res.leadId) setSavedLeadId(res.leadId);
  };

  // Save the lead on contact completion, before revealing the price
  const handleHomeContactContinue = async () => {
    setFormError(null);
    const missing = firstMissingStep();
    if (missing) {
      setStepKey(missing);
      return;
    }
    if (!leadName.trim() || !leadPhone.trim()) {
      setFormError(wizardCopy.common.requiredContactError);
      return;
    }
    if (!timing) {
      setFormError(home.timingError);
      return;
    }
    track('h_contact', 'timing', timing);
    setSubmitting(true);
    try {
      await saveHomeLead('quote_viewed');
    } catch {
      // proceed to price reveal even if network fails
    } finally {
      setSubmitting(false);
    }
    trackLead('quote_wizard', 'residential');
    setStepKey('result');
  };

  const handleConfirmHomeBooking = async () => {
    setSubmitting(true);
    track('result', 'booking', 'confirmed');
    try {
      await saveHomeLead('booking_requested');
    } catch {
      // keep UX smooth
    } finally {
      setSubmitting(false);
      setConfirmed(true);
      trackEvent('booking_requested', { lead_path: 'residential' });
    }
  };

  const toggleMulti = (list: string[], val: string, setter: (next: string[]) => void) => {
    if (list.includes(val)) {
      if (list.length > 1) setter(list.filter((x) => x !== val));
    } else {
      setter([...list, val]);
    }
  };

  const handlePartialB2BBlur = async (path: 'construction' | 'pm' | 'business') => {
    if (!leadName.trim() || !leadPhone.trim() || !EMAIL_RE.test(leadEmail.trim())) return;
    if (savedLeadId) return;
    try {
      const res = await savePublicLead({
        path,
        companyName,
        customerName: leadName,
        customerPhone: leadPhone,
        customerEmail: leadEmail,
        city: path === 'business' ? bCity : leadCity,
        serviceType: path === 'construction' ? 'post_construction_clean' : 'commercial_cleaning',
        notes: `Stage: partial_contact`,
        honeypot,
      });
      if (res.leadId) setSavedLeadId(res.leadId);
    } catch {
      // ignore partial save error
    }
  };

  const handleSubmitB2B = async (path: 'construction' | 'pm' | 'business') => {
    setFormError(null);
    if (!companyName.trim() || !leadName.trim() || !leadPhone.trim()) {
      setFormError(wizardCopy.common.requiredCompanyError);
      return;
    }
    if (!EMAIL_RE.test(leadEmail.trim())) {
      setFormError(wizardCopy.common.requiredEmailError);
      return;
    }

    let notes = '';
    let cityVal = leadCity;
    let prefDate: string | null = null;
    if (path === 'construction') {
      notes = `Phases: ${cPhases.join(', ')} | Project type: ${cProjectType} | Sqft & site: ${cSqftAddress || 'N/A'} | Target date: ${cTargetDate || 'N/A'}${cFileName ? ` | File: ${cFileName}` : ''}`;
      cityVal = cSqftAddress;
      prefDate = cTargetDate || null;
    } else if (path === 'pm') {
      notes = `Building type: ${pmBuildingType} | Services: ${pmServices.join(', ')} | Portfolio: ${pmScale || 'N/A'} | Start timing: ${pmTiming}`;
    } else {
      notes = `Space type: ${bSpaceType} | Size: ${bSizeBand} | Visits: ${bVisits} | City: ${bCity || 'N/A'}`;
      cityVal = bCity;
    }

    setSubmitting(true);
    try {
      const res = await savePublicLead({
        path,
        leadId: savedLeadId,
        companyName,
        customerName: leadName,
        customerPhone: leadPhone,
        customerEmail: leadEmail,
        city: cityVal,
        preferredDate: prefDate,
        serviceType: path === 'construction' ? 'post_construction_clean' : 'commercial_cleaning',
        notes,
        honeypot,
      });
      if (!res.success && res.error) {
        setFormError(res.error);
        setSubmitting(false);
        return;
      }
      if (res.leadId) setSavedLeadId(res.leadId);
    } catch {
      // show confirmation anyway
    }
    trackLead('quote_wizard', path);
    setSubmitting(false);
    setStepKey('b2b_done');
  };


  /* ---------- Display helpers ---------- */
  const names = home.packageNames;
  const sizeText = (c: { type: PropertyType; sqftMin: number; sqftMax: number | null; custom: boolean }) =>
    c.custom
      ? home.place.customSizeText[c.type] ?? home.place.sizeText(c.sqftMin, null)
      : home.place.sizeText(c.sqftMin, c.sqftMax);
  const sizeHint = (c: { beds: number | null; bathsHint: number | null; custom: boolean }) =>
    c.custom ? home.place.customHint : home.place.hintText(c.beds, c.bathsHint);

  const priceBlock = (price: PriceResult, per: string, key: string) => {
    if (price.kind === 'fixed') {
      return (
        <div className="rprice" key={key}>
          <div className="rnum">${formatDollars(price.amount)}</div>
          <div className="rper">{per}</div>
        </div>
      );
    }
    if (price.kind === 'range') {
      return (
        <div className="rprice" key={key}>
          <div className="rnum" style={{ fontSize: 'clamp(28px, 7.4vw, 40px)' }}>
            ${formatDollars(price.low)} to ${formatDollars(price.high)}
          </div>
          <div className="rper">
            {per}
            <br />
            {home.rangeNote}
          </div>
        </div>
      );
    }
    return null;
  };

  const counter = (
    kind: 'full' | 'half',
    label: string,
    ariaWhat: string,
    value: number,
    set: (n: number) => void
  ) => {
    const id = `qw-${kind}-baths`;
    const atMin = value <= BATH_LIMITS[kind].min;
    const atMax = value >= BATH_LIMITS[kind].max;
    return (
      <>
        <div className="baths-lbl sub" id={id}>
          {label}
        </div>
        <div className="grid-opts" role="group" aria-labelledby={id} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button
            type="button"
            className="gopt"
            aria-label={home.place.fewer(ariaWhat)}
            disabled={atMin}
            style={{ opacity: atMin ? 0.4 : 1 }}
            onClick={() => set(clampBaths(kind, value - 1))}
          >
            &minus;
          </button>
          <output className="gopt" aria-live="polite" style={{ textAlign: 'center', cursor: 'default' }}>
            {value}
          </output>
          <button
            type="button"
            className="gopt"
            aria-label={home.place.more(ariaWhat)}
            disabled={atMax}
            style={{ opacity: atMax ? 0.4 : 1 }}
            onClick={() => set(clampBaths(kind, value + 1))}
          >
            +
          </button>
        </div>
      </>
    );
  };

  const matchName = match ? names[match.ongoing ?? match.firstVisit] : '';
  const firstKind = quote?.firstVisit.kind;
  const showAddOns = (firstKind === 'fixed' || firstKind === 'range') && offeredAddOns.length > 0;
  const coveragePkg = match ? match.ongoing ?? match.firstVisit : null;
  const freqTitle = home.freq.options.find((o) => o.id === howOften)?.title ?? '';

  return (
    <div
      className="qcard"
      ref={cardRef}
      onPointerDown={() => (interacted.current = true)}
      onKeyDown={() => (interacted.current = true)}
    >
      <div className="qbar">
        <i style={{ width: fillWidth }} />
      </div>
      <div className="qbody">
        <div className="qtop">
          <span className="lbl">{wizardCopy.cardLabel}</span>
          <span className="stepn">{stepLabel}</span>
        </div>

        {/* Honeypot */}
        <input
          type="text"
          name="website_url"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
        />

        {/* STEP 1: Who is this clean for? */}
        {stepKey === 'who' && (
          <div className="qstep" key="who">
            <h3>{wizardCopy.step1.heading}</h3>
            <p className="qhint">{wizardCopy.step1.hint}</p>
            <div className="opts">
              {pathTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  className={`opt${selectedPath === tile.id ? ' sel' : ''}`}
                  onClick={() => {
                    logAnswer(sid(), tile.id, 'who', 'who', tile.id);
                    choosePath(tile.id);
                  }}
                >
                  <span>
                    <span className="on-t">{tile.title}</span>
                    <br />
                    <span className="on-d">{tile.desc}</span>
                  </span>
                  <span className="arw">&rsaquo;</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* HOME: What's going on at home? */}
        {stepKey === 'h_situation' && (
          <div className="qstep" key="h_situation">
            <h3>{home.situation.heading}</h3>
            <p className="qhint">{home.situation.hint}</p>
            <div className="opts">
              {home.situation.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`opt${situation === o.id ? ' sel' : ''}`}
                  onClick={() => chooseSituation(o.id)}
                >
                  <span>
                    <span className="on-t">{o.title}</span>
                  </span>
                  <span className="arw">&rsaquo;</span>
                </button>
              ))}
            </div>
            {!initialPath && (
              <div className="qnav">
                <button type="button" className="btn back" onClick={goBack}>
                  {wizardCopy.common.back}
                </button>
              </div>
            )}
          </div>
        )}

        {/* HOME (move): Will the place be empty? */}
        {stepKey === 'h_empty' && (
          <div className="qstep" key="h_empty">
            <h3>{home.empty.heading}</h3>
            <p className="qhint">{home.empty.hint}</p>
            <div className="opts">
              {home.empty.options.map((o) => {
                const value = o.id === 'yes';
                return (
                  <button
                    key={o.id}
                    type="button"
                    className={`opt${empty === value ? ' sel' : ''}`}
                    onClick={() => {
                      setEmpty(value);
                      track('h_empty', 'empty', o.id);
                      goNext();
                    }}
                  >
                    <span>
                      <span className="on-t">{o.title}</span>
                    </span>
                    <span className="arw">&rsaquo;</span>
                  </button>
                );
              })}
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
            </div>
          </div>
        )}

        {/* HOME: When was it last cleaned top to bottom? */}
        {stepKey === 'h_last' && (
          <div className="qstep" key="h_last">
            <h3>{home.lastCleaned.heading}</h3>
            <p className="qhint">{home.lastCleaned.hint}</p>
            <div className="opts">
              {home.lastCleaned.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`opt${lastCleaned === o.id ? ' sel' : ''}`}
                  onClick={() => {
                    setLastCleaned(o.id);
                    track('h_last', 'last_cleaned', o.id);
                    goNext();
                  }}
                >
                  <span>
                    <span className="on-t">{o.title}</span>
                  </span>
                  <span className="arw">&rsaquo;</span>
                </button>
              ))}
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
            </div>
          </div>
        )}

        {/* HOME: What bothers you most? */}
        {stepKey === 'h_problems' && (
          <div className="qstep" key="h_problems">
            <h3>{home.problems.heading}</h3>
            <p className="qhint">{home.problems.hint}</p>
            <div className="opts">
              {home.problems.options.map((o) => {
                const on = problems.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    className={`opt${on ? ' sel' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleProblem(o.id)}
                  >
                    <span>
                      <span className="on-t">{o.title}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* HOME: Tell us about the place */}
        {stepKey === 'h_place' && (
          <div className="qstep" key="h_place">
            <h3>{home.place.heading}</h3>
            <p className="qhint">{home.place.hint}</p>
            <div className="baths-lbl" id="qw-place-type">
              {home.place.typeLabel}
            </div>
            <div className="grid-opts" role="group" aria-labelledby="qw-place-type">
              {PLACE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`gopt${placeType === t ? ' sel' : ''}`}
                  aria-pressed={placeType === t}
                  onClick={() => choosePlaceType(t)}
                >
                  {home.place.types[t]}
                </button>
              ))}
            </div>
            {placeType && (
              <>
                <div className="baths-lbl sub" id="qw-place-size">
                  {home.place.sizeLabel}
                </div>
                <div className="opts" role="group" aria-labelledby="qw-place-size">
                  {sizeChoices(placeType).map((c) => {
                    const hint = sizeHint(c);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`opt${sizeId === c.id ? ' sel' : ''}`}
                        aria-pressed={sizeId === c.id}
                        onClick={() => chooseSize(c.id)}
                      >
                        <span>
                          <span className="on-t">{sizeText(c)}</span>
                          {hint && (
                            <>
                              <br />
                              <span className="on-d">{hint}</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {counter('full', home.place.fullBathsLabel, 'Full baths', fullBaths, setFullBaths)}
                {counter('half', home.place.halfBathsLabel, 'Half baths', halfBaths, setHalfBaths)}
              </>
            )}
            {formError && <p className="rnote" style={{ color: '#9f1d1d', marginTop: 8 }}>{formError}</p>}
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* HOME (upkeep): How often? */}
        {stepKey === 'h_freq' && (
          <div className="qstep" key="h_freq">
            <h3>{home.freq.heading}</h3>
            <p className="qhint">{home.freq.hint}</p>
            <div className="opts">
              {home.freq.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`opt${howOften === o.id ? ' sel' : ''}`}
                  onClick={() => {
                    setHowOften(o.id);
                    track('h_freq', 'how_often', o.id);
                    goNext();
                  }}
                >
                  <span>
                    <span className="on-t">{o.title}</span>
                    <br />
                    <span className="on-d">{o.tag}</span>
                  </span>
                  <span className="arw">&rsaquo;</span>
                </button>
              ))}
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
            </div>
          </div>
        )}

        {/* HOME: Your match + contact (lead saved before the price shows) */}
        {stepKey === 'h_contact' && (
          <div className="qstep" key="h_contact">
            <h3>{home.matchHeading(matchName)}</h3>
            {match && answers && (
              <p className="qhint">
                {home.matchReason({
                  rule: match.rule,
                  firstVisit: match.firstVisit,
                  ongoing: match.ongoing,
                  lastCleaned: answers.lastCleaned,
                  howOften: answers.howOften,
                  event: answers.situation === 'event',
                })}
              </p>
            )}
            <div className="lead-form" style={{ marginTop: 0 }}>
              <p className="qhint" style={{ marginTop: 0 }}>
                {home.contactHint}
              </p>
              <div className="field">
                <label htmlFor="qw-name">Name *</label>
                <input
                  id="qw-name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                />
              </div>
              <div className="row2">
                <div className="field">
                  <label htmlFor="qw-phone">Phone *</label>
                  <input
                    id="qw-phone"
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="Mobile number"
                    autoComplete="tel"
                  />
                </div>
                <div className="field">
                  <label htmlFor="qw-city">City</label>
                  <input
                    id="qw-city"
                    value={leadCity}
                    onChange={(e) => setLeadCity(e.target.value)}
                    placeholder="e.g. Milton"
                    autoComplete="address-level2"
                  />
                </div>
              </div>
              <div className="field">
                <label id="qw-timing">{home.timingLabel}</label>
                <div
                  className="grid-opts"
                  role="group"
                  aria-labelledby="qw-timing"
                  style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}
                >
                  {home.timings.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`gopt${timing === t.id ? ' sel' : ''}`}
                      aria-pressed={timing === t.id}
                      onClick={() => setTiming(t.id)}
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {formError && <p className="rnote" style={{ color: '#9f1d1d', marginTop: 8 }}>{formError}</p>}
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button
                type="button"
                className="btn btn-navy cont"
                disabled={submitting}
                onClick={handleHomeContactContinue}
              >
                {home.contactSubmit}
              </button>
            </div>
          </div>
        )}

        {/* HOME: Result */}
        {stepKey === 'result' && match && quote && size && placeType && (
          <div className="qstep" key="result">
            {quote.firstVisit.kind === 'photos' ? (
              <div className="rprice">
                <div className="rnum" style={{ fontSize: 26, lineHeight: 1.15 }}>
                  {home.photosHeading}
                </div>
                <div className="rper">{names.full_reset}</div>
              </div>
            ) : quote.firstVisit.kind === 'custom' ? (
              <div className="rprice">
                <div className="rnum">{home.customLabel}</div>
                <div className="rper">{home.customPer[placeType]}</div>
              </div>
            ) : quote.ongoing && match.ongoing && howOften && howOften !== 'once' ? (
              <>
                {priceBlock(quote.firstVisit, home.firstVisitLabel(names[match.firstVisit]), 'first')}
                {priceBlock(
                  quote.ongoing,
                  home.ongoingLabel(names[match.ongoing], home.freq.phrases[howOften], discountPct(match.frequency)),
                  'ongoing'
                )}
              </>
            ) : (
              priceBlock(quote.firstVisit, names[match.firstVisit], 'only')
            )}

            <div className="rsummary">
              <b>{matchName}</b> · {home.place.types[placeType]} · {sizeText(size)} ·{' '}
              {home.summaryBaths(fullBaths, halfBaths)}
              {recurringPlan && ` · ${freqTitle}`}
            </div>

            {coveragePkg && problems.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div className="baths-lbl">
                  {recurringPlan ? home.coverageHeadingRecurring : home.coverageHeading}
                </div>
                {home.problems.options
                  .filter((o) => problems.includes(o.id))
                  .map((o) => {
                    const lines = coverageFor(o.id, coveragePkg);
                    const addable =
                      showAddOns &&
                      ((o.id === 'cupboards' && offeredAddOns.includes('inside_cabinets')) ||
                        (o.id === 'kitchen' && offeredAddOns.includes('inside_oven')));
                    return (
                      <div className="rsummary" key={o.id} style={{ marginBottom: 6 }}>
                        <b>{o.title}:</b>{' '}
                        {lines.length > 0
                          ? lines.join('; ')
                          : `${home.coverageMissing}${addable ? home.coverageAddBelow : ''}`}
                      </div>
                    );
                  })}
              </div>
            )}

            {showAddOns && (
              <div style={{ marginBottom: 16 }}>
                <div className="baths-lbl" id="qw-addons">
                  {home.addOnsHeading}
                </div>
                <div className="opts" role="group" aria-labelledby="qw-addons">
                  {offeredAddOns.map((id) => {
                    const on = addOnIds.includes(id);
                    const price = addOnPrice(id);
                    const inFirstVisit =
                      recurringPlan &&
                      match.firstVisit !== 'full_reset' &&
                      addOnIncludedIn(id, match.firstVisit as PackageType);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`opt${on ? ' sel' : ''}`}
                        aria-pressed={on}
                        disabled={confirmed}
                        onClick={() => toggleAddOn(id)}
                      >
                        <span>
                          <span className="on-t">{home.addOnLabels[id]}</span>
                          <br />
                          <span className="on-d">
                            {inFirstVisit ? home.addOnInFirstVisit(price) : home.addOnPrice(price, recurringPlan)}
                          </span>
                        </span>
                        <span className="arw">{on ? home.addOnAdded : home.addOnAdd}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rnote">
              {quote.firstVisit.kind === 'photos' ? (
                <>
                  {home.photosNoteBefore}
                  <a href={company.phoneSms} style={{ color: 'var(--navy)', textDecoration: 'underline', whiteSpace: 'nowrap' }}>
                    {company.phoneDisplay}
                  </a>
                  {home.photosNoteAfter}
                </>
              ) : quote.firstVisit.kind === 'custom' ? (
                home.customNote
              ) : (
                home.priceNote
              )}
            </div>

            {!confirmed ? (
              <button
                type="button"
                className="btn btn-navy w-full"
                disabled={submitting}
                onClick={handleConfirmHomeBooking}
              >
                {home.lockInButton}
              </button>
            ) : (
              <div className="confirm">
                <b>{home.confirmedTitle}</b> {home.confirmedBody}
              </div>
            )}

            <div className="qnav" style={{ marginTop: 16 }}>
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, color: 'var(--navy)', boxShadow: 'inset 0 0 0 1.5px var(--line)' }}
                onClick={restart}
              >
                {wizardCopy.common.startOver}
              </button>
            </div>
          </div>
        )}

        {/* CONSTRUCTION: Phases */}
        {stepKey === 'c_phases' && (
          <div className="qstep" key="c_phases">
            <h3>{wizardCopy.construction.phasesHeading}</h3>
            <p className="qhint">{wizardCopy.construction.phasesHint}</p>
            <div className="grid-opts">
              {wizardCopy.construction.phases.map((ph) => (
                <button
                  key={ph}
                  type="button"
                  className={`gopt${cPhases.includes(ph) ? ' sel' : ''}`}
                  onClick={() => toggleMulti(cPhases, ph, setCPhases)}
                >
                  {ph}
                </button>
              ))}
            </div>
            <div className="qnav">
              {!initialPath && (
                <button type="button" className="btn back" onClick={goBack}>
                  {wizardCopy.common.back}
                </button>
              )}
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* CONSTRUCTION: Project details */}
        {stepKey === 'c_details' && (
          <div className="qstep" key="c_details">
            <h3>{wizardCopy.construction.detailsHeading}</h3>
            <p className="qhint">{wizardCopy.construction.detailsHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="field">
                <label>Project type</label>
                <select value={cProjectType} onChange={(e) => setCProjectType(e.target.value)}>
                  {wizardCopy.construction.projectTypes.map((pt) => (
                    <option key={pt}>{pt}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Approx. square footage and site address</label>
                <input
                  value={cSqftAddress}
                  onChange={(e) => setCSqftAddress(e.target.value)}
                  placeholder="e.g. 4,500 sq ft, King St W, Toronto"
                />
              </div>
              <div className="field">
                <label>Target date</label>
                <input
                  type="date"
                  value={cTargetDate}
                  onChange={(e) => setCTargetDate(e.target.value)}
                />
              </div>
              {ENABLE_BID_UPLOAD ? (
                <div className="field">
                  <label>Drawings or ITB (optional)</label>
                  <input
                    type="file"
                    onChange={(e) => setCFileName(e.target.files?.[0]?.name || '')}
                  />
                </div>
              ) : (
                <p className="rnote" style={{ margin: '4px 0 0' }}>
                  {wizardCopy.construction.uploadNote}
                </p>
              )}
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* CONSTRUCTION: Contact */}
        {stepKey === 'c_contact' && (
          <div className="qstep" key="c_contact">
            <h3>{wizardCopy.construction.contactHeading}</h3>
            <p className="qhint">{wizardCopy.construction.contactHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="row2">
                <div className="field">
                  <label>Company *</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="GC or builder name"
                  />
                </div>
                <div className="field">
                  <label>Name *</label>
                  <input
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Email *</label>
                  <input
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('construction')}
                    placeholder="you@company.ca"
                  />
                </div>
                <div className="field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('construction')}
                    placeholder="Direct number"
                  />
                </div>
              </div>
            </div>
            {formError && <p className="rnote" style={{ color: '#9f1d1d', marginTop: 8 }}>{formError}</p>}
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button
                type="button"
                className="btn btn-navy cont"
                disabled={submitting}
                onClick={() => handleSubmitB2B('construction')}
              >
                {wizardCopy.construction.submit}
              </button>
            </div>
          </div>
        )}

        {/* PM: Building type & services */}
        {stepKey === 'pm_type' && (
          <div className="qstep" key="pm_type">
            <h3>{wizardCopy.pm.typeHeading}</h3>
            <p className="qhint">{wizardCopy.pm.typeHint}</p>
            <div className="baths-lbl">Building type</div>
            <div className="grid-opts">
              {wizardCopy.pm.buildingTypes.map((bt) => (
                <button
                  key={bt}
                  type="button"
                  className={`gopt${pmBuildingType === bt ? ' sel' : ''}`}
                  onClick={() => setPmBuildingType(bt)}
                >
                  {bt}
                </button>
              ))}
            </div>
            <div className="baths-lbl sub">Services needed</div>
            <div className="grid-opts">
              {wizardCopy.pm.services.map((sv) => (
                <button
                  key={sv}
                  type="button"
                  className={`gopt${pmServices.includes(sv) ? ' sel' : ''}`}
                  onClick={() => toggleMulti(pmServices, sv, setPmServices)}
                >
                  {sv}
                </button>
              ))}
            </div>
            <div className="qnav">
              {!initialPath && (
                <button type="button" className="btn back" onClick={goBack}>
                  {wizardCopy.common.back}
                </button>
              )}
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* PM: Scale & start timing */}
        {stepKey === 'pm_scale' && (
          <div className="qstep" key="pm_scale">
            <h3>{wizardCopy.pm.scaleHeading}</h3>
            <p className="qhint">{wizardCopy.pm.scaleHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="field">
                <label>Number of buildings or units</label>
                <input
                  value={pmScale}
                  onChange={(e) => setPmScale(e.target.value)}
                  placeholder="e.g. 2 buildings, 180 units"
                />
              </div>
              <div className="field">
                <label>Start timing</label>
                <select value={pmTiming} onChange={(e) => setPmTiming(e.target.value)}>
                  {wizardCopy.pm.timings.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* PM: Contact */}
        {stepKey === 'pm_contact' && (
          <div className="qstep" key="pm_contact">
            <h3>{wizardCopy.pm.contactHeading}</h3>
            <p className="qhint">{wizardCopy.pm.contactHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="row2">
                <div className="field">
                  <label>Company *</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Management company"
                  />
                </div>
                <div className="field">
                  <label>Name *</label>
                  <input
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Email *</label>
                  <input
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('pm')}
                    placeholder="you@company.ca"
                  />
                </div>
                <div className="field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('pm')}
                    placeholder="Direct number"
                  />
                </div>
              </div>
            </div>
            {formError && <p className="rnote" style={{ color: '#9f1d1d', marginTop: 8 }}>{formError}</p>}
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button
                type="button"
                className="btn btn-navy cont"
                disabled={submitting}
                onClick={() => handleSubmitB2B('pm')}
              >
                {wizardCopy.pm.submit}
              </button>
            </div>
          </div>
        )}

        {/* BUSINESS: Space & size */}
        {stepKey === 'b_space' && (
          <div className="qstep" key="b_space">
            <h3>{wizardCopy.business.spaceHeading}</h3>
            <p className="qhint">{wizardCopy.business.spaceHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="field">
                <label>Space type</label>
                <select value={bSpaceType} onChange={(e) => setBSpaceType(e.target.value)}>
                  {wizardCopy.business.spaceTypes.map((st) => (
                    <option key={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Size band</label>
                <select value={bSizeBand} onChange={(e) => setBSizeBand(e.target.value)}>
                  {wizardCopy.business.sizeBands.map((sb) => (
                    <option key={sb}>{sb}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="qnav">
              {!initialPath && (
                <button type="button" className="btn back" onClick={goBack}>
                  {wizardCopy.common.back}
                </button>
              )}
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* BUSINESS: Schedule & city */}
        {stepKey === 'b_schedule' && (
          <div className="qstep" key="b_schedule">
            <h3>{wizardCopy.business.scheduleHeading}</h3>
            <p className="qhint">{wizardCopy.business.scheduleHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="field">
                <label>Visits per week</label>
                <select value={bVisits} onChange={(e) => setBVisits(e.target.value)}>
                  {wizardCopy.business.visitsPerWeek.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>City</label>
                <input
                  value={bCity}
                  onChange={(e) => setBCity(e.target.value)}
                  placeholder="e.g. Mississauga"
                />
              </div>
            </div>
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button type="button" className="btn btn-navy cont" onClick={goNext}>
                {wizardCopy.common.continue}
              </button>
            </div>
          </div>
        )}

        {/* BUSINESS: Contact */}
        {stepKey === 'b_contact' && (
          <div className="qstep" key="b_contact">
            <h3>{wizardCopy.business.contactHeading}</h3>
            <p className="qhint">{wizardCopy.business.contactHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="row2">
                <div className="field">
                  <label>Company *</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Business name"
                  />
                </div>
                <div className="field">
                  <label>Name *</label>
                  <input
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Email *</label>
                  <input
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('business')}
                    placeholder="you@company.ca"
                  />
                </div>
                <div className="field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    onBlur={() => handlePartialB2BBlur('business')}
                    placeholder="Best number"
                  />
                </div>
              </div>
            </div>
            {formError && <p className="rnote" style={{ color: '#9f1d1d', marginTop: 8 }}>{formError}</p>}
            <div className="qnav">
              <button type="button" className="btn back" onClick={goBack}>
                {wizardCopy.common.back}
              </button>
              <button
                type="button"
                className="btn btn-navy cont"
                disabled={submitting}
                onClick={() => handleSubmitB2B('business')}
              >
                {wizardCopy.business.submit}
              </button>
            </div>
          </div>
        )}

        {/* B2B Confirmation */}
        {stepKey === 'b2b_done' && (
          <div className="qstep" key="b2b_done">
            <div className="confirm" style={{ marginTop: 4 }}>
              <b>
                {selectedPath === 'construction'
                  ? wizardCopy.construction.confirmedTitle
                  : selectedPath === 'pm'
                    ? wizardCopy.pm.confirmedTitle
                    : wizardCopy.business.confirmedTitle}
              </b>{' '}
              {selectedPath === 'construction'
                ? wizardCopy.construction.confirmedBody
                : selectedPath === 'pm'
                  ? wizardCopy.pm.confirmedBody
                  : wizardCopy.business.confirmedBody}
            </div>
            <div className="qnav" style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, color: 'var(--navy)', boxShadow: 'inset 0 0 0 1.5px var(--line)' }}
                onClick={restart}
              >
                {wizardCopy.common.startOver}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
