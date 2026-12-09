'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Building2,
  FileSpreadsheet,
  Users,
  Plus,
  Search,
  Copy,
  Check,
  Mail,
  Phone,
  Globe,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldCheck,
  Clock,
  Sparkles,
  Eye,
  FileText,
  UploadCloud,
  CheckCircle2,
  Loader2,
  CalendarPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, differenceInCalendarDays, parseISO } from 'date-fns';
import { SERVICE_TYPE_LABELS } from '@/types';
import type { ServiceType } from '@/types';
import { TenderDetailModal } from '@/components/admin/tenders/TenderDetailModal';
import { ConvertTenderModal } from '@/components/admin/tenders/ConvertTenderModal';

const CHECKLIST_LABELS: Record<string, string> = {
  coi: 'COI Insurance',
  wsib: 'WSIB Clearance',
  profile: 'Capability One-Pager',
  references: 'Trade References',
  portal: 'Portal Registration',
};

const APPROVAL_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  pending_submission: {
    label: 'Pre-Qual Pending',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  submitted: {
    label: 'Package Submitted',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  approved: {
    label: 'Approved Vendor',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};

const BID_STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  itb_received: {
    label: 'ITB Received / Pricing',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  site_visit: {
    label: 'Site Visit / Walkthrough',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  bid_submitted: {
    label: 'Bid Submitted',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  awarded: {
    label: 'Awarded / Won',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  not_awarded: {
    label: 'Not Awarded',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
};

const SECTOR_LABELS: Record<string, string> = {
  post_construction: 'Post-Construction',
  restaurants: 'Restaurants & Bars',
  franchise_owners: 'Franchise Owners',
  commercial_office: 'Commercial Offices',
  property_management: 'Property Management',
  industrial_warehouse: 'Industrial & Warehouses',
  medical_healthcare: 'Medical & Healthcare',
  retail_hospitality: 'Retail & Hospitality',
};

function renderDueBadge(dateStr: string | null) {
  if (!dateStr) return <span className="text-muted-foreground text-xs">No deadline set</span>;
  try {
    const d = parseISO(dateStr);
    const diff = differenceInCalendarDays(d, new Date());
    const formatted = format(d, 'MMM d, yyyy');
    if (diff < 0) {
      return (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="bg-rose-500/15 text-rose-300 border-rose-500/30 text-[11px]">
            Past Due ({Math.abs(diff)}d ago)
          </Badge>
          <span className="text-xs text-muted-foreground">{formatted}</span>
        </div>
      );
    }
    if (diff === 0) {
      return (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[11px] font-bold">
            Due Today
          </Badge>
          <span className="text-xs text-muted-foreground">{formatted}</span>
        </div>
      );
    }
    if (diff <= 5) {
      return (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="bg-amber-500/15 text-amber-300 border-amber-500/30 text-[11px]">
            Due in {diff}d
          </Badge>
          <span className="text-xs text-muted-foreground">{formatted}</span>
        </div>
      );
    }
    return <span className="text-xs font-medium">{formatted}</span>;
  } catch {
    return <span className="text-xs">{dateStr}</span>;
  }
}

export default function VendorListsAndTendersPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [tenders, setTenders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'companies' | 'tenders'>('companies');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCompanies, setExpandedCompanies] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Unified Log Tender Modal & AI Auto-Fill State
  const [selectedTenderForDetail, setSelectedTenderForDetail] = useState<any | null>(null);
  const [convertingTender, setConvertingTender] = useState<any | null>(null);
  const [tenderModalOpen, setTenderModalOpen] = useState(false);
  const [submittingTender, setSubmittingTender] = useState(false);
  const [aiAutoFilling, setAiAutoFilling] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [autoFilledMeta, setAutoFilledMeta] = useState<{
    fileName: string;
    matchedCompany: any;
    labor: any;
    supplies: any[];
    documentUrl: string;
    documentType: string;
    leadId?: string;
  } | null>(null);
  const autoFillInputRef = React.useRef<HTMLInputElement>(null);

  const [tenderForm, setTenderForm] = useState({
    company_name: '',
    customer_name: '',
    contact_title: '',
    customer_phone: '',
    customer_email: '',
    city: 'GTA',
    service_type: 'post_construction_clean' as ServiceType,
    project_name: '',
    bid_due_date: '',
    bid_status: 'itb_received',
    portal_url: '',
    sqft: '',
    quoted_price: '',
    scope_summary: '',
  });

  async function fetchVendorAndTenders() {
    setLoading(true);
    try {
      const res = await fetch('/api/sales/vendor-list');
      const data = await res.json();
      if (data.success) {
        setCompanies(Array.isArray(data.companies) ? data.companies : []);
        setTenders(Array.isArray(data.tenders) ? data.tenders : []);
      }
    } catch (err) {
      console.error('Failed to load vendor lists & tenders:', err);
      toast.error('Failed to load Vendor Lists & Tenders');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVendorAndTenders();
  }, []);

  const handleCopy = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleExpandCompany = (companyKey: string) => {
    setExpandedCompanies((prev) => ({
      ...prev,
      [companyKey]: !prev[companyKey],
    }));
  };

  const handleToggleChecklistItem = async (company: any, itemId: string) => {
    const currentCompleted: string[] = Array.isArray(company.completed_items)
      ? company.completed_items
      : [];
    const nextCompleted = currentCompleted.includes(itemId)
      ? currentCompleted.filter((i) => i !== itemId)
      : [...currentCompleted, itemId];

    // Optimistic update
    setCompanies((prev) =>
      prev.map((c) =>
        c.company_key === company.company_key
          ? { ...c, completed_items: nextCompleted }
          : c
      )
    );

    try {
      const res = await fetch('/api/sales/vendor-list', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_key: company.company_key,
          completed_items: nextCompleted,
        }),
      });
      if (!res.ok) throw new Error('Failed to update checklist');
    } catch {
      toast.error('Failed to save checklist update');
      fetchVendorAndTenders();
    }
  };

  const handleUpdateApprovalStatus = async (companyKey: string, newStatus: string) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.company_key === companyKey ? { ...c, approval_status: newStatus } : c
      )
    );

    try {
      const res = await fetch('/api/sales/vendor-list', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_key: companyKey,
          approval_status: newStatus,
        }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      toast.success('Vendor approval status updated');
    } catch {
      toast.error('Failed to update status');
      fetchVendorAndTenders();
    }
  };

  const handleRestoreToOutbound = async (company: any) => {
    try {
      const res = await fetch('/api/sales/vendor-list', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'restore_to_outbound',
          company_key: company.company_key,
        }),
      });
      if (!res.ok) throw new Error('Failed to restore company');
      toast.success(
        `Restored ${company.company_name} (${company.contacts_count} contacts) back to Outbound B2B Phone OS`
      );
      setCompanies((prev) => prev.filter((c) => c.company_key !== company.company_key));
    } catch {
      toast.error('Failed to restore company');
    }
  };

  const openNewTenderForCompany = (company?: any) => {
    setAutoFilledMeta(null);
    setAiAutoFilling(false);
    if (company) {
      const primary = company.primary_contact || company.contacts?.[0] || {};
      setTenderForm({
        company_name: company.company_name || '',
        customer_name: primary.name || '',
        contact_title: primary.position || 'Estimator',
        customer_phone: primary.phone || '',
        customer_email: company.procurement_email || primary.email || '',
        city: company.city || 'GTA',
        service_type: (company.service_type as ServiceType) || 'post_construction_clean',
        project_name: '',
        bid_due_date: company.next_tender_date || '',
        bid_status: 'itb_received',
        portal_url: company.portal_url || '',
        sqft: '',
        quoted_price: '',
        scope_summary: '',
      });
    } else {
      setTenderForm({
        company_name: '',
        customer_name: '',
        contact_title: '',
        customer_phone: '',
        customer_email: '',
        city: 'GTA',
        service_type: 'post_construction_clean',
        project_name: '',
        bid_due_date: '',
        bid_status: 'itb_received',
        portal_url: '',
        sqft: '',
        quoted_price: '',
        scope_summary: '',
      });
    }
    setTenderModalOpen(true);
  };

  const isAllowedProposal = (f: File) => {
    const mime = (f.type || '').toLowerCase();
    const name = f.name.toLowerCase();
    return (
      mime.includes('pdf') ||
      mime.includes('word') ||
      mime.includes('officedocument') ||
      name.endsWith('.pdf') ||
      name.endsWith('.docx') ||
      name.endsWith('.doc')
    );
  };

  const handleProcessProposalAutoFill = async (file: File) => {
    setAiAutoFilling(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/sales/tenders/parse-bid-pdf', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to auto-fill from proposal');
      }

      const p = data.parsed_data || {};
      setTenderForm((prev) => ({
        ...prev,
        company_name: p.company_name || prev.company_name,
        project_name: p.project_name || prev.project_name,
        customer_name: p.customer_name || prev.customer_name,
        customer_email: p.customer_email || prev.customer_email,
        customer_phone: p.customer_phone || prev.customer_phone,
        contact_title: p.contact_title || prev.contact_title,
        city: p.city || prev.city,
        service_type: (p.service_type as ServiceType) || prev.service_type,
        bid_due_date: p.bid_due_date ? String(p.bid_due_date).split('T')[0] : prev.bid_due_date,
        sqft: p.sqft ? String(p.sqft) : prev.sqft,
        quoted_price: p.quoted_price ? String(p.quoted_price) : prev.quoted_price,
        scope_summary: p.scope_summary || prev.scope_summary,
        bid_status: 'bid_submitted',
      }));

      setAutoFilledMeta({
        fileName: file.name,
        matchedCompany: data.matched_company,
        labor: data.labor_reconciliation,
        supplies: data.supply_reconciliation || [],
        documentUrl: data.document_url || data.pdf_url || '',
        documentType: data.document_type || 'pdf',
        leadId: data.tender?.id ? String(data.tender.id) : undefined,
      });

      toast.success(`✨ Auto-filled fields from ${file.name}`);
      fetchVendorAndTenders();
    } catch (err: any) {
      toast.error(err.message || 'Failed to read proposal document');
    } finally {
      setAiAutoFilling(false);
    }
  };

  const handleAutoFillDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      if (isAllowedProposal(dropped)) {
        handleProcessProposalAutoFill(dropped);
      } else {
        toast.error('Please drop a valid PDF (.pdf) or Word document (.docx)');
      }
    }
  };

  const handleAutoFillSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (isAllowedProposal(selected)) {
        handleProcessProposalAutoFill(selected);
      } else {
        toast.error('Please select a valid PDF (.pdf) or Word document (.docx)');
      }
    }
  };

  const handleCreateTenderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingTender) return;
    setSubmittingTender(true);
    try {
      if (autoFilledMeta?.leadId) {
        // Tender was already created with full AI intelligence; save any modifications
        const res = await fetch('/api/sales/vendor-list', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tender_id: autoFilledMeta.leadId,
            ...tenderForm,
          }),
        });
        if (!res.ok) throw new Error('Failed to update tender');
        toast.success('Commercial Bid / Tender confirmed & saved');
      } else {
        const res = await fetch('/api/sales/vendor-list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_tender',
            ...tenderForm,
          }),
        });
        if (!res.ok) throw new Error('Failed to create tender');
        toast.success('Commercial Bid / Tender logged');
      }
      setTenderModalOpen(false);
      setAutoFilledMeta(null);
      setActiveTab('tenders');
      fetchVendorAndTenders();
    } catch {
      toast.error('Failed to save tender');
    } finally {
      setSubmittingTender(false);
    }
  };

  const handleUpdateTenderStatus = async (tenderId: string, newBidStatus: string) => {
    setTenders((prev) =>
      prev.map((t) => (t.id === tenderId ? { ...t, bid_status: newBidStatus } : t))
    );
    try {
      const res = await fetch('/api/sales/vendor-list', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tender_id: tenderId,
          bid_status: newBidStatus,
        }),
      });
      if (!res.ok) throw new Error('Failed to update tender');
      toast.success('Tender status updated');
      if (newBidStatus === 'awarded') {
        const target = tenders.find((t) => t.id === tenderId);
        if (target && !target.converted_job_id) {
          setConvertingTender({ ...target, bid_status: 'awarded' });
        }
      }
    } catch {
      toast.error('Failed to update tender');
      fetchVendorAndTenders();
    }
  };

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (statusFilter !== 'all' && c.approval_status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inCompany = (c.company_name || '').toLowerCase().includes(q);
        const inContacts = (c.contacts || []).some(
          (col: any) =>
            (col.name || '').toLowerCase().includes(q) ||
            (col.email || '').toLowerCase().includes(q) ||
            (col.phone || '').toLowerCase().includes(q)
        );
        return inCompany || inContacts;
      }
      return true;
    });
  }, [companies, statusFilter, searchQuery]);

  const filteredTenders = useMemo(() => {
    return tenders.filter((t) => {
      if (statusFilter !== 'all' && t.bid_status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (t.company_name || '').toLowerCase().includes(q) ||
          (t.project_name || '').toLowerCase().includes(q) ||
          (t.customer_name || '').toLowerCase().includes(q) ||
          (t.city || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tenders, statusFilter, searchQuery]);

  const totalBundledContacts = useMemo(
    () => companies.reduce((acc, c) => acc + (c.contacts_count || 0), 0),
    [companies]
  );

  const approvedCount = useMemo(
    () => companies.filter((c) => c.approval_status === 'approved').length,
    [companies]
  );

  const pendingPreQualCount = useMemo(
    () => companies.filter((c) => c.approval_status === 'pending_submission').length,
    [companies]
  );

  const openTendersValue = useMemo(
    () =>
      tenders
        .filter((t) => t.bid_status !== 'not_awarded')
        .reduce((acc, t) => acc + (Number(t.quoted_price) || 0), 0),
    [tenders]
  );

  return (
    <div className="space-y-5 min-w-0">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Vendor Lists &amp; Commercial Tenders
            </h1>
            <Badge
              variant="outline"
              className="text-xs font-semibold px-2 py-0.5 border-indigo-500/40 bg-indigo-500/10 text-indigo-300"
            >
              Inbound CRM
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">
            Rolled-up B2B companies requiring subcontractor pre-qualification (COI, WSIB, BuildingConnected) and live project invitations to bid (ITBs)
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            size="sm"
            onClick={() => openNewTenderForCompany()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log New Tender / Bid</span>
            <Badge variant="outline" className="ml-1 text-[10px] bg-white/15 text-white border-white/25 px-1.5 py-0 gap-1 font-semibold">
              <Sparkles className="w-2.5 h-2.5" /> AI Auto-Fill
            </Badge>
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-card/60 border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Vendor List Companies</p>
              <p className="text-2xl font-extrabold mt-0.5">{companies.length}</p>
              <p className="text-[11px] text-indigo-400 mt-0.5">
                {totalBundledContacts} bundled estimator/PM contacts
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Building2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Pre-Qual To Submit</p>
              <p className="text-2xl font-extrabold text-amber-400 mt-0.5">{pendingPreQualCount}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Awaiting COI / WSIB / Portal
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Approved Vendor Lists</p>
              <p className="text-2xl font-extrabold text-emerald-400 mt-0.5">{approvedCount}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Ready for incoming ITBs
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">Active Bids &amp; Tenders</p>
              <p className="text-2xl font-extrabold text-cyan-400 mt-0.5">{tenders.length}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                ${openTendersValue.toLocaleString()} active bid pipeline
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* View Toggle + Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === 'companies' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setActiveTab('companies');
              setStatusFilter('all');
            }}
            className="gap-1.5 text-xs font-bold"
          >
            <Building2 className="w-3.5 h-3.5" />
            Vendor List Companies ({companies.length})
          </Button>
          <Button
            variant={activeTab === 'tenders' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setActiveTab('tenders');
              setStatusFilter('all');
            }}
            className="gap-1.5 text-xs font-bold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Project Bids &amp; Tenders ({tenders.length})
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, estimator, project..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          {activeTab === 'companies' ? (
            <div className="flex items-center gap-1">
              {[
                { key: 'all', label: 'All' },
                { key: 'pending_submission', label: 'Pending' },
                { key: 'submitted', label: 'Submitted' },
                { key: 'approved', label: 'Approved' },
              ].map((f) => (
                <Button
                  key={f.key}
                  variant={statusFilter === f.key ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {[
                { key: 'all', label: 'All' },
                { key: 'itb_received', label: 'ITB / Pricing' },
                { key: 'bid_submitted', label: 'Submitted' },
                { key: 'awarded', label: 'Awarded' },
              ].map((f) => (
                <Button
                  key={f.key}
                  variant={statusFilter === f.key ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: ROLLED-UP VENDOR LIST COMPANIES */}
      {activeTab === 'companies' && (
        <div className="space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-3.5 w-64" />
                      </div>
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                      <Skeleton className="h-14 w-full rounded-lg" />
                      <Skeleton className="h-14 w-full rounded-lg" />
                      <Skeleton className="h-14 w-full rounded-lg" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredCompanies.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center space-y-2">
                <Building2 className="w-8 h-8 text-muted-foreground mx-auto" />
                <div className="text-sm font-semibold">No Vendor List companies found</div>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  When calling in <strong>B2B Phone Sales OS</strong>, log the{' '}
                  <strong>Vendor List / Bids &amp; Tenders</strong> outcome on any contact to roll the
                  entire company and all of its colleagues into this workspace.
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredCompanies.map((company) => {
              const isExpanded = Boolean(expandedCompanies[company.company_key]);
              const statusMeta =
                APPROVAL_STATUS_META[company.approval_status] ||
                APPROVAL_STATUS_META.pending_submission;
              const checklist: string[] = Array.isArray(company.checklist)
                ? company.checklist
                : ['coi', 'wsib', 'profile'];
              const completed: string[] = Array.isArray(company.completed_items)
                ? company.completed_items
                : [];

              return (
                <Card
                  key={company.company_key}
                  className="border-border/70 bg-card/80 overflow-hidden"
                >
                  <CardContent className="p-4 sm:p-5 space-y-4">
                    {/* Top Row: Company Identity + Status + Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                            {company.company_name}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`text-xs font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {SECTOR_LABELS[company.sector] || 'Commercial'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {company.city}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          {company.primary_contact && (
                            <span>
                              Primary Contact:{' '}
                              <strong className="text-foreground">
                                {company.primary_contact.name}
                              </strong>{' '}
                              ({company.primary_contact.position})
                            </span>
                          )}
                          {company.procurement_email && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  company.procurement_email,
                                  `email-${company.company_key}`
                                )
                              }
                              className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-mono"
                            >
                              <Mail className="w-3 h-3" />
                              <span>{company.procurement_email}</span>
                              {copiedKey === `email-${company.company_key}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-70" />
                              )}
                            </button>
                          )}
                          {company.portal_url && (
                            <span className="inline-flex items-center gap-1 text-sky-400">
                              <Globe className="w-3 h-3" />
                              <span>Portal: {company.portal_url}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Controls */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={company.approval_status}
                          onChange={(e) =>
                            handleUpdateApprovalStatus(
                              company.company_key,
                              e.target.value
                            )
                          }
                          className="h-8 rounded-lg bg-background border border-border px-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                        >
                          <option value="pending_submission">Pre-Qual Pending</option>
                          <option value="submitted">Package Submitted</option>
                          <option value="approved">Approved Vendor</option>
                        </select>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openNewTenderForCompany(company)}
                          className="h-8 text-xs font-bold border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/15 gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Log Tender / ITB
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleExpandCompany(company.company_key)}
                          className="h-8 text-xs font-bold gap-1.5"
                        >
                          <Users className="w-3.5 h-3.5 text-indigo-400" />
                          <span>
                            {company.contacts_count}{' '}
                            {company.contacts_count === 1 ? 'Contact' : 'Contacts'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Pre-Qual Checklist Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                          Pre-Qual Checklist:
                        </span>
                        {checklist.map((itemId) => {
                          const isDone = completed.includes(itemId);
                          return (
                            <button
                              key={itemId}
                              type="button"
                              onClick={() => handleToggleChecklistItem(company, itemId)}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition flex items-center gap-1.5 ${
                                isDone
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-muted/40 border-border text-muted-foreground hover:text-foreground'
                              }`}
                              title="Click to toggle sent/completed"
                            >
                              {isDone ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <span className="w-3 h-3 rounded-sm border border-muted-foreground/50 inline-block" />
                              )}
                              <span>{CHECKLIST_LABELS[itemId] || itemId}</span>
                            </button>
                          );
                        })}
                      </div>

                      {company.vendor_notes && (
                        <p className="text-xs text-muted-foreground italic max-w-xl truncate">
                          &ldquo;{company.vendor_notes}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Expandable Bundled Colleague Roster (All Leads from this Company) */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-border/60 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            All Bundled Decision Makers &amp; Estimators at {company.company_name} (
                            {company.contacts_count})
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRestoreToOutbound(company)}
                            className="h-7 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                            title="Move all contacts from this company back to the Outbound cold-call board"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Return Company to Outbound Board
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {(company.contacts || []).map((col: any) => (
                            <div
                              key={col.id}
                              className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                                col.is_primary
                                  ? 'bg-indigo-950/25 border-indigo-500/40'
                                  : 'bg-background/60 border-border/70'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-bold text-foreground truncate flex items-center gap-1.5">
                                    <span>{col.name}</span>
                                    {col.is_primary && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] px-1.5 py-0 border-indigo-500/40 text-indigo-300"
                                      >
                                        Primary
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate">
                                    {col.position}
                                  </div>
                                </div>
                                <Link href={`/sobadmin/leads/${col.id}`}>
                                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]">
                                    View
                                  </Button>
                                </Link>
                              </div>

                              <div className="space-y-1 font-mono text-[11px] pt-1">
                                {col.phone && (
                                  <div className="flex items-center justify-between text-foreground/90">
                                    <span className="flex items-center gap-1.5 truncate">
                                      <Phone className="w-3 h-3 text-indigo-400 shrink-0" />
                                      {col.phone}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(col.phone, `phone-${col.id}`)}
                                      className="text-muted-foreground hover:text-foreground p-0.5"
                                    >
                                      {copiedKey === `phone-${col.id}` ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                    </button>
                                  </div>
                                )}
                                {col.email && (
                                  <div className="flex items-center justify-between text-muted-foreground font-sans">
                                    <span className="flex items-center gap-1.5 truncate">
                                      <Mail className="w-3 h-3 shrink-0" />
                                      {col.email}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(col.email, `cemail-${col.id}`)}
                                      className="text-muted-foreground hover:text-foreground p-0.5"
                                    >
                                      {copiedKey === `cemail-${col.id}` ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE PROJECT BIDS & TENDERS */}
      {activeTab === 'tenders' && (
        <>
          {/* Mobile Tenders Card List (< md) */}
          <div className="md:hidden space-y-2.5">
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-card/70 border-border/70">
                    <CardContent className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <Skeleton className="h-4 w-44" />
                          <Skeleton className="h-3 w-32" />
                        </div>
                        <Skeleton className="h-5 w-16" />
                      </div>
                      <Skeleton className="h-4 w-full" />
                      <div className="flex items-center justify-between pt-2 border-t border-border/60">
                        <Skeleton className="h-8 w-32 rounded-lg" />
                        <Skeleton className="h-8 w-24 rounded-lg" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredTenders.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">
                No active project bids or tenders yet. Click &ldquo;Log New Tender / Bid&rdquo; when an Invitation to Bid (ITB) arrives.
              </p>
            ) : (
              filteredTenders.map((tender) => {
                const statusMeta =
                  BID_STATUS_META[tender.bid_status] || BID_STATUS_META.itb_received;
                return (
                  <Card key={tender.id} className="bg-card/70 border-border/70">
                    <CardContent className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-sm text-foreground truncate">{tender.project_name}</h4>
                            {(tender.tender_meta?.pdf_public_url || tender.tender_meta?.document_url) && (
                              <Badge variant="outline" className="text-[10px] bg-indigo-500/10 text-indigo-300 border-indigo-500/30 gap-1 px-1.5 py-0">
                                <Sparkles className="w-2.5 h-2.5" />{' '}
                                {tender.tender_meta?.document_type === 'docx' ||
                                (tender.tender_meta?.document_url || tender.tender_meta?.pdf_public_url || '').toLowerCase().includes('.doc')
                                  ? 'DOCX'
                                  : 'PDF'}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {tender.company_name} · Attn: {tender.customer_name}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-bold text-foreground block">
                            {tender.quoted_price ? `$${Number(tender.quoted_price).toLocaleString()}` : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                        <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-medium text-foreground">
                          {SERVICE_TYPE_LABELS[tender.service_type as ServiceType] || tender.service_type}
                        </span>
                        {tender.sqft && (
                          <span>{Number(tender.sqft).toLocaleString()} sq ft</span>
                        )}
                        <span>{tender.city}</span>
                        <span>•</span>
                        {renderDueBadge(tender.bid_due_date)}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <select
                          value={tender.bid_status}
                          onChange={(e) => handleUpdateTenderStatus(tender.id, e.target.value)}
                          className={`h-8 rounded-lg border px-2 text-xs font-semibold bg-background ${statusMeta.badgeClass}`}
                        >
                          <option value="itb_received">ITB Received / Pricing</option>
                          <option value="site_visit">Site Visit / Walkthrough</option>
                          <option value="bid_submitted">Bid Submitted</option>
                          <option value="awarded">Awarded / Won</option>
                          <option value="not_awarded">Not Awarded</option>
                        </select>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {tender.converted_job_id ? (
                            <Link href="/sobadmin/jobs">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20 gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                Job
                              </Button>
                            </Link>
                          ) : tender.bid_status === 'awarded' ? (
                            <Button
                              size="sm"
                              onClick={() => setConvertingTender(tender)}
                              className="h-8 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white gap-1 shadow-sm"
                            >
                              <CalendarPlus className="w-3 h-3" />
                              Convert
                            </Button>
                          ) : null}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedTenderForDetail(tender)}
                            className="h-8 text-xs font-semibold gap-1 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/10"
                          >
                            <Eye className="w-3 h-3" />
                            Breakdown
                          </Button>
                          <Link href={`/sobadmin/leads/${tender.id}`}>
                            <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold">
                              Open
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Desktop Tenders Table (>= md) */}
          <Card className="hidden md:block">
            <CardContent className="p-0 overflow-x-auto">
              <Table className="min-w-[750px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Project / Tender</TableHead>
                    <TableHead>GC / Company &amp; Estimator</TableHead>
                    <TableHead>Scope</TableHead>
                    <TableHead>Bid Due Date</TableHead>
                    <TableHead>Bid Status</TableHead>
                    <TableHead>Bid Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-44" /><Skeleton className="h-3 w-28 mt-1.5" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-24 mt-1.5" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-36 rounded-lg" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-24 rounded-md ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : filteredTenders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No active project bids or tenders yet. Click &ldquo;Log New Tender / Bid&rdquo; when an Invitation to Bid (ITB) arrives.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTenders.map((tender) => {
                      const statusMeta =
                        BID_STATUS_META[tender.bid_status] || BID_STATUS_META.itb_received;
                      return (
                        <TableRow key={tender.id}>
                          <TableCell>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-sm text-foreground">
                                {tender.project_name}
                              </span>
                              {(tender.tender_meta?.pdf_public_url || tender.tender_meta?.document_url) && (
                                <Badge variant="outline" className="text-[10px] bg-indigo-500/10 text-indigo-300 border-indigo-500/30 gap-1 px-1.5 py-0">
                                  <Sparkles className="w-2.5 h-2.5" />{' '}
                                  {tender.tender_meta?.document_type === 'docx' ||
                                  (tender.tender_meta?.document_url || tender.tender_meta?.pdf_public_url || '').toLowerCase().includes('.doc')
                                    ? 'DOCX'
                                    : 'PDF'}
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {tender.city}
                              {tender.sqft ? ` · ${Number(tender.sqft).toLocaleString()} sq ft` : ''}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-semibold text-sm">{tender.company_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {tender.customer_name}
                              {tender.customer_email ? ` · ${tender.customer_email}` : ''}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            {SERVICE_TYPE_LABELS[tender.service_type as ServiceType] ||
                              tender.service_type}
                          </TableCell>
                          <TableCell>{renderDueBadge(tender.bid_due_date)}</TableCell>
                          <TableCell>
                            <select
                              value={tender.bid_status}
                              onChange={(e) =>
                                handleUpdateTenderStatus(tender.id, e.target.value)
                              }
                              className={`h-7 rounded-md border px-2 text-xs font-semibold bg-background ${statusMeta.badgeClass}`}
                            >
                              <option value="itb_received">ITB Received / Pricing</option>
                              <option value="site_visit">Site Visit / Walkthrough</option>
                              <option value="bid_submitted">Bid Submitted</option>
                              <option value="awarded">Awarded / Won</option>
                              <option value="not_awarded">Not Awarded</option>
                            </select>
                          </TableCell>
                          <TableCell className="text-sm font-bold">
                            {tender.quoted_price
                              ? `$${Number(tender.quoted_price).toLocaleString()}`
                              : '—'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {tender.converted_job_id ? (
                                <Link href="/sobadmin/jobs">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20 gap-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                    Job
                                  </Button>
                                </Link>
                              ) : tender.bid_status === 'awarded' ? (
                                <Button
                                  size="sm"
                                  onClick={() => setConvertingTender(tender)}
                                  className="h-7 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white gap-1 shadow-sm"
                                >
                                  <CalendarPlus className="w-3 h-3" />
                                  Convert to Job
                                </Button>
                              ) : null}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTenderForDetail(tender)}
                                className="h-7 text-xs font-semibold gap-1 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/10"
                              >
                                <Eye className="w-3 h-3" />
                                Intelligence
                              </Button>
                              <Link href={`/sobadmin/leads/${tender.id}`}>
                                <Button variant="ghost" size="sm" className="h-7 text-xs">
                                  Open
                                </Button>
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* UNIFIED LOG COMMERCIAL TENDER / BID MODAL (AI AUTO-FILL + MANUAL) */}
      <Dialog open={tenderModalOpen} onOpenChange={setTenderModalOpen}>
        <DialogContent className="max-w-2xl sm:max-w-3xl w-[95vw] md:w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 bg-slate-900 border border-slate-800 text-slate-100 shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-slate-100">
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>Log Commercial Tender / Bid</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Record an incoming Invitation to Bid (ITB). Drop your Claude proposal (.pdf or .docx) to auto-fill everything instantly, or fill manually.
            </DialogDescription>
          </DialogHeader>

          {/* AI Auto-Fill Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={handleAutoFillDrop}
            onClick={() => autoFillInputRef.current?.click()}
            className={`border border-dashed rounded-xl p-3.5 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
              isDraggingFile
                ? 'border-indigo-500 bg-indigo-500/15'
                : aiAutoFilling
                ? 'border-indigo-500/60 bg-indigo-500/10'
                : autoFilledMeta
                ? 'border-emerald-500/60 bg-emerald-500/10'
                : 'border-border/80 hover:border-indigo-500/60 bg-muted/20 hover:bg-muted/40'
            }`}
          >
            <input
              ref={autoFillInputRef}
              type="file"
              accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
              className="hidden"
              onChange={handleAutoFillSelect}
            />

            {aiAutoFilling ? (
              <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold py-1">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting proposal with Claude Haiku &amp; auto-filling details...</span>
              </div>
            ) : autoFilledMeta ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="font-bold text-slate-100 truncate">
                      Auto-Filled from {autoFilledMeta.fileName}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {autoFilledMeta.matchedCompany?.is_existing
                        ? `Matched GC: ${autoFilledMeta.matchedCompany?.company_name}`
                        : `New GC enrolled: ${tenderForm.company_name}`}
                      {autoFilledMeta.labor?.estimated_hours
                        ? ` · ${autoFilledMeta.labor.estimated_hours} hrs labor`
                        : ''}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    autoFillInputRef.current?.click();
                  }}
                  className="h-7 text-[11px] text-indigo-300 hover:text-indigo-200 shrink-0 self-end sm:self-auto"
                >
                  Replace File
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-xs py-1">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="text-left">
                  <span className="font-semibold text-slate-100">
                    Drop Claude Proposal (.pdf or .docx) to auto-fill
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Extracts pricing, dates, contact info, cleaner wages &amp; materials in seconds
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Reconciled Fleet Wage Pill if auto-filled */}
          {autoFilledMeta?.labor && (
            <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>
                  Fleet Wages Reconciled:{' '}
                  <strong className="text-slate-100 font-semibold">
                    ${Number(autoFilledMeta.labor.avg_cleaner_wage).toFixed(2)}/hr avg
                  </strong>
                </span>
              </span>
              <Badge
                variant="outline"
                className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[11px] font-semibold px-2.5 py-0.5 shrink-0"
              >
                {autoFilledMeta.labor.gross_margin_percentage}% Projected Margin
              </Badge>
            </div>
          )}

          <form onSubmit={handleCreateTenderSubmit} className="space-y-3.5 text-xs pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">GC / Company Name *</Label>
                <Input
                  required
                  value={tenderForm.company_name}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, company_name: e.target.value }))
                  }
                  placeholder="e.g. EllisDon / PCL"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Project / Tender Name *</Label>
                <Input
                  required
                  value={tenderForm.project_name}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, project_name: e.target.value }))
                  }
                  placeholder="e.g. Square One Retail Fit-Out"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Estimator / Contact</Label>
                <Input
                  value={tenderForm.customer_name}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, customer_name: e.target.value }))
                  }
                  placeholder="Estimator Name"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Estimator Email</Label>
                <Input
                  type="email"
                  value={tenderForm.customer_email}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, customer_email: e.target.value }))
                  }
                  placeholder="estimating@company.com"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Phone</Label>
                <Input
                  value={tenderForm.customer_phone}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, customer_phone: e.target.value }))
                  }
                  placeholder="(416) 555-0199"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Bid Closing / Due Date</Label>
                <Input
                  type="date"
                  value={tenderForm.bid_due_date}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, bid_due_date: e.target.value }))
                  }
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 focus:border-indigo-500 [color-scheme:dark]"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Est. Square Footage</Label>
                <Input
                  type="number"
                  value={tenderForm.sqft}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, sqft: e.target.value }))
                  }
                  placeholder="e.g. 12000"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Bid Amount ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={tenderForm.quoted_price}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, quoted_price: e.target.value }))
                  }
                  placeholder="e.g. 4800"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-emerald-400 font-semibold placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">City</Label>
                <Input
                  value={tenderForm.city}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, city: e.target.value }))
                  }
                  placeholder="Mississauga"
                  className="mt-1 h-9 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-xs font-medium text-slate-300">Bid Status</Label>
                <select
                  value={tenderForm.bid_status}
                  onChange={(e) =>
                    setTenderForm((f) => ({ ...f, bid_status: e.target.value }))
                  }
                  className="mt-1 w-full h-9 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 min-w-0"
                >
                  <option value="itb_received">ITB Received / Pricing</option>
                  <option value="site_visit">Site Visit / Walkthrough</option>
                  <option value="bid_submitted">Bid Submitted</option>
                  <option value="awarded">Awarded / Won</option>
                  <option value="not_awarded">Not Awarded</option>
                </select>
              </div>
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-medium text-slate-300">Scope &amp; Tender Notes</Label>
              <Textarea
                rows={3}
                value={tenderForm.scope_summary}
                onChange={(e) =>
                  setTenderForm((f) => ({ ...f, scope_summary: e.target.value }))
                }
                placeholder="Drawings received via BuildingConnected — rough + final clean + interior glass..."
                className="mt-1 text-xs w-full min-w-0 bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 resize-y"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800">
              <div className="text-[11px] text-slate-400 w-full sm:w-auto text-left">
                {autoFilledMeta ? (
                  <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Auto-populated from proposal</span>
                  </span>
                ) : (
                  <span>Tip: Drop a PDF or DOCX proposal above to fill automatically</span>
                )}
              </div>
              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setTenderModalOpen(false);
                    setAutoFilledMeta(null);
                  }}
                  className="text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingTender || aiAutoFilling}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 shadow-md shadow-indigo-600/30"
                >
                  {submittingTender ? (
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </span>
                  ) : autoFilledMeta ? (
                    'Confirm & Save Tender'
                  ) : (
                    'Save Tender'
                  )}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* TENDER BREAKDOWN & WAGE/SUPPLY INTELLIGENCE MODAL */}
      <TenderDetailModal
        tender={selectedTenderForDetail}
        isOpen={Boolean(selectedTenderForDetail)}
        onClose={() => setSelectedTenderForDetail(null)}
        onStatusChange={(tenderId, newStatus) => {
          handleUpdateTenderStatus(tenderId, newStatus);
          setSelectedTenderForDetail((prev: any) =>
            prev && prev.id === tenderId ? { ...prev, bid_status: newStatus } : prev
          );
        }}
        onConvertJob={(tender) => setConvertingTender(tender)}
      />

      {/* CONVERT TENDER TO JOB MODAL */}
      <ConvertTenderModal
        tender={convertingTender}
        isOpen={Boolean(convertingTender)}
        onClose={() => setConvertingTender(null)}
        onSuccess={(job) => {
          fetchVendorAndTenders();
          if (selectedTenderForDetail && selectedTenderForDetail.id === convertingTender?.id) {
            setSelectedTenderForDetail((prev: any) =>
              prev ? { ...prev, converted_job_id: job.id, bid_status: 'awarded' } : null
            );
          }
        }}
      />
    </div>
  );
}
