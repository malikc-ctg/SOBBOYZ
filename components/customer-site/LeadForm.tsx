'use client';

import { useState } from 'react';
import { ENABLE_BID_UPLOAD } from '@/content/flags';
import { wizardCopy } from '@/content/quote-paths';
import { vendorInfo } from '@/content/site';
import { savePublicLead } from '@/app/customer-site/lead-actions';
import { trackLead } from '@/lib/analytics/gtag';

type FormMode = 'construction' | 'pm' | 'business' | 'vendor_docs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LeadForm({
  mode,
  id = 'cform',
}: {
  mode: FormMode;
  id?: string;
}) {
  // Shared contact
  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [savedLeadId, setSavedLeadId] = useState<string | null>(null);

  // Construction
  const [phases, setPhases] = useState<string[]>(['Final']);
  const [projectType, setProjectType] = useState(wizardCopy.construction.projectTypes[0]);
  const [sqftAddress, setSqftAddress] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [fileName, setFileName] = useState('');

  // PM
  const [buildingType, setBuildingType] = useState(wizardCopy.pm.buildingTypes[0]);
  const [services, setServices] = useState<string[]>(['Common areas']);
  const [scale, setScale] = useState('');
  const [timing, setTiming] = useState(wizardCopy.pm.timings[0]);

  // Business
  const [spaceType, setSpaceType] = useState(wizardCopy.business.spaceTypes[0]);
  const [sizeBand, setSizeBand] = useState(wizardCopy.business.sizeBands[1]);
  const [visits, setVisits] = useState(wizardCopy.business.visitsPerWeek[2]);
  const [city, setCity] = useState('');

  // Vendor docs
  const [docNeeds, setDocNeeds] = useState<string[]>(['COI', 'WSIB clearance']);
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toggleItem = (list: string[], val: string, setter: (n: string[]) => void) => {
    if (list.includes(val)) {
      if (list.length > 1) setter(list.filter((x) => x !== val));
    } else {
      setter([...list, val]);
    }
  };

  const handlePartialBlur = async () => {
    if (savedLeadId) return;
    if (!name.trim() || !phone.trim() || !EMAIL_RE.test(email.trim())) return;
    try {
      const res = await savePublicLead({
        path: mode,
        companyName,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        city: mode === 'business' ? city : mode === 'construction' ? sqftAddress : undefined,
        serviceType: mode === 'construction' ? 'post_construction_clean' : 'commercial_cleaning',
        notes: 'Stage: partial_contact',
        honeypot,
      });
      if (res.leadId) setSavedLeadId(res.leadId);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (!companyName.trim() || !name.trim() || !phone.trim()) {
      setError(wizardCopy.common.requiredCompanyError);
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError(wizardCopy.common.requiredEmailError);
      return;
    }

    let detailNotes = '';
    let cityVal = '';
    let prefDate: string | null = null;
    if (mode === 'construction') {
      detailNotes = `Phases: ${phases.join(', ')} | Project type: ${projectType} | Sqft & site: ${sqftAddress || 'N/A'} | Target date: ${targetDate || 'N/A'}${fileName ? ` | File: ${fileName}` : ''}`;
      cityVal = sqftAddress;
      prefDate = targetDate || null;
    } else if (mode === 'pm') {
      detailNotes = `Building type: ${buildingType} | Services: ${services.join(', ')} | Portfolio: ${scale || 'N/A'} | Start timing: ${timing}`;
    } else if (mode === 'business') {
      detailNotes = `Space type: ${spaceType} | Size: ${sizeBand} | Visits: ${visits} | City: ${city || 'N/A'}`;
      cityVal = city;
    } else {
      detailNotes = `Documents requested: ${docNeeds.join(', ')}${notes ? ` | Notes: ${notes}` : ''}`;
    }

    setSubmitting(true);
    try {
      const res = await savePublicLead({
        path: mode,
        leadId: savedLeadId,
        companyName,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        city: cityVal,
        preferredDate: prefDate,
        serviceType: mode === 'construction' ? 'post_construction_clean' : 'commercial_cleaning',
        notes: detailNotes,
        honeypot,
      });
      if (!res.success && res.error) {
        setError(res.error);
        setSubmitting(false);
        return;
      }
    } catch {
      // proceed to confirmation
    }
    trackLead('lead_form', mode);
    setSubmitting(false);
    setConfirmed(true);
  };

  const submitLabel =
    mode === 'construction'
      ? wizardCopy.construction.submit
      : mode === 'pm'
        ? wizardCopy.pm.submit
        : mode === 'business'
          ? wizardCopy.business.submit
          : vendorInfo.form.submit;

  return (
    <div className="cform" id={id}>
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

      {mode === 'construction' && (
        <>
          <div className="field">
            <label>Phases needed</label>
            <div className="grid-opts" style={{ marginBottom: 4 }}>
              {wizardCopy.construction.phases.map((ph) => (
                <button
                  key={ph}
                  type="button"
                  className={`gopt${phases.includes(ph) ? ' sel' : ''}`}
                  onClick={() => toggleItem(phases, ph, setPhases)}
                >
                  {ph}
                </button>
              ))}
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor={`${id}-project-type`}>Project type</label>
              <select id={`${id}-project-type`} value={projectType} onChange={(e) => setProjectType(e.target.value)}>
                {wizardCopy.construction.projectTypes.map((pt) => (
                  <option key={pt}>{pt}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${id}-target-date`}>Target date</label>
              <input
                id={`${id}-target-date`}
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>Approx. square footage and site address</label>
            <input
              value={sqftAddress}
              onChange={(e) => setSqftAddress(e.target.value)}
              placeholder="e.g. 4,500 sq ft, King St W, Toronto"
            />
          </div>
          {ENABLE_BID_UPLOAD ? (
            <div className="field">
              <label>Drawings or ITB (optional)</label>
              <input
                type="file"
                onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
              />
            </div>
          ) : (
            <p className="rnote" style={{ marginTop: 0 }}>
              {wizardCopy.construction.uploadNote}
            </p>
          )}
        </>
      )}

      {mode === 'pm' && (
        <>
          <div className="field">
            <label>Building type</label>
            <div className="grid-opts" style={{ marginBottom: 4 }}>
              {wizardCopy.pm.buildingTypes.map((bt) => (
                <button
                  key={bt}
                  type="button"
                  className={`gopt${buildingType === bt ? ' sel' : ''}`}
                  onClick={() => setBuildingType(bt)}
                >
                  {bt}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Services needed</label>
            <div className="grid-opts" style={{ marginBottom: 4 }}>
              {wizardCopy.pm.services.map((sv) => (
                <button
                  key={sv}
                  type="button"
                  className={`gopt${services.includes(sv) ? ' sel' : ''}`}
                  onClick={() => toggleItem(services, sv, setServices)}
                >
                  {sv}
                </button>
              ))}
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label>Number of buildings or units</label>
              <input
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                placeholder="e.g. 2 buildings, 180 units"
              />
            </div>
            <div className="field">
              <label htmlFor={`${id}-start-timing`}>Start timing</label>
              <select id={`${id}-start-timing`} value={timing} onChange={(e) => setTiming(e.target.value)}>
                {wizardCopy.pm.timings.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}

      {mode === 'business' && (
        <>
          <div className="row2">
            <div className="field">
              <label htmlFor={`${id}-space-type`}>Space type</label>
              <select id={`${id}-space-type`} value={spaceType} onChange={(e) => setSpaceType(e.target.value)}>
                {wizardCopy.business.spaceTypes.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${id}-size-band`}>Size band</label>
              <select id={`${id}-size-band`} value={sizeBand} onChange={(e) => setSizeBand(e.target.value)}>
                {wizardCopy.business.sizeBands.map((sb) => (
                  <option key={sb}>{sb}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor={`${id}-visits`}>Visits per week</label>
              <select id={`${id}-visits`} value={visits} onChange={(e) => setVisits(e.target.value)}>
                {wizardCopy.business.visitsPerWeek.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Brampton"
              />
            </div>
          </div>
        </>
      )}

      {/* Contact fields (email required on every B2B path) */}
      <div className="row2">
        <div className="field">
          <label>Company *</label>
          <input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company name"
          />
        </div>
        <div className="field">
          <label>Name *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={handlePartialBlur}
            placeholder="you@company.ca"
          />
        </div>
        <div className="field">
          <label>Phone *</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={handlePartialBlur}
            placeholder="Best number"
          />
        </div>
      </div>

      {mode === 'vendor_docs' && (
        <>
          <div className="field">
            <label>What you need</label>
            <div className="grid-opts" style={{ marginBottom: 4 }}>
              {wizardCopy.vendor.items.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`gopt${docNeeds.includes(item) ? ' sel' : ''}`}
                  onClick={() => toggleItem(docNeeds, item, setDocNeeds)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Notes (optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Project name, additional insured wording, or portal link"
            />
          </div>
        </>
      )}

      {error && (
        <p className="rnote" style={{ color: '#9f1d1d', marginTop: 4, marginBottom: 12 }}>
          {error}
        </p>
      )}

      {!confirmed ? (
        <button
          type="button"
          className="btn btn-navy w-full"
          disabled={submitting}
          onClick={handleSubmit}
        >
          {submitLabel}
        </button>
      ) : (
        <div className="confirm" style={{ display: 'block' }}>
          {mode === 'construction' && (
            <>
              <b>{wizardCopy.construction.confirmedTitle}</b> {wizardCopy.construction.confirmedBody}
            </>
          )}
          {mode === 'pm' && (
            <>
              <b>{wizardCopy.pm.confirmedTitle}</b> {wizardCopy.pm.confirmedBody}
            </>
          )}
          {mode === 'business' && (
            <>
              <b>{wizardCopy.business.confirmedTitle}</b> {wizardCopy.business.confirmedBody}
            </>
          )}
          {mode === 'vendor_docs' && <b>{vendorInfo.form.confirm}</b>}
        </div>
      )}
    </div>
  );
}
