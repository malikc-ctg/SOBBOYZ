'use client';

import { useEffect, useMemo, useState } from 'react';
import { ENABLE_BID_UPLOAD } from '@/content/flags';
import { pathTiles, QuotePath, wizardCopy } from '@/content/quote-paths';
import { savePublicLead } from '@/app/customer-site/lead-actions';

/* ============ PRICING ENGINE (UNCHANGED) ============ */
const PKGS = [
  { name: 'Standard', mult: 1.0, recurring: true, desc: 'Maintenance clean' },
  { name: 'Standard Plus', mult: 1.2, recurring: true, desc: 'Enhanced maintenance' },
  { name: 'Deep Clean', mult: 1.55, recurring: false, desc: 'One-time detail reset' },
  { name: 'Full Reset', mult: 2.0, recurring: false, desc: 'Occupied full detail' },
  { name: 'Move-In / Move-Out', mult: 2.1, recurring: false, desc: 'Vacant unit turnover' },
];

const FREQS = [
  { name: 'One-time', disc: 0, tag: wizardCopy.home.frequencies[0].tag },
  { name: 'Monthly', disc: 0.05, tag: wizardCopy.home.frequencies[1].tag },
  { name: 'Bi-weekly', disc: 0.1, tag: wizardCopy.home.frequencies[2].tag },
  { name: 'Weekly', disc: 0.15, tag: wizardCopy.home.frequencies[3].tag },
];

const BREAKS: [number, number][] = [
  [500, 120],
  [700, 140],
  [900, 160],
  [1100, 180],
  [1400, 205],
  [1750, 280],
  [2250, 360],
  [2750, 440],
  [3000, 480],
];

function baseFromSqft(s: number): number | null {
  if (s >= 3000) return null;
  if (s <= BREAKS[0][0]) return BREAKS[0][1];
  for (let i = 0; i < BREAKS.length - 1; i++) {
    const [x0, y0] = BREAKS[i];
    const [x1, y1] = BREAKS[i + 1];
    if (s <= x1) return y0 + ((y1 - y0) * (s - x0)) / (x1 - x0);
  }
  return BREAKS[BREAKS.length - 1][1];
}

const round5 = (n: number) => Math.round(n / 5) * 5;
const BED_OPTIONS = ['Studio', '1', '2', '3', '4', '5+'];
const FULL_BATH_OPTIONS = ['0', '1', '2', '3', '4'];
const HALF_BATH_OPTIONS = ['0', '1', '2'];

