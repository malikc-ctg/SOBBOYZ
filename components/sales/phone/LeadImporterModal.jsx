import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  X,
  Building2,
  User,
  Phone,
  Mail,
  Layers,
  Store,
  UtensilsCrossed,
  ArrowUpCircle,
  Sparkles,
  Home,
  GitMerge,
  ShieldCheck
} from 'lucide-react';
import { batchImportApolloLeads, parsePhoneAndExt } from '@/lib/sales/phoneService';
import { classifyLeadSector, resolveCanonicalSector } from '@/lib/sales/sectorUtils';
import { compareLeadsForDuplicate } from '@/lib/sales/leadDeduplication';
import { toast } from 'sonner';

/**
 * Normalizes keys to lowercase alphanumeric
 */
function cleanKey(k) {
  return String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Formats byte size into human readable string
 */
function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Extracts field value using multiple candidate substrings with exact match priority
 */
function extractField(row, candidates, options = {}) {
  const keys = Object.keys(row);
  const excludeList = (options.exclude || []).map(cleanKey);

  // Pass 1: exact match
  for (const cand of candidates) {
    const target = cleanKey(cand);
    const matched = keys.find(k => {
      const ck = cleanKey(k);
      if (excludeList.some(ex => ck.includes(ex))) return false;
      return ck === target;
    });
    if (matched && row[matched] !== undefined && row[matched] !== null && String(row[matched]).trim() !== '') {
      return String(row[matched]).trim().replace(/^['"]|['"]$/g, '');
    }
  }

  // Pass 2: substring includes match
  for (const cand of candidates) {
    const target = cleanKey(cand);
    const matched = keys.find(k => {
      const ck = cleanKey(k);
      if (excludeList.some(ex => ck.includes(ex))) return false;
      return ck.includes(target);
    });
    if (matched && row[matched] !== undefined && row[matched] !== null && String(row[matched]).trim() !== '') {
      return String(row[matched]).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return '';
}

/**
 * Maps any spreadsheet or CSV row into our structured B2B lead object
 */
function mapRowToLead(row, defaultVertical = 'post_construction') {
  const firstName = extractField(row, ['firstname', 'first']) || '';
  const lastName = extractField(row, ['lastname', 'last']) || '';
  const combinedName = (firstName && lastName) ? `${firstName} ${lastName}`.trim() : '';
  const explicitFullName = extractField(row, ['fullname', 'contactname']) || '';
  const fullName = combinedName || explicitFullName || (firstName || lastName) || extractField(row, ['name']) || 'Decision Maker';

  const title = extractField(row, ['title', 'position', 'jobtitle', 'role', 'occupation']) || '';
  const company = extractField(row, ['companyname', 'company', 'organization', 'accountname', 'account', 'business'], { exclude: ['email'] }) || 'Commercial Prospect';
  
  // Extension & Phone fields (Apollo's "Other Phone" is always treated as Mobile Phone)
  const explicitExt = extractField(row, ['extension', 'ext', 'phoneextension', 'workextension', 'directextension']) || '';
  const workDirectPhone = extractField(row, ['workdirectphone', 'directphone', 'directline', 'workphone'], { exclude: ['extension', 'ext'] }) || '';
  const rawMobilePhone = extractField(row, ['mobilephone', 'cellphone', 'mobile', 'cell']) || '';
  const otherPhone = extractField(row, ['otherphone', 'otherphonenumber', 'otherline', 'other']) || '';
  const mobilePhone = rawMobilePhone || otherPhone;
  const corporatePhone = extractField(row, ['corporatephone', 'companyphone', 'mainphone', 'hqphone', 'switchboard']) || '';
  const genericPhone = extractField(row, ['phone', 'phonenumber', 'telephone', 'tel'], {
    exclude: ['extension', 'ext', 'other', 'mobile', 'cell', 'work', 'direct', 'corporate', 'company', 'main', 'hq', 'home']
  }) || '';
  let primaryPhone = workDirectPhone || mobilePhone || genericPhone || corporatePhone || '';

  // Parse and separate extension if present in string or explicit column
  const parsedPhoneInfo = parsePhoneAndExt(primaryPhone, explicitExt);
  const finalExt = parsedPhoneInfo.ext || explicitExt || '';
  if (finalExt && !primaryPhone.toLowerCase().includes('ext')) {
    primaryPhone = primaryPhone ? `${primaryPhone} ext ${finalExt}` : `ext ${finalExt}`;
  }

  const email = extractField(row, ['email', 'workemail', 'contactemail', 'corporateemail', 'emailaddress'], { exclude: ['company', 'account'] }) || '';
  const city = extractField(row, ['city', 'companycity', 'location', 'locality', 'metro']) || 'GTA';
  const address = extractField(row, ['companyaddress', 'address', 'streetaddress', 'fulladdress']) || '';
  const seniority = extractField(row, ['seniority', 'level', 'senioritylevel']) || 'Manager';
  const departments = extractField(row, ['departments', 'department', 'dept']) || '';
  const subDepartments = extractField(row, ['subdepartments', 'subdepartment']) || '';
  const employees = extractField(row, ['employees', 'numemployees', 'numberofemployees', 'companysize']) || '';
  const revenue = extractField(row, ['annualrevenue', 'revenue', 'estrevenue']) || '';
  const rawIndustry = extractField(row, ['industry', 'sector']) || '';
  const linkedin = extractField(row, ['personlinkedinurl', 'linkedinurl', 'linkedin']) || '';
  const website = extractField(row, ['website', 'companywebsite', 'domain', 'url']) || '';
  const technologies = extractField(row, ['technologies', 'tech']) || '';

  // Auto-detect sector if set to auto_detect
  let effectiveSector = defaultVertical;
  if (!defaultVertical || defaultVertical === 'auto_detect') {
    effectiveSector = classifyLeadSector({
      contact_title: title,
      company_name: company,
      industry: rawIndustry,
      departments,
      sub_departments: subDepartments
    });
  } else {
    effectiveSector = resolveCanonicalSector(defaultVertical);
  }

  // Rich metadata package
  const intel = {
    extension: finalExt,
    seniority: seniority || 'Manager',
    departments,
    sub_departments: subDepartments,
    work_direct_phone: workDirectPhone,
    mobile_phone: mobilePhone,
    other_phone: otherPhone || mobilePhone,
    corporate_phone: corporatePhone,
    employees,
    annual_revenue: revenue,
    address,
    linkedin,
    website,
    technologies: technologies.substring(0, 300),
    sector: effectiveSector,
    industry: rawIndustry || effectiveSector
  };

  const defaultPrice =
    effectiveSector === 'post_construction'
      ? 2500
      : effectiveSector === 'restaurants'
      ? 1200
      : effectiveSector === 'franchise_owners'
      ? 950
      : 650;
  const defaultService = effectiveSector === 'post_construction'
    ? 'post_construction_clean'
    : 'commercial_cleaning';

  return {
    customer_name: fullName || 'Decision Maker',
    contact_title: title || '',
    company_name: company,
    customer_phone: primaryPhone,
    customer_email: email,
    city: city,
    service_type: defaultService,
    sector: effectiveSector,
    quoted_price: defaultPrice,
    notes: JSON.stringify(intel),
    source: 'contact_import',
    status: 'new'
  };
}

export default function LeadImporterModal({ isOpen, onClose, onImportSuccess, existingContacts = [] }) {
  const [inputMode, setInputMode] = useState('file'); // 'file' | 'paste'
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(null);
  const [rawRows, setRawRows] = useState([]);
  const [vertical, setVertical] = useState('auto_detect');
  const [parsedLeads, setParsedLeads] = useState([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState('merge'); // 'merge' | 'skip' | 'create'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Drag and drop states
  const [isDragging, setIsDragging] = useState(false);
  const [isModalDragging, setIsModalDragging] = useState(false);
  const dragCounter = useRef(0);
  const modalDragCounter = useRef(0);
  const fileInputRef = useRef(null);

  // Compute duplicate stats across existing contacts and within the uploaded file itself
  const duplicateAnalysis = useMemo(() => {
    if (!parsedLeads || parsedLeads.length === 0) {
      return { newCount: 0, existingDupCount: 0, inFileDupCount: 0, rowStatuses: [] };
    }

    const rowStatuses = [];
    const seenInFile = [];
    let newCount = 0;
    let existingDupCount = 0;
    let inFileDupCount = 0;

    for (let i = 0; i < parsedLeads.length; i++) {
      const candidate = parsedLeads[i];
      // Check against existing contacts in pipeline
      const matchedExisting = (existingContacts || []).find((ex) =>
        compareLeadsForDuplicate(ex, candidate).isDuplicate
      );

      if (matchedExisting) {
        existingDupCount++;
        rowStatuses.push({ isDup: true, type: 'existing', match: matchedExisting });
        continue;
      }

      // Check against earlier rows in this same file
      const matchedInFile = seenInFile.find((prev) =>
        compareLeadsForDuplicate(prev, candidate).isDuplicate
      );

      if (matchedInFile) {
        inFileDupCount++;
        rowStatuses.push({ isDup: true, type: 'in_file', match: matchedInFile });
        continue;
      }

      newCount++;
      seenInFile.push(candidate);
      rowStatuses.push({ isDup: false, type: 'new', match: null });
    }

    return {
      newCount,
      existingDupCount,
      inFileDupCount,
      totalDuplicates: existingDupCount + inFileDupCount,
      rowStatuses,
    };
  }, [parsedLeads, existingContacts]);

  if (!isOpen) return null;

  // Process a File object (from input change or drag-and-drop)
  const processFile = async (file) => {
    if (!file) return;

    const validExtensions = ['.csv', '.xlsx', '.xls', '.tsv', '.txt'];
    const nameLower = file.name.toLowerCase();
    const hasValidExt = validExtensions.some(ext => nameLower.endsWith(ext));

    if (!hasValidExt) {
      setErrorMsg('Unsupported file format. Please upload or drop a .csv, .xlsx, .xls, or .tsv file.');
      return;
    }

    setErrorMsg('');
    setFileName(file.name);
    setFileSize(file.size);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setErrorMsg('The selected spreadsheet does not contain any sheets.');
        setParsedLeads([]);
        setRawRows([]);
        return;
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!jsonRows || jsonRows.length === 0) {
        setErrorMsg('The selected spreadsheet does not contain any data rows.');
        setParsedLeads([]);
        setRawRows([]);
        return;
      }

      setRawRows(jsonRows);
      const mapped = jsonRows.map(row => mapRowToLead(row, vertical));
      setParsedLeads(mapped);
    } catch (err) {
      console.error('[LeadImporter] File read error:', err);
      setErrorMsg('Failed to read file. Please ensure it is a valid .csv, .xlsx, or .xls file.');
    }
  };

  // Process file upload from file picker dialog
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  // Clear loaded file and parsed results
  const handleClearFile = (e) => {
    if (e) e.stopPropagation();
    setFileName('');
    setFileSize(null);
    setRawRows([]);
    setParsedLeads([]);
    setErrorMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Drag-and-drop event handlers for the drop zone
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragging(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    setIsModalDragging(false);
    modalDragCounter.current = 0;

    if (inputMode !== 'file') {
      setInputMode('file');
    }

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      await processFile(files[0]);
    }
  };

  // Modal-wide drag handlers so dropping anywhere on the modal works cleanly
  const handleModalDragEnter = (e) => {
    e.preventDefault();
    modalDragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsModalDragging(true);
    }
  };

  const handleModalDragLeave = (e) => {
    e.preventDefault();
    modalDragCounter.current -= 1;
    if (modalDragCounter.current <= 0) {
      modalDragCounter.current = 0;
      setIsModalDragging(false);
    }
  };

  const handleModalDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Re-map when vertical selection changes
  const handleVerticalChange = (newVertical) => {
    setVertical(newVertical);
    if (rawRows && rawRows.length > 0) {
      setParsedLeads(rawRows.map(row => mapRowToLead(row, newVertical)));
    } else if (rawText && rawText.trim()) {
      try {
        const workbook = XLSX.read(rawText, { type: 'string' });
        const firstSheetName = workbook.SheetNames[0];
        if (firstSheetName) {
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
          if (jsonRows && jsonRows.length > 0) {
            setParsedLeads(jsonRows.map(row => mapRowToLead(row, newVertical)));
          }
        }
      } catch {
        // ignore
      }
    }
  };

  // Process text or pasted tabular data
  const handleTextChange = (e) => {
    const text = e.target.value;
    setRawText(text);
    setErrorMsg('');

    if (!text.trim()) {
      setParsedLeads([]);
      return;
    }

    try {
      const workbook = XLSX.read(text, { type: 'string' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (jsonRows && jsonRows.length > 0) {
        const mapped = jsonRows.map(row => mapRowToLead(row, vertical));
        setParsedLeads(mapped);
      } else {
        setParsedLeads([]);
      }
    } catch (err) {
      console.error('[LeadImporter] Text parse error:', err);
      setErrorMsg('Could not parse text. Ensure your first row contains header column titles.');
    }
  };

  const handleExecuteImport = async () => {
    if (parsedLeads.length === 0) return;
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const result = await batchImportApolloLeads(parsedLeads, duplicateStrategy);
      if (result?.success) {
        const ins = result.inserted_count ?? result.count ?? 0;
        const mrg = result.merged_count ?? 0;
        const skp = result.skipped_count ?? 0;
        const summaryParts = [];
        if (ins > 0) summaryParts.push(`${ins} new imported`);
        if (mrg > 0) summaryParts.push(`${mrg} duplicate${mrg === 1 ? '' : 's'} merged/enriched`);
        if (skp > 0) summaryParts.push(`${skp} duplicate${skp === 1 ? '' : 's'} skipped`);
        toast.success(summaryParts.length > 0 ? `Import complete: ${summaryParts.join(', ')}` : 'Import complete');

        if (onImportSuccess) onImportSuccess(result);
        onClose();
      } else {
        setErrorMsg(result?.error || 'Failed to import leads. Please verify and try again.');
      }
    } catch (err) {
      console.error('[LeadImporter] Import exception:', err);
      setErrorMsg(err.message || 'Network error importing leads.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalParsed = parsedLeads.length;
  const withPhone = parsedLeads.filter(l => Boolean(l.customer_phone)).length;
  const withEmail = parsedLeads.filter(l => Boolean(l.customer_email)).length;
  const withTitle = parsedLeads.filter(l => Boolean(l.contact_title)).length;
  const missingPhone = totalParsed - withPhone;

  return (
    <div
      className="phone-modal-overlay"
      style={{ zIndex: 2500 }}
      onDragEnter={handleModalDragEnter}
      onDragLeave={handleModalDragLeave}
      onDragOver={handleModalDragOver}
      onDrop={handleDrop}
    >
      <div
        className="phone-modal-content relative transition-all duration-200"
        style={{
          maxWidth: 720,
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#001429',
          borderColor: 'rgba(56, 97, 150, 0.35)',
          boxShadow: isModalDragging
            ? '0 0 0 2px rgba(59, 130, 246, 0.5), 0 20px 40px rgba(0, 0, 0, 0.9)'
            : undefined
        }}
      >
        
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-400 shrink-0" />
              <span>Import Calling Leads</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Upload a spreadsheet or paste rows to map phones, titles, and sectors into your dialer queue.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800/80 transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Vertical Selector */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
              Target Classification
            </label>
            <span className="text-[10px] text-slate-400">
              {vertical === 'auto_detect' ? 'Auto-routing each row' : 'Forcing single vertical'}
            </span>
          </div>

          {/* Primary Recommended Mode: Full-Width Auto-Classify Bar */}
          <button
            type="button"
            onClick={() => handleVerticalChange('auto_detect')}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition ${
              vertical === 'auto_detect'
                ? 'border-blue-500/70 bg-blue-500/15 text-white ring-1 ring-blue-500/30'
                : 'border-slate-800 bg-slate-950/55 text-slate-300 hover:border-slate-700 hover:bg-slate-900/70'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  vertical === 'auto_detect'
                    ? 'bg-blue-500/20 border-blue-400/40 text-cyan-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Auto-Classify Rows</span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded font-semibold uppercase tracking-wider">
                    Recommended
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  Auto-routes Restaurants, Property Mgmt, GCs & Franchises by title
                </p>
              </div>
            </div>
            <div
              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                vertical === 'auto_detect'
                  ? 'border-blue-400 bg-blue-500'
                  : 'border-slate-700 bg-slate-950'
              }`}
            >
              {vertical === 'auto_detect' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
            </div>
          </button>

          {/* 2x2 Specific Vertical Overrides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
            {[
              {
                key: 'restaurants',
                label: 'Restaurants & Bars',
                sub: 'Dining, bars & QSR franchises',
                target: '$1,200',
                Icon: UtensilsCrossed,
              },
              {
                key: 'property_management',
                label: 'Property Management',
                sub: 'Condos, multi-family & landlords',
                target: '$650',
                Icon: Home,
              },
              {
                key: 'post_construction',
                label: 'Post-Construction',
                sub: 'Builders, GCs & site supers',
                target: '$2,500',
                Icon: Building2,
              },
              {
                key: 'franchise_owners',
                label: 'Franchise Owners',
                sub: 'Multi-unit retail & store groups',
                target: '$950',
                Icon: Store,
              },
            ].map(({ key, label, sub, target, Icon }) => {
              const active = vertical === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleVerticalChange(key)}
                  className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-3 transition min-w-0 ${
                    active
                      ? 'border-blue-500/70 bg-blue-500/15 text-white ring-1 ring-blue-500/30'
                      : 'border-slate-800 bg-slate-950/55 text-slate-300 hover:border-slate-700 hover:bg-slate-900/70'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-blue-500/20 border-blue-400/40 text-blue-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{label}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                          active
                            ? 'bg-blue-500/20 text-blue-200 border-blue-400/30'
                            : 'bg-slate-900/90 text-slate-400 border-slate-800'
                        }`}
                      >
                        {target}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">{sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Input Toggle: File Upload vs Copy Paste */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
              Lead Source
            </label>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-950/90 border border-slate-800">
              <button
                type="button"
                className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition ${
                  inputMode === 'file'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => setInputMode('file')}
              >
                Upload File
              </button>
              <button
                type="button"
                className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition ${
                  inputMode === 'paste'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => setInputMode('paste')}
              >
                Paste Rows
              </button>
            </div>
          </div>

          {inputMode === 'file' ? (
            <div
              className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer ${
                isDragging || isModalDragging
                  ? 'border-blue-400 bg-blue-500/15 ring-4 ring-blue-500/20 scale-[1.01]'
                  : fileName
                  ? 'border-slate-700/80 bg-slate-900/60 hover:border-slate-600'
                  : 'border-slate-700/80 bg-slate-900/40 hover:border-blue-500/50 hover:bg-slate-900/60'
              }`}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.tsv,.txt"
                id="lead-file-input"
                className="hidden"
                onChange={handleFileUpload}
              />

              {isDragging || isModalDragging ? (
                <div className="flex flex-col items-center justify-center py-2 animate-in fade-in duration-150">
                  <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center mb-2.5 animate-bounce">
                    <ArrowUpCircle className="w-7 h-7 text-blue-300" />
                  </div>
                  <span className="text-sm font-bold text-blue-200 block">
                    Drop your spreadsheet file here
                  </span>
                  <span className="text-xs text-blue-400/80 mt-1">
                    Release to automatically parse contacts & columns
                  </span>
                </div>
              ) : fileName ? (
                <div onClick={(e) => e.stopPropagation()} className="space-y-2">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-slate-950/70 border border-slate-800 rounded-lg text-left">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate max-w-xs sm:max-w-md" title={fileName}>
                          {fileName}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                          {fileSize ? <span>{formatFileSize(fileSize)}</span> : null}
                          <span>•</span>
                          <span className="text-emerald-400 font-semibold">{totalParsed} contacts parsed</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                      >
                        Change File
                      </button>
                      <button
                        type="button"
                        className="text-xs p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition"
                        title="Remove file"
                        onClick={handleClearFile}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="text-[10px] text-slate-400/80 cursor-pointer hover:text-slate-300 transition"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Drag & drop another file or click to replace
                  </div>
                </div>
              ) : (
                <div>
                  <div className="w-11 h-11 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-2.5">
                    <Upload className="w-5 h-5 text-blue-400" />
                  </div>
                  <span className="text-xs font-bold text-white block">
                    Drag & drop CSV or Excel file here, or <span className="text-blue-400 underline decoration-blue-500/40">browse files</span>
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-1">
                    Supports .csv, .xlsx, .xls, and .tsv with automatic field recognition
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <textarea
                className="phone-search-input"
                style={{
                  minHeight: 120,
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  padding: '10px 12px',
                  lineHeight: '1.4'
                }}
                placeholder="Paste CSV rows or tab-separated table...&#10;First Name, Last Name, Title, Company Name, Phone, Email, Seniority&#10;Jordan, Oats, Project Manager, Dineen Construction, 416-675-7676, joats@dineen.com, Manager"
                value={rawText}
                onChange={handleTextChange}
              />
            </div>
          )}
        </div>

        {/* Data Quality Health Check */}
        {totalParsed > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-[11px] font-bold text-white mb-2 flex items-center justify-between">
              <span>Import Summary</span>
              <span className="text-emerald-400 font-extrabold">{totalParsed} Leads Ready to Import</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-2">
                <Phone size={14} className={withPhone > 0 ? "text-emerald-400" : "text-amber-400"} />
                <div>
                  <div className="text-xs font-bold text-white">{withPhone} / {totalParsed}</div>
                  <div className="text-[9px] text-slate-400">Phone Ready</div>
                </div>
              </div>

              <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-2">
                <User size={14} className={withTitle > 0 ? "text-blue-400" : "text-amber-400"} />
                <div>
                  <div className="text-xs font-bold text-white">{withTitle} / {totalParsed}</div>
                  <div className="text-[9px] text-slate-400">Position / Title</div>
                </div>
              </div>

              <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-2">
                <Mail size={14} className={withEmail > 0 ? "text-indigo-400" : "text-amber-400"} />
                <div>
                  <div className="text-xs font-bold text-white">{withEmail} / {totalParsed}</div>
                  <div className="text-[9px] text-slate-400">Direct Email</div>
                </div>
              </div>
            </div>

            {missingPhone > 0 && (
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-amber-300/90 bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/20">
                <AlertCircle size={13} className="shrink-0" />
                <span>
                  {missingPhone} lead{missingPhone > 1 ? 's have' : ' has'} no direct phone and will use HQ switchboard.
                </span>
              </div>
            )}

            {/* Duplicate Detection & Handling Bar */}
            <div className="mt-3 pt-2.5 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
                  <GitMerge size={13} className="text-cyan-400" />
                  <span>Duplicate Lead Protection</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                    {duplicateAnalysis.newCount} New
                  </span>
                  {duplicateAnalysis.existingDupCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                      {duplicateAnalysis.existingDupCount} Already in CRM
                    </span>
                  )}
                  {duplicateAnalysis.inFileDupCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 font-semibold">
                      {duplicateAnalysis.inFileDupCount} In-File Repeat{duplicateAnalysis.inFileDupCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDuplicateStrategy('merge')}
                  className={`p-2 rounded-lg border text-left transition ${
                    duplicateStrategy === 'merge'
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-bold text-white flex items-center justify-between">
                    <span>Merge & Enrich</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300">Default</span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                    Fills missing emails, phones & titles on existing leads
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDuplicateStrategy('skip')}
                  className={`p-2 rounded-lg border text-left transition ${
                    duplicateStrategy === 'skip'
                      ? 'border-blue-500/60 bg-blue-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-bold text-white">Skip Duplicates</div>
                  <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                    Only import brand-new contacts ({duplicateAnalysis.newCount})
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDuplicateStrategy('create')}
                  className={`p-2 rounded-lg border text-left transition ${
                    duplicateStrategy === 'create'
                      ? 'border-amber-500/60 bg-amber-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-bold text-white">Import All Anyway</div>
                  <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                    Disable duplicate check and insert all {totalParsed} rows
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lead Preview Table */}
        {totalParsed > 0 && (
          <div className="mt-4">
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
              Preview (Showing first {Math.min(4, totalParsed)} of {totalParsed}):
            </label>
            <div className="border border-slate-800 rounded-lg overflow-hidden max-h-36 overflow-y-auto">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800">
                  <tr>
                    <th className="p-2">Name & Title</th>
                    <th className="p-2">Company</th>
                    <th className="p-2">Classification</th>
                    <th className="p-2">Phone</th>
                    <th className="p-2">City</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {parsedLeads.slice(0, 4).map((l, i) => (
                    <tr key={i} className="hover:bg-slate-900/40">
                      <td className="p-2">
                        <div className="font-semibold text-white">{l.customer_name}</div>
                        <div className="text-[10px] text-slate-400">{l.contact_title || 'No position'}</div>
                      </td>
                      <td className="p-2 font-medium">{l.company_name}</td>
                      <td className="p-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30 capitalize">
                          {(l.sector || 'general').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-2">
                        {l.customer_phone ? (
                          (() => {
                            const pInfo = parsePhoneAndExt(l.customer_phone);
                            return (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-blue-400 font-medium">{pInfo.phone || l.customer_phone}</span>
                                {pInfo.ext && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold font-mono bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                    Ext {pInfo.ext}
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-slate-400 text-[10px]">No Phone</span>
                        )}
                      </td>
                      <td className="p-2 text-slate-400">{l.city}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 text-xs text-red-400 bg-red-500/10 p-2.5 rounded-lg border border-red-500/20">
            {errorMsg}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between mt-5 pt-3 border-t border-slate-800">
          <button
            type="button"
            className="phone-text-btn"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>

          <button
            type="button"
            className="phone-call-btn"
            style={{
              padding: '9px 20px',
              opacity: totalParsed === 0 || isSubmitting ? 0.45 : 1,
              cursor: totalParsed === 0 || isSubmitting ? 'not-allowed' : 'pointer',
            }}
            disabled={totalParsed === 0 || isSubmitting}
            onClick={handleExecuteImport}
          >
            {isSubmitting ? (
              'Importing...'
            ) : totalParsed > 0 ? (
              <>
                <CheckCircle2 size={14} /> Import {totalParsed} {totalParsed === 1 ? 'Lead' : 'Leads'}
              </>
            ) : (
              <>
                <CheckCircle2 size={14} /> Import Leads
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