function parseForParam(raw: string | null | undefined): QuotePath | null {
  if (raw === 'home' || raw === 'construction' || raw === 'pm' || raw === 'business') {
    return raw;
  }
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function QuoteWizard({
  initialPath,
  onPathChange,
}: {
  initialPath?: QuotePath | null;
  onPathChange?: (p: QuotePath | null) => void;
}) {
  const [selectedPath, setSelectedPath] = useState<QuotePath | null>(initialPath ?? null);
  const [stepKey, setStepKey] = useState<string>(() => {
    if (!initialPath) return 'who';
    if (initialPath === 'home') return 'pkg';
    if (initialPath === 'construction') return 'c_phases';
    if (initialPath === 'pm') return 'pm_type';
    return 'b_space';
  });

  // Sync URL ?for= on client mount
  useEffect(() => {
    if (initialPath) return;
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('for');
    const parsed = parseForParam(param);
    if (parsed) {
      setSelectedPath(parsed);
      onPathChange?.(parsed);
      if (parsed === 'home') setStepKey('pkg');
      else if (parsed === 'construction') setStepKey('c_phases');
      else if (parsed === 'pm') setStepKey('pm_type');
      else setStepKey('b_space');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Home state
  const [pkg, setPkg] = useState(0);
  const [sqft, setSqft] = useState(1000);
  const [beds, setBeds] = useState<string | null>(null);
  const [fullBaths, setFullBaths] = useState(1);
  const [halfBaths, setHalfBaths] = useState(0);
  const [freq, setFreq] = useState(2);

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
  const [leadDate, setLeadDate] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [savedLeadId, setSavedLeadId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const stepsForPath = useMemo(() => {
    const prefix = initialPath ? [] : ['who'];
    if (!selectedPath) {
      return ['who', 'pkg', 'sqft', 'beds', 'baths', 'freq', 'h_contact', 'result'];
    }
    if (selectedPath === 'home') {
      const mid = PKGS[pkg].recurring
        ? ['pkg', 'sqft', 'beds', 'baths', 'freq', 'h_contact', 'result']
        : ['pkg', 'sqft', 'beds', 'baths', 'h_contact', 'result'];
      return [...prefix, ...mid];
    }
    if (selectedPath === 'construction') {
      return [...prefix, 'c_phases', 'c_details', 'c_contact', 'b2b_done'];
    }
    if (selectedPath === 'pm') {
      return [...prefix, 'pm_type', 'pm_scale', 'pm_contact', 'b2b_done'];
    }
    return [...prefix, 'b_space', 'b_schedule', 'b_contact', 'b2b_done'];
  }, [initialPath, selectedPath, pkg]);

  const stepIdx = Math.max(0, stepsForPath.indexOf(stepKey));
  const totalSteps = stepsForPath.length - 1;
  const isTerminal = stepKey === 'result' || stepKey === 'b2b_done';
  const fillWidth = `${(Math.min(stepIdx, totalSteps) / Math.max(1, totalSteps)) * 100}%`;
  const stepLabel = isTerminal
    ? selectedPath === 'home'
      ? wizardCopy.quoteReadyLabel
      : wizardCopy.requestSentLabel
    : `Step ${stepIdx + 1} of ${totalSteps}`;

  const choosePath = (p: QuotePath) => {
    setSelectedPath(p);
    onPathChange?.(p);
    setFormError(null);
    if (p === 'home') setStepKey('pkg');
    else if (p === 'construction') setStepKey('c_phases');
    else if (p === 'pm') setStepKey('pm_type');
    else setStepKey('b_space');
  };

  const goNext = () => {
    setFormError(null);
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
    if (initialPath) {
      choosePath(initialPath);
    } else {
      setSelectedPath(null);
      onPathChange?.(null);
      setStepKey('who');
    }
  };

  // Residential pricing math (unchanged)
  const price = useMemo(() => {
    const base = baseFromSqft(sqft);
    if (!base) return null;
    const full = fullBaths;
    const half = halfBaths;
    const bathAdj = (full > 2 ? (full - 2) * 20 : 0) + half * 10;
    const raw = (base + bathAdj) * PKGS[pkg].mult;
    const effFreq = PKGS[pkg].recurring ? freq : 0;
    const discounted = raw * (1 - FREQS[effFreq].disc);
    return round5(discounted);
  }, [sqft, pkg, freq, fullBaths, halfBaths]);

  const toggleMulti = (list: string[], val: string, setter: (next: string[]) => void) => {
    if (list.includes(val)) {
      if (list.length > 1) setter(list.filter((x) => x !== val));
    } else {
      setter([...list, val]);
    }
  };

  // Save partial lead on home contact completion before revealing price
  const handleHomeContactContinue = async () => {
    setFormError(null);
    if (!leadName.trim() || !leadPhone.trim()) {
      setFormError(wizardCopy.common.requiredContactError);
      return;
    }
    setSubmitting(true);
    const effFreq = PKGS[pkg].recurring ? freq : 0;
    try {
      const res = await savePublicLead({
        path: 'home',
        leadId: savedLeadId,
        customerName: leadName,
        customerPhone: leadPhone,
        customerEmail: leadEmail,
        city: leadCity,
        serviceType: pkg <= 1 ? 'standard_clean' : pkg === 2 ? 'deep_clean' : 'move_out_clean',
        preferredDate: leadDate || null,
        homeSizeSqft: sqft,
        homeBedrooms: beds === 'Studio' ? 0 : parseInt(beds || '2', 10),
        homeBathrooms: fullBaths + halfBaths * 0.5,
        quotedPrice: price,
        notes: `Stage: quote_viewed | Package: ${PKGS[pkg].name} | Frequency: ${FREQS[effFreq].name} | Half baths: ${halfBaths}`,
        honeypot,
      });
      if (res.leadId) setSavedLeadId(res.leadId);
    } catch {
      // proceed to price reveal even if network fails
    } finally {
      setSubmitting(false);
    }
    setStepKey('result');
  };

  const handleConfirmHomeBooking = async () => {
    setSubmitting(true);
    const effFreq = PKGS[pkg].recurring ? freq : 0;
    try {
      const res = await savePublicLead({
        path: 'home',
        leadId: savedLeadId,
        customerName: leadName,
        customerPhone: leadPhone,
        customerEmail: leadEmail,
        city: leadCity,
        serviceType: pkg <= 1 ? 'standard_clean' : pkg === 2 ? 'deep_clean' : 'move_out_clean',
        preferredDate: leadDate || null,
        homeSizeSqft: sqft,
        homeBedrooms: beds === 'Studio' ? 0 : parseInt(beds || '2', 10),
        homeBathrooms: fullBaths + halfBaths * 0.5,
        quotedPrice: price,
        notes: `Stage: booking_requested | Package: ${PKGS[pkg].name} | Frequency: ${FREQS[effFreq].name} | Half baths: ${halfBaths}`,
        honeypot,
      });
      if (res.leadId) setSavedLeadId(res.leadId);
    } catch {
      // keep UX smooth
    } finally {
      setSubmitting(false);
      setConfirmed(true);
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
    setSubmitting(false);
    setStepKey('b2b_done');
  };

  const fmtSqft = (n: number) => (n >= 3000 ? '3,000+' : n.toLocaleString());
  const effFreq = PKGS[pkg].recurring ? freq : 0;

  return (
    <div className="qcard">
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
                  onClick={() => choosePath(tile.id)}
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

        {/* HOME: Package */}
        {stepKey === 'pkg' && (
          <div className="qstep" key="pkg">
            <h3>{wizardCopy.home.pkgHeading}</h3>
            <p className="qhint">{wizardCopy.home.pkgHint}</p>
            <div className="opts">
              {PKGS.map((p, i) => (
                <button
                  key={p.name}
                  type="button"
                  className={`opt${pkg === i ? ' sel' : ''}`}
                  onClick={() => {
                    setPkg(i);
                    const nextSteps = PKGS[i].recurring
                      ? ['pkg', 'sqft', 'beds', 'baths', 'freq', 'h_contact', 'result']
                      : ['pkg', 'sqft', 'beds', 'baths', 'h_contact', 'result'];
                    setStepKey(nextSteps[1]);
                  }}
                >
                  <span>
                    <span className="on-t">{p.name}</span>
                    <br />
                    <span className="on-d">{p.desc}</span>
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

        {/* HOME: Sqft */}
        {stepKey === 'sqft' && (
          <div className="qstep" key="sqft">
            <h3>{wizardCopy.home.sqftHeading}</h3>
            <p className="qhint">{wizardCopy.home.sqftHint}</p>
            <div className="slwrap">
              <div className="slnum">
                {fmtSqft(sqft)} <span>sqft</span>
              </div>
              <input
                type="range"
                min={300}
                max={3000}
                step={50}
                value={sqft}
                aria-label="Approximate square footage"
                onChange={(e) => setSqft(+e.target.value)}
              />
              <div className="slrange">
                <span>300</span>
                <span>3,000+</span>
              </div>
              <div className="slman">
                {wizardCopy.home.sqftExact}
                <input
                  type="number"
                  min={100}
                  max={3000}
                  placeholder="sqft"
                  aria-label="Exact square footage"
                  onChange={(e) => {
                    const v = parseInt(e.target.value || '0', 10);
                    if (!isNaN(v) && v >= 100 && v <= 3000) setSqft(v);
                  }}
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

        {/* HOME: Beds */}
        {stepKey === 'beds' && (
          <div className="qstep" key="beds">
            <h3>{wizardCopy.home.bedsHeading}</h3>
            <p className="qhint">{wizardCopy.home.bedsHint}</p>
            <div className="grid-opts">
              {BED_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`gopt${beds === b ? ' sel' : ''}`}
                  onClick={() => {
                    setBeds(b);
                    goNext();
                  }}
                >
                  {b}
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

        {/* HOME: Baths */}
        {stepKey === 'baths' && (
          <div className="qstep" key="baths">
            <h3>{wizardCopy.home.bathsHeading}</h3>
            <p className="qhint">{wizardCopy.home.bathsHint}</p>
            <div className="baths-lbl">{wizardCopy.home.fullBathsLabel}</div>
            <div className="grid-opts">
              {FULL_BATH_OPTIONS.map((b) => {
                const count = parseInt(b, 10);
                return (
                  <button
                    key={b}
                    type="button"
                    className={`gopt${fullBaths === count ? ' sel' : ''}`}
                    onClick={() => setFullBaths(count)}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
            <div className="baths-lbl sub">{wizardCopy.home.halfBathsLabel}</div>
            <div className="grid-opts">
              {HALF_BATH_OPTIONS.map((b, i) => (
                <button
                  key={b}
                  type="button"
                  className={`gopt${halfBaths === i ? ' sel' : ''}`}
                  onClick={() => setHalfBaths(i)}
                >
                  {b}
                </button>
              ))}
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

        {/* HOME: Frequency */}
        {stepKey === 'freq' && (
          <div className="qstep" key="freq">
            <h3>{wizardCopy.home.freqHeading}</h3>
            <p className="qhint">{wizardCopy.home.freqHint}</p>
            <div className="opts">
              {FREQS.map((f, i) => (
                <button
                  key={f.name}
                  type="button"
                  className={`opt${freq === i ? ' sel' : ''}`}
                  onClick={() => {
                    setFreq(i);
                    goNext();
                  }}
                >
                  <span>
                    <span className="on-t">{f.name}</span>
                    <br />
                    <span className="on-d">{f.tag}</span>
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

        {/* HOME: Contact (partial lead saved before price reveal) */}
        {stepKey === 'h_contact' && (
          <div className="qstep" key="h_contact">
            <h3>{wizardCopy.home.contactHeading}</h3>
            <p className="qhint">{wizardCopy.home.contactHint}</p>
            <div className="lead-form" style={{ marginTop: 0 }}>
              <div className="field">
                <label>Name *</label>
                <input
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="row2">
                <div className="field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="Mobile number"
                  />
                </div>
                <div className="field">
                  <label>City</label>
                  <input
                    value={leadCity}
                    onChange={(e) => setLeadCity(e.target.value)}
                    placeholder="e.g. Milton"
                  />
                </div>
              </div>
              <div className="field">
                <label>Preferred date (optional)</label>
                <input
                  type="date"
                  value={leadDate}
                  onChange={(e) => setLeadDate(e.target.value)}
                />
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
                {wizardCopy.home.contactSubmit}
              </button>
            </div>
          </div>
        )}

        {/* HOME: Result (instant price) */}
        {stepKey === 'result' && (
          <div className="qstep" key="result">
            <div className="rprice">
              <div className="rnum">{price ? `$${price}` : wizardCopy.home.customLabel}</div>
              <div className="rper">
                {price
                  ? effFreq > 0
                    ? wizardCopy.home.perVisit
                    : PKGS[pkg].name
                  : wizardCopy.home.customPer}
              </div>
            </div>
            <div className="rsummary">
              <b>{PKGS[pkg].name}</b> · {fmtSqft(sqft)} sqft · {beds || '2'} bed · {fullBaths} bath
              {halfBaths > 0 && ` + ${halfBaths} half`}
              {effFreq > 0 && ` · ${FREQS[effFreq].name}`}
              {FREQS[effFreq].disc > 0 && ` (${Math.round(FREQS[effFreq].disc * 100)}% off)`}
            </div>
            <div className="rnote">
              {price ? wizardCopy.home.priceNote : wizardCopy.home.customNote}
            </div>

            {!confirmed ? (
              <button
                type="button"
                className="btn btn-navy w-full"
                disabled={submitting}
                onClick={handleConfirmHomeBooking}
              >
                {wizardCopy.home.lockInButton}
              </button>
            ) : (
              <div className="confirm">
                <b>{wizardCopy.home.confirmedTitle}</b> {wizardCopy.home.confirmedBody}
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
