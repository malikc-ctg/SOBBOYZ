import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Layers,
  Building2,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  User,
  Users,
  Copy,
  Check,
  Plus,
  Upload,
  Settings,
  X,
  Lock,
  PhoneCall,
  Eye,
  AlertTriangle,
  GitMerge,
  ListFilter,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import FollowupStrip from './followups/FollowupStrip';
import { getDueBucket } from '@/lib/sales/followups/schedule';
import { matchContactSearch } from '@/lib/sales/searchUtils';
import { parsePhoneAndExt, normalizeRepName } from '@/lib/sales/phoneService';
import { findDuplicateGroups } from '@/lib/sales/leadDeduplication';

function normalizeCompanyKey(name) {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .replace(/\b(inc|incorporated|ltd|limited|corp|corporation|group|llc|gsc|co)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export const SECTORS = [
  { key: 'post_construction', label: 'Post-Construction', shortLabel: 'Construction', color: 'blue', description: 'General Contractors, Builders, Developers, Site Supers' },
  { key: 'restaurants', label: 'Restaurants & Bars', shortLabel: 'Restaurants', color: 'rose', description: 'Restaurants, Multi-Unit Restaurant Franchises, Bars & Dining Groups' },
  { key: 'property_management', label: 'Property Management', shortLabel: 'Property Mgmt', color: 'emerald', description: 'Multi-Family, Condos, HOA, Commercial Landlords' },
  { key: 'franchise_owners', label: 'Franchise Owners', shortLabel: 'Franchise', color: 'amber', description: 'Non-Restaurant Franchise Owners, Multi-Unit Store Operators' },
  { key: 'commercial_office', label: 'Commercial Offices', shortLabel: 'Corporate', color: 'indigo', description: 'Corporate HQ, Business Centers, Office Parks' },
  { key: 'industrial_warehouse', label: 'Industrial & Warehouses', shortLabel: 'Industrial', color: 'slate', description: 'Manufacturing, Warehouses, Logistics Hubs' },
  { key: 'medical_healthcare', label: 'Medical & Healthcare', shortLabel: 'Healthcare', color: 'cyan', description: 'Medical Clinics, Dental Offices, Surgical Centers' },
  { key: 'retail_hospitality', label: 'Retail & Hospitality', shortLabel: 'Retail / Hotels', color: 'purple', description: 'Hotels, Showrooms, Fitness Clubs, Retail Storefronts' },
];

export const STAGES = [
  { key: 'new', label: 'New Leads', shortLabel: 'New', color: '#64748b', bg: 'bg-slate-900/60', border: 'border-slate-800' },
  { key: 'no_answer', label: 'No Answer', shortLabel: 'No Answer', color: '#f59e0b', bg: 'bg-amber-950/20', border: 'border-amber-900/40' },
  { key: 'contacted', label: 'Contacted / In Progress', shortLabel: 'In Progress', color: '#3b82f6', bg: 'bg-blue-950/20', border: 'border-blue-950/40' },
  { key: 'info_sent', label: 'Info Sent', shortLabel: 'Info Sent', color: '#38bdf8', bg: 'bg-sky-950/20', border: 'border-sky-900/40' },
  { key: 'walkthrough_booked', label: 'Walkthrough Booked', shortLabel: 'Booked', color: '#8b5cf6', bg: 'bg-purple-950/20', border: 'border-purple-950/40' },
  { key: 'quoted', label: 'Quote Sent', shortLabel: 'Quoted', color: '#06b6d4', bg: 'bg-cyan-950/20', border: 'border-cyan-950/40' },
  { key: 'won', label: 'Contract Won', shortLabel: 'Won', color: '#10b981', bg: 'bg-emerald-950/20', border: 'border-emerald-950/40' },
  { key: 'lost', label: 'Lost / Follow Up', shortLabel: 'Lost', color: '#ef4444', bg: 'bg-rose-950/20', border: 'border-rose-950/40' }
];

export const FOLLOWUP_STAGES = [
  { key: 'overdue', label: 'Overdue', shortLabel: 'Overdue', color: '#ef4444', bg: 'bg-rose-950/20', border: 'border-rose-950/40' },
  { key: 'due_today', label: 'Due today', shortLabel: 'Due today', color: '#3b82f6', bg: 'bg-blue-950/20', border: 'border-blue-950/40' },
  { key: 'upcoming', label: 'Upcoming', shortLabel: 'Upcoming', color: '#8b5cf6', bg: 'bg-purple-950/20', border: 'border-purple-950/40' },
  { key: 'later', label: 'Later', shortLabel: 'Later', color: '#64748b', bg: 'bg-slate-900/60', border: 'border-slate-800' },
  { key: 'needs_attention', label: 'Needs attention', shortLabel: 'Needs attn', color: '#f59e0b', bg: 'bg-amber-950/20', border: 'border-amber-950/40' }
];

function formatDateRelative(dateStr) {
  if (!dateStr) return 'Never';
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 2) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export default function SalesKanbanBoard({
  contacts = [],
  onUpdateStatus,
  onUpdateSector,
  onOneClickOutcome,
  onOpenDossier,
  onOpenWalkthrough,
  onDeleteLead,
  onOpenImporter,
  onOpenAddLead,
  onOpenDuplicates,
  user,
  activeRepName = 'Sales Rep',
  activeLocks = {},
  onlineReps = [],
  realtimeConnected = false,
  isMyLock,
  onClaimLock,
  onReleaseLock,
  // Followup props
  followupsByLeadId = {},
  followupMeta = null,
  followupAuthError = false,
  onRefreshFollowups,
  onOpenFollowupSettings,
  onOpenReplyModal,
  onOpenOutOfOfficeModal,
  onOpenVisitResultModal,
  onOpenJobResultModal,
  onOpenCallbackModal,
  onOpenQuoteDetailsModal,
  onStartCall,
}) {
  const [boardView, setBoardView] = useState(() => {
    try {
      return localStorage.getItem('sob_sales_board_view') || 'pipeline';
    } catch {
      return 'pipeline';
    }
  });

  const [repFilter, setRepFilter] = useState(() => {
    try {
      return localStorage.getItem('sob_sales_followups_rep') || 'mine';
    } catch {
      return 'mine';
    }
  });

  const handleViewChange = (v) => {
    setBoardView(v);
    try {
      localStorage.setItem('sob_sales_board_view', v);
    } catch {}
  };

  const handleRepFilterChange = (r) => {
    setRepFilter(r);
    try {
      localStorage.setItem('sob_sales_followups_rep', r);
    } catch {}
  };

  const [activeSectorFilter, setActiveSectorFilter] = useState('all');
  const [isSectorDropdownOpen, setIsSectorDropdownOpen] = useState(false);
  const sectorDropdownRef = useRef(null);
  const [noAnswerFilter, setNoAnswerFilter] = useState('default');
  const [isNoAnswerMenuOpen, setIsNoAnswerMenuOpen] = useState(false);
  const noAnswerMenuRef = useRef(null);
  const [colTouchFilter, setColTouchFilter] = useState({ contacted: 'team', info_sent: 'team' });
  const [openTouchMenuCol, setOpenTouchMenuCol] = useState(null);
  const touchMenuRefs = useRef({});
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedContactId, setDraggedContactId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [copiedNameId, setCopiedNameId] = useState(null);
  const [openSectorMenuId, setOpenSectorMenuId] = useState(null);
  const [overrideConfirmId, setOverrideConfirmId] = useState(null);

  const getLeadFollowupBucket = (contact, followupData) => {
    if (!followupData) return null;
    const openEnrs = (followupData.enrollments || []).filter(e => ['active', 'held', 'paused'].includes(e.status));
    const nextTask = followupData.nextTask;
    const flags = followupData.flags || {};

    const hasHeld = openEnrs.some(e => e.status === 'held');
    const hasPaused = openEnrs.some(e => e.status === 'paused');
    const hasBounced = Boolean(flags.bounced_email || flags.bounced_at);
    const hasNeedsEmail = Boolean(flags.needs_email_since && !flags.email_opt_out_at);
    const hasOpenedUnsent = nextTask?.kind === 'email' && Boolean(nextTask.opened_at);

    if (hasHeld || hasPaused || hasBounced || hasNeedsEmail || hasOpenedUnsent) {
      return 'needs_attention';
    }

    if (nextTask) {
      try {
        return getDueBucket(nextTask);
      } catch {
        return 'later';
      }
    }

    return null;
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (sectorDropdownRef.current && !sectorDropdownRef.current.contains(event.target)) {
        setIsSectorDropdownOpen(false);
      }
      if (noAnswerMenuRef.current && !noAnswerMenuRef.current.contains(event.target)) {
        setIsNoAnswerMenuOpen(false);
      }
      if (openTouchMenuCol) {
        const refEl = touchMenuRefs.current[openTouchMenuCol];
        if (refEl && !refEl.contains(event.target)) {
          setOpenTouchMenuCol(null);
        }
      }
    }
    if (isSectorDropdownOpen || isNoAnswerMenuOpen || openTouchMenuCol) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isSectorDropdownOpen, isNoAnswerMenuOpen, openTouchMenuCol]);

  // Dynamically resolve sectors: combine predefined SECTORS with any new sectors present in loaded contacts
  const allAvailableSectors = useMemo(() => {
    const list = [...SECTORS];
    const existingKeys = new Set(SECTORS.map(s => s.key));

    contacts.forEach(c => {
      const sKey = c.sector;
      if (sKey && !existingKeys.has(sKey)) {
        existingKeys.add(sKey);
        // Format friendly label from snake_case or slug
        const friendlyLabel = sKey
          .split('_')
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        list.push({
          key: sKey,
          label: friendlyLabel,
          shortLabel: friendlyLabel.length > 14 ? `${friendlyLabel.slice(0, 12)}…` : friendlyLabel,
          color: 'blue',
          description: `Custom sector for ${friendlyLabel}`
        });
      }
    });

    return list;
  }, [contacts]);

  const currentSectorMeta = useMemo(() => {
    if (activeSectorFilter === 'all') return null;
    return allAvailableSectors.find(s => s.key === activeSectorFilter) || null;
  }, [activeSectorFilter, allAvailableSectors]);

  // Horizontal Navigation & Scroll State
  const boardRef = useRef(null);
  const columnRefs = useRef({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScrollability = () => {
    if (!boardRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = boardRef.current;
    setCanScrollLeft(scrollLeft > 15);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 15);
  };

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    checkScrollability();
    el.addEventListener('scroll', checkScrollability, { passive: true });
    window.addEventListener('resize', checkScrollability);
    return () => {
      el.removeEventListener('scroll', checkScrollability);
      window.removeEventListener('resize', checkScrollability);
    };
  }, [contacts.length]);

  const scrollBoard = (direction) => {
    if (!boardRef.current) return;
    const offset = direction === 'left' ? -400 : 400;
    boardRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const scrollToStage = (stageKey) => {
    const targetEl = columnRefs.current[stageKey];
    if (targetEl && boardRef.current) {
      targetEl.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  const handleBoardWheel = (e) => {
    // If the wheel event originated inside any column or its card list,
    // NEVER convert vertical wheel scrolling into horizontal board scrolling!
    // Column scrolling must stay purely vertical and cleanly stop at column boundaries.
    if (e.target.closest('.column-card-list') || e.target.closest('.kanban-column')) {
      return;
    }

    // Only translate vertical wheel to horizontal if cursor is over empty board gutters/padding
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (boardRef.current) {
        boardRef.current.scrollLeft += e.deltaY;
      }
    }
  };

  // Copy contact name helper
  const handleCopyName = (e, contactId, name) => {
    e.stopPropagation();
    if (!name) return;
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(name).catch(() => {
          fallbackCopyText(name);
        });
      } else {
        fallbackCopyText(name);
      }
    } catch {
      fallbackCopyText(name);
    }
    setCopiedNameId(contactId);
    setTimeout(() => setCopiedNameId(null), 1500);
  };

  // Map of companyKey -> active lock by ANOTHER rep (to prevent calling the same company switchboard simultaneously)
  const companyLocksByOther = useMemo(() => {
    const map = {};
    const now = Date.now();
    Object.values(activeLocks || {}).forEach(lk => {
      if (!lk || !lk.expires_at || new Date(lk.expires_at).getTime() <= now) return;
      const ownedByMe = isMyLock ? isMyLock(lk) : false;
      if (ownedByMe) return;
      const compKey = normalizeCompanyKey(lk.company_name);
      if (compKey && compKey !== 'commercialprospect' && compKey !== 'unknowncompany') {
        if (!map[compKey] || lk.reason === 'dialing') {
          map[compKey] = lk;
        }
      }
    });
    return map;
  }, [activeLocks, isMyLock]);

  const activeOtherLocksCount = useMemo(() => {
    const now = Date.now();
    return Object.values(activeLocks || {}).filter(lk => {
      if (!lk || !lk.expires_at || new Date(lk.expires_at).getTime() <= now) return false;
      return !(isMyLock ? isMyLock(lk) : false);
    }).length;
  }, [activeLocks, isMyLock]);

  // Copy phone number helper with Rep Collision Guard & Auto-Lock
  const handleCopyPhone = (e, contact, phone) => {
    e.stopPropagation();
    if (!phone || !contact) return;

    const contactId = contact.id;
    const idStr = String(contactId);
    const existingLock = activeLocks?.[idStr];
    const isLockedByOther =
      existingLock &&
      existingLock.expires_at &&
      new Date(existingLock.expires_at).getTime() > Date.now() &&
      !(isMyLock ? isMyLock(existingLock) : false);

    // If another rep is currently dialing/viewing this lead, require a deliberate 2nd click to override
    if (isLockedByOther && overrideConfirmId !== contactId) {
      const otherRep = normalizeRepName(existingLock.rep_name || 'Another rep');
      const actionVerb = existingLock.reason === 'dialing' ? 'is actively dialing' : 'has the dossier open for';
      toast.warning(`Collision Guard: ${otherRep} ${actionVerb} ${contact.name || 'this lead'}!`, {
        description: 'Click the phone box again within 4 seconds if you still want to copy and override their lock.',
      });
      setOverrideConfirmId(contactId);
      setTimeout(() => {
        setOverrideConfirmId(prev => (prev === contactId ? null : prev));
      }, 4000);
      return;
    }

    setOverrideConfirmId(null);

    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(phone).catch(() => {
          fallbackCopyText(phone);
        });
      } else {
        fallbackCopyText(phone);
      }
    } catch {
      fallbackCopyText(phone);
    }

    // Claim a 5-minute 'dialing' lock and broadcast to all reps in real time
    if (onClaimLock) {
      onClaimLock(contact, 'dialing');
    }

    setCopiedId(contactId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const fallbackCopyText = (text) => {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    } catch {}
  };

  // Filter contacts by search query and active sector filter
  const filteredContacts = useMemo(() => {
    return contacts.filter(c => {
      // Expanded search matching
      if (searchQuery.trim() && !matchContactSearch(c, searchQuery)) {
        return false;
      }

      // Filter by sector tab
      if (activeSectorFilter !== 'all') {
        const contactSector = c.sector || 'post_construction';
        if (contactSector !== activeSectorFilter) return false;
      }

      return true;
    });
  }, [contacts, searchQuery, activeSectorFilter]);

  // Sector Counts
  const sectorCounts = useMemo(() => {
    const counts = { all: contacts.length };
    allAvailableSectors.forEach(s => {
      counts[s.key] = contacts.filter(c => (c.sector || 'post_construction') === s.key).length;
    });
    return counts;
  }, [contacts, allAvailableSectors]);

  const dueTodayCount = useMemo(() => {
    if (followupMeta?.bucketCounts) {
      return repFilter === 'mine'
        ? followupMeta.bucketCounts.mine?.due_today ?? 0
        : followupMeta.bucketCounts.all?.due_today ?? 0;
    }
    return contacts.filter(c => {
      const fData = followupsByLeadId?.[c.id];
      return fData?.nextTask && getLeadFollowupBucket(c, fData) === 'due_today';
    }).length;
  }, [followupMeta, repFilter, contacts, followupsByLeadId]);

  const duplicateGroupsCount = useMemo(() => {
    try {
      return findDuplicateGroups(contacts || []).length;
    } catch {
      return 0;
    }
  }, [contacts]);

  // Drag-and-drop handlers
  const handleDragStart = (e, contactId) => {
    if (boardView === 'followups') return;
    const existingLock = activeLocks?.[String(contactId)];
    const isLockedByOther =
      existingLock &&
      existingLock.expires_at &&
      new Date(existingLock.expires_at).getTime() > Date.now() &&
      !(isMyLock ? isMyLock(existingLock) : false);

    if (isLockedByOther) {
      e.preventDefault();
      const otherRep = normalizeRepName(existingLock.rep_name || 'Another rep');
      toast.warning(`Locked by ${otherRep}`, {
        description: `${otherRep} is currently dialing/working this lead.`,
      });
      return;
    }
    setDraggedContactId(contactId);
    e.dataTransfer.setData('text/plain', contactId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, colKey) => {
    if (boardView === 'followups') return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colKey) {
      setDragOverColumn(colKey);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e, targetColKey) => {
    if (boardView === 'followups') return;
    e.preventDefault();
    setDragOverColumn(null);
    const contactId = e.dataTransfer.getData('text/plain') || draggedContactId;
    if (!contactId) return;

    if (onUpdateStatus) {
      onUpdateStatus(contactId, targetColKey);
    }
    setDraggedContactId(null);
  };

  const activeStages = boardView === 'followups' ? FOLLOWUP_STAGES : STAGES;

  const getSittingTimestamp = (contact) => {
    const raw = contact?.last_contacted_at || contact?.updated_at || contact?.created_at;
    if (!raw) return 0;
    const ts = new Date(raw).getTime();
    return Number.isNaN(ts) ? 0 : ts;
  };

  const getSittingDays = (contact) => {
    const ts = getSittingTimestamp(contact);
    if (!ts) return Infinity;
    return (Date.now() - ts) / (1000 * 60 * 60 * 24);
  };

  const NO_ANSWER_FILTER_OPTIONS = [
    { key: 'default', label: 'Default order', shortLabel: 'All' },
    { key: 'oldest_first', label: 'Oldest sitting first', shortLabel: 'Oldest first' },
    { key: 'sitting_3d', label: 'Sitting 3+ days', shortLabel: '3+ days' },
    { key: 'sitting_7d', label: 'Sitting 7+ days', shortLabel: '7+ days' },
    { key: 'sitting_14d', label: 'Sitting 14+ days', shortLabel: '14+ days' },
  ];

  const TOUCH_FILTER_OPTIONS = [
    { key: 'team', label: 'Team', shortLabel: 'Team', icon: Users },
    { key: 'me', label: 'Me', shortLabel: 'Me', icon: User },
  ];

  const isLeadLastTouchedByMe = (contact) => {
    const myNormName = normalizeRepName(activeRepName || user?.full_name || '').toLowerCase();
    const myFirstName = myNormName.split(' ')[0];
    const myUserId = user?.id ? String(user.id) : null;

    // 1. Check most recent direct call log or contact.last_rep_name
    const lastCall = contact?.call_logs?.[0];
    const rawLastRep = lastCall?.rep_name || contact?.last_rep_name || contact?.rep_name || null;

    if (rawLastRep) {
      const touchNormName = normalizeRepName(rawLastRep).toLowerCase();
      if (myNormName && touchNormName === myNormName) return true;
      if (myFirstName && myFirstName.length > 2 && touchNormName.split(' ')[0] === myFirstName) return true;
      if (myUserId && lastCall?.rep_id && String(lastCall.rep_id) === myUserId) return true;
      return false;
    }

    // 2. Fallback to follow-up task / enrollment owner or lead assignment if no call log rep name exists
    if (myUserId) {
      const fData = followupsByLeadId?.[contact?.id];
      if (fData?.nextTask?.assigned_rep_id && String(fData.nextTask.assigned_rep_id) === myUserId) return true;
      if (fData?.enrollments?.some(e => e.owner_rep_id && String(e.owner_rep_id) === myUserId)) return true;
      if (contact?.assigned_to && String(contact.assigned_to) === myUserId) return true;
    }

    return false;
  };

  const getColLeads = (colKey) => {
    if (boardView === 'followups') {
      return filteredContacts.filter(c => {
        const fData = followupsByLeadId?.[c.id];
        if (!fData) return false;
        if (repFilter === 'mine' && user?.id) {
          const isMine = fData.nextTask?.assigned_rep_id === user.id ||
            (!fData.nextTask && fData.enrollments?.some(e => e.owner_rep_id === user.id)) ||
            c.assigned_to === user.id;
          if (!isMine) return false;
        }
        return getLeadFollowupBucket(c, fData) === colKey;
      }).sort((a, b) => {
        const tA = followupsByLeadId?.[a.id]?.nextTask?.due_at;
        const tB = followupsByLeadId?.[b.id]?.nextTask?.due_at;
        if (!tA && !tB) return 0;
        if (!tA) return 1;
        if (!tB) return -1;
        return new Date(tA).getTime() - new Date(tB).getTime();
      });
    }

    const baseLeads = filteredContacts.filter(c => {
      const s = (c.status || 'new').toLowerCase();
      if (colKey === 'no_answer') return s === 'no_answer' || s === 'no_answers' || s === 'unreachable' || s === 'voicemail' || s === 'left_voicemail';
      if (colKey === 'contacted') return s === 'contacted' || s === 'convo';
      return s === colKey;
    });

    if (colKey === 'no_answer' && noAnswerFilter !== 'default') {
      let result = [...baseLeads];
      if (noAnswerFilter === 'sitting_3d') {
        result = result.filter(c => getSittingDays(c) >= 3);
      } else if (noAnswerFilter === 'sitting_7d') {
        result = result.filter(c => getSittingDays(c) >= 7);
      } else if (noAnswerFilter === 'sitting_14d') {
        result = result.filter(c => getSittingDays(c) >= 14);
      }
      result.sort((a, b) => getSittingTimestamp(a) - getSittingTimestamp(b));
      return result;
    }

    if ((colKey === 'contacted' || colKey === 'info_sent') && colTouchFilter[colKey] === 'me') {
      return baseLeads.filter(c => isLeadLastTouchedByMe(c));
    }

    return baseLeads;
  };

  return (
    <div className="space-y-5">
      {/* CONTROLS HEADER */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Left: Search Bar & Sector Dropdown Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-2xl">
            {/* Search bar */}
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 transition"
                placeholder="Search name, company, title, phone, email, notes, city, sector..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded-md transition"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Sector Dropdown Filter */}
            <div className="relative shrink-0" ref={sectorDropdownRef}>
              <button
                type="button"
                onClick={() => setIsSectorDropdownOpen(prev => !prev)}
                className={`w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between sm:justify-start gap-2 border shadow-sm ${
                  activeSectorFilter !== 'all'
                    ? 'bg-blue-600/20 text-blue-200 border-blue-500/60 hover:bg-blue-600/30'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white hover:border-slate-700'
                }`}
                title="Filter by Industry Sector"
              >
                <div className="flex items-center gap-2 truncate">
                  <Building2 size={13} className={activeSectorFilter !== 'all' ? 'text-blue-400' : 'text-slate-400'} />
                  <span className="font-semibold text-slate-400">Sector:</span>
                  <span className="text-white font-bold truncate max-w-[150px]">
                    {currentSectorMeta?.label || 'All Sectors'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-blue-950/80 text-blue-300 border border-blue-800/60">
                    {activeSectorFilter === 'all' ? (sectorCounts.all || 0) : (sectorCounts[activeSectorFilter] || 0)}
                  </span>
                </div>
                <ChevronDown
                  size={13}
                  className={`text-slate-400 transition-transform duration-200 shrink-0 ml-1 ${
                    isSectorDropdownOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {/* Sector Dropdown Menu */}
              {isSectorDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-72 rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-800/80 mb-1">
                    <span>Filter By Sector</span>
                    <span className="font-mono text-slate-400">{contacts.length} total</span>
                  </div>

                  <div className="space-y-0.5 max-h-72 overflow-y-auto no-scrollbar">
                    {/* All Sectors Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSectorFilter('all');
                        setIsSectorDropdownOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                        activeSectorFilter === 'all'
                          ? 'bg-blue-600 text-white font-bold shadow-sm'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Layers size={13} className={activeSectorFilter === 'all' ? 'text-white' : 'text-slate-400'} />
                        <span>All Sectors</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          activeSectorFilter === 'all' ? 'bg-blue-700 text-blue-100' : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}>
                          {sectorCounts.all || 0}
                        </span>
                        {activeSectorFilter === 'all' && <Check size={13} />}
                      </div>
                    </button>

                    {/* Individual Sectors */}
                    {allAvailableSectors.map(sec => {
                      const count = sectorCounts[sec.key] || 0;
                      const isSelected = activeSectorFilter === sec.key;
                      return (
                        <button
                          key={sec.key}
                          type="button"
                          onClick={() => {
                            setActiveSectorFilter(sec.key);
                            setIsSectorDropdownOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                            isSelected
                              ? 'bg-blue-600 text-white font-bold shadow-sm'
                              : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-2">
                              <Building2 size={13} className={isSelected ? 'text-white' : 'text-blue-400'} />
                              <span className="truncate">{sec.label}</span>
                            </div>
                            {sec.description && (
                              <div className={`text-[10px] truncate pl-5 font-normal ${
                                isSelected ? 'text-blue-100/80' : 'text-slate-400'
                              }`}>
                                {sec.description}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-blue-700 text-blue-100' : 'bg-slate-900 text-slate-400 border border-slate-800'
                            }`}>
                              {count}
                            </span>
                            {isSelected && <Check size={13} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* View Toggles & Metrics */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400 font-mono shrink-0 justify-end">
            {/* View Selector: Pipeline | Follow-ups */}
            <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => handleViewChange('pipeline')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  boardView === 'pipeline'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Pipeline
              </button>
              <button
                type="button"
                onClick={() => handleViewChange('followups')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  boardView === 'followups'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Follow-ups</span>
              </button>
            </div>

            {/* In Follow-ups view: Mine | All reps & Due today chip & Settings */}
            {boardView === 'followups' && (
              <>
                <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleRepFilterChange('mine')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      repFilter === 'mine' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Mine
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRepFilterChange('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      repFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    All reps
                  </button>
                </div>

                <span className="px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold bg-blue-950/80 text-blue-300 border border-blue-800/80">
                  Due today: {dueTodayCount}
                </span>

                {onOpenFollowupSettings && (
                  <button
                    type="button"
                    onClick={onOpenFollowupSettings}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer"
                    title="Follow-up settings"
                  >
                    <Settings size={14} />
                  </button>
                )}
              </>
            )}

            {/* Live Collision Guard & Online Reps Status Pill */}
            <div
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-sans font-bold flex items-center gap-1.5 border ${
                activeOtherLocksCount > 0
                  ? 'bg-amber-950/70 text-amber-300 border-amber-700/70'
                  : 'bg-slate-950 text-slate-300 border-slate-800'
              }`}
              title={
                onlineReps.length > 0
                  ? `Active reps on board: ${Array.from(new Set(onlineReps.map(r => r.rep_name))).join(', ')}`
                  : 'Live Collision Protection Active — copying a phone number locks the card for 5m'
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeOtherLocksCount > 0
                    ? 'bg-amber-400 animate-ping'
                    : realtimeConnected
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-blue-400'
                }`}
              />
              {activeOtherLocksCount > 0 ? (
                <span>
                  {activeOtherLocksCount} {activeOtherLocksCount === 1 ? 'lead' : 'leads'} being dialed
                </span>
              ) : (
                <span>
                  Live Guard{onlineReps.length > 1 ? ` (${onlineReps.length} reps)` : ''}
                </span>
              )}
            </div>

            <div className="text-xs text-slate-400">
              <span className="text-white font-bold text-sm">{filteredContacts.length}</span> leads shown
            </div>

            {onOpenAddLead && (
              <button
                type="button"
                onClick={() => onOpenAddLead('new')}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-sans text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Add a single lead to pipeline"
              >
                <Plus size={14} />
                <span>Add Lead</span>
              </button>
            )}

            {onOpenImporter && (
              <button
                type="button"
                onClick={onOpenImporter}
                className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-sans text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Batch import leads from CSV, XLSX, or TSV"
              >
                <Upload size={13} />
                <span>Import Leads</span>
              </button>
            )}

            {onOpenDuplicates && (
              <button
                type="button"
                onClick={onOpenDuplicates}
                className={`px-3 py-1.5 rounded-xl font-sans text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer border ${
                  duplicateGroupsCount > 0
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border-amber-500/50'
                    : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700/80'
                }`}
                title="Scan and merge duplicate leads"
              >
                <GitMerge size={13} className={duplicateGroupsCount > 0 ? 'text-amber-400' : 'text-cyan-400'} />
                <span>Duplicates</span>
                {duplicateGroupsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-500/30 text-amber-200 border border-amber-400/40">
                    {duplicateGroupsCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* EMPTY PIPELINE STATE (When 0 leads exist) */}
      {contacts.length === 0 && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-blue-950/80 border border-blue-800/80 flex items-center justify-center text-blue-400">
            <Upload size={24} />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-base font-bold text-white">Lead Pipeline Ready</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Add a new lead manually or upload your CSV or Excel list to populate your cold calling and sector pipeline.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {onOpenAddLead && (
              <button
                type="button"
                onClick={() => onOpenAddLead('new')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 transition shadow-lg shadow-blue-950/40 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Single Lead</span>
              </button>
            )}
            {onOpenImporter && (
              <button
                type="button"
                onClick={onOpenImporter}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-2 transition cursor-pointer"
              >
                <Upload size={14} />
                <span>Import Leads</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE JUMP STRIP & SIDEWAYS SCROLL NAVIGATION BAR */}
      {contacts.length > 0 && (
        <div className="flex items-center justify-between gap-3 bg-slate-900/80 border border-slate-800/80 px-3.5 py-2 rounded-xl shadow-xs">
          {/* Quick Stage Jump Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1 hidden sm:inline">
              Jump:
            </span>
            {activeStages.map(stage => {
              const count = getColLeads(stage.key).length;

              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => scrollToStage(stage.key)}
                  className="px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800/80 hover:border-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition group cursor-pointer"
                  title={`Jump to ${stage.label}`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 group-hover:scale-125 transition-transform"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="text-slate-300 group-hover:text-white truncate text-[11px]">
                    {stage.shortLabel || stage.label}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-900 px-1 rounded">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Left & Right Column Scroll Arrows */}
          <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-slate-800/80">
            <button
              type="button"
              onClick={() => scrollBoard('left')}
              disabled={!canScrollLeft}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                canScrollLeft
                  ? 'bg-blue-950/80 border-blue-800/80 text-blue-300 hover:bg-blue-900 hover:text-white shadow-sm'
                  : 'bg-slate-950/40 border-slate-800/50 text-slate-600 cursor-not-allowed'
              }`}
              title="Scroll board left"
            >
              <ChevronLeft size={15} />
              <span className="text-[11px] hidden sm:inline">Left</span>
            </button>
            <button
              type="button"
              onClick={() => scrollBoard('right')}
              disabled={!canScrollRight}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                canScrollRight
                  ? 'bg-blue-950/80 border-blue-800/80 text-blue-300 hover:bg-blue-900 hover:text-white shadow-sm'
                  : 'bg-slate-950/40 border-slate-800/50 text-slate-600 cursor-not-allowed'
              }`}
              title="Scroll board right"
            >
              <span className="text-[11px] hidden sm:inline">Right</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* KANBAN BOARD: HORIZONTAL SCROLLABLE COLUMNS WITH FLOATING CONTROLS */}
      {contacts.length > 0 && (
        <div className="relative group/kanban">
          {/* Floating Left Arrow */}
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollBoard('left')}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-slate-950/90 border border-blue-500/70 shadow-2xl flex items-center justify-center text-blue-300 hover:text-white hover:bg-blue-600 hover:border-blue-400 transition-all transform hover:scale-110 active:scale-95 backdrop-blur-md cursor-pointer"
              title="Scroll left"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Floating Right Arrow */}
          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollBoard('right')}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-slate-950/90 border border-blue-500/70 shadow-2xl flex items-center justify-center text-blue-300 hover:text-white hover:bg-blue-600 hover:border-blue-400 transition-all transform hover:scale-110 active:scale-95 backdrop-blur-md cursor-pointer"
              title="Scroll right"
            >
              <ChevronRight size={20} />
            </button>
          )}

          <div
            ref={boardRef}
            onWheel={handleBoardWheel}
            className="flex gap-5 overflow-x-auto pb-6 pt-2 items-start min-h-[550px] kanban-horizontal-scroll"
          >
            {activeStages.map(col => {
              const colKey = col.key;
              const colLeads = getColLeads(colKey);
              const isDragTarget = dragOverColumn === colKey;

              return (
                <div
                  key={colKey}
                  ref={el => { columnRefs.current[colKey] = el; }}
                  onDragOver={e => handleDragOver(e, colKey)}
                  onDragLeave={handleDragLeave}
                  onDrop={e => handleDrop(e, colKey)}
                  className={`kanban-column w-[360px] shrink-0 rounded-2xl flex flex-col transition border ${
                    isDragTarget
                      ? 'border-blue-500 bg-blue-950/30 shadow-lg shadow-blue-500/10'
                      : 'border-slate-800/80 bg-slate-950/70'
                  }`}
                >
                  {/* Column Header */}
                  <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: col.color || '#3b82f6' }}
                      />
                      <span className="text-xs font-black uppercase tracking-wider text-slate-200 truncate">
                        {col.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-900 border border-slate-800 text-slate-300 shrink-0">
                        {colLeads.length}
                      </span>
                      {colKey === 'no_answer' && boardView === 'pipeline' && noAnswerFilter !== 'default' && (
                        <button
                          type="button"
                          onClick={() => setNoAnswerFilter('default')}
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25 flex items-center gap-1 transition cursor-pointer shrink-0"
                          title="Clear stale leads filter"
                        >
                          <span>{NO_ANSWER_FILTER_OPTIONS.find(o => o.key === noAnswerFilter)?.shortLabel}</span>
                          <X size={10} />
                        </button>
                      )}
                      {(colKey === 'contacted' || colKey === 'info_sent') && boardView === 'pipeline' && colTouchFilter[colKey] === 'me' && (
                        <button
                          type="button"
                          onClick={() => setColTouchFilter(prev => ({ ...prev, [colKey]: 'team' }))}
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/40 hover:bg-blue-500/25 flex items-center gap-1 transition cursor-pointer shrink-0"
                          title="Reset to Team view"
                        >
                          <span>Me</span>
                          <X size={10} />
                        </button>
                      )}
                    </div>

                    {onOpenAddLead && boardView === 'pipeline' && colKey === 'new' && (
                      <button
                        type="button"
                        onClick={() => onOpenAddLead(colKey)}
                        className="p-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer shrink-0"
                        title={`Add lead directly to ${col.label}`}
                      >
                        <Plus size={13} />
                      </button>
                    )}

                    {boardView === 'pipeline' && colKey === 'no_answer' && (
                      <div className="relative shrink-0" ref={noAnswerMenuRef}>
                        <button
                          type="button"
                          onClick={() => setIsNoAnswerMenuOpen(prev => !prev)}
                          className={`p-1 rounded-lg border transition cursor-pointer ${
                            noAnswerFilter !== 'default' || isNoAnswerMenuOpen
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30'
                              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
                          }`}
                          title="Sort or filter stale No Answer leads"
                        >
                          <ListFilter size={13} />
                        </button>

                        {isNoAnswerMenuOpen && (
                          <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-slate-950 border border-slate-800 shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                            <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800/80 mb-1">
                              <Clock size={11} className="text-amber-400" />
                              <span>Sitting Time Filter</span>
                            </div>
                            {NO_ANSWER_FILTER_OPTIONS.map(opt => {
                              const isSelected = noAnswerFilter === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => {
                                    setNoAnswerFilter(opt.key);
                                    setIsNoAnswerMenuOpen(false);
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                                    isSelected
                                      ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 font-bold'
                                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {isSelected && <Check size={12} className="text-amber-400 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {boardView === 'pipeline' && (colKey === 'contacted' || colKey === 'info_sent') && (
                      <div
                        className="relative shrink-0"
                        ref={el => { touchMenuRefs.current[colKey] = el; }}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenTouchMenuCol(prev => (prev === colKey ? null : colKey))}
                          className={`p-1 rounded-lg border transition cursor-pointer ${
                            colTouchFilter[colKey] === 'me' || openTouchMenuCol === colKey
                              ? 'bg-blue-500/20 text-blue-300 border-blue-500/50 hover:bg-blue-500/30'
                              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
                          }`}
                          title={`Filter ${col.label} by last touched rep (Team / Me)`}
                        >
                          <ListFilter size={13} />
                        </button>

                        {openTouchMenuCol === colKey && (
                          <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-slate-950 border border-slate-800 shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                            <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800/80 mb-1">
                              <Users size={11} className="text-blue-400" />
                              <span>Last Touched By</span>
                            </div>
                            {TOUCH_FILTER_OPTIONS.map(opt => {
                              const isSelected = (colTouchFilter[colKey] || 'team') === opt.key;
                              const OptIcon = opt.icon;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => {
                                    setColTouchFilter(prev => ({ ...prev, [colKey]: opt.key }));
                                    setOpenTouchMenuCol(null);
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                                    isSelected
                                      ? 'bg-blue-500/20 text-blue-200 border border-blue-500/40 font-bold'
                                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <OptIcon size={12} className={isSelected ? 'text-blue-400' : 'text-slate-400'} />
                                    <span>{opt.label}</span>
                                  </span>
                                  {isSelected && <Check size={12} className="text-blue-400 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Column Card List - Generous spacing to eliminate clumping */}
                  <div className="p-3 space-y-4 max-h-[660px] overflow-y-auto no-scrollbar scrollbar-none column-card-list">
                  {colLeads.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800/80 rounded-xl">
                      {boardView === 'followups' ? 'Nothing here' : 'No leads in this stage'}
                    </div>
                  ) : (
                    colLeads.map(contact => {
                      const sectorMeta = allAvailableSectors.find(s => s.key === contact.sector) || allAvailableSectors[0];
                      const hasDials = (contact.times_contacted || 0) > 0;
                      const idStr = String(contact.id);
                      const directLock = activeLocks?.[idStr];
                      const hasValidDirectLock =
                        directLock && directLock.expires_at && new Date(directLock.expires_at).getTime() > Date.now();
                      const isLockedByMe = hasValidDirectLock && (isMyLock ? isMyLock(directLock) : false);
                      const isLockedByOther = hasValidDirectLock && !isLockedByMe;

                      // Check if another rep is currently dialing a colleague at the SAME company
                      const compKey = normalizeCompanyKey(contact.company);
                      const companyLock =
                        !isLockedByOther && compKey ? companyLocksByOther[compKey] : null;
                      const hasCompanyCollision =
                        Boolean(companyLock) && String(companyLock.lead_id) !== idStr;

                      return (
                        <div
                          key={contact.id}
                          draggable={boardView === 'pipeline' && !isLockedByOther}
                          onDragStart={e => handleDragStart(e, contact.id)}
                          onDoubleClick={() => onOpenDossier && onOpenDossier(contact)}
                          className={`p-4 rounded-xl transition-all duration-150 space-y-3.5 group select-none border ${
                            isLockedByOther
                              ? 'bg-amber-950/20 border-amber-500/70 shadow-md shadow-amber-950/30 opacity-90'
                              : isLockedByMe
                              ? 'bg-[#021d38] border-emerald-500/60 shadow-md shadow-emerald-950/20'
                              : hasCompanyCollision
                              ? 'bg-[#01162b] border-amber-700/60 hover:border-amber-600/80'
                              : 'bg-[#01162b] border-blue-950/70 hover:border-blue-700/60 hover:bg-[#021d38] shadow-sm hover:shadow-md'
                          } ${
                            boardView === 'pipeline' && !isLockedByOther
                              ? 'cursor-grab active:cursor-grabbing'
                              : 'cursor-default'
                          }`}
                          title="Double-click to open full lead dossier"
                        >
                          {/* ACTIVE COLLISION LOCK BANNER (Another Rep is Dialing / Viewing) */}
                          {isLockedByOther && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-between gap-2 text-[11px] font-bold text-amber-200">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                                {directLock.reason === 'dialing' ? (
                                  <PhoneCall size={12} className="text-amber-300 shrink-0" />
                                ) : (
                                  <Eye size={12} className="text-amber-300 shrink-0" />
                                )}
                                <span className="truncate">
                                  {normalizeRepName(directLock.rep_name)}{' '}
                                  {directLock.reason === 'dialing' ? 'is dialing...' : 'viewing dossier'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10px] font-mono text-amber-300/90">
                                  {formatDateRelative(directLock.locked_at)}
                                </span>
                                {onReleaseLock && (
                                  <button
                                    type="button"
                                    draggable={false}
                                    onMouseDown={e => e.stopPropagation()}
                                    onPointerDown={e => e.stopPropagation()}
                                    onDoubleClick={e => e.stopPropagation()}
                                    onClick={e => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      onReleaseLock(contact.id);
                                    }}
                                    className="relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/90 hover:bg-amber-900 text-amber-200 border border-amber-700/60 transition cursor-pointer shrink-0"
                                    title="Force release lock on this lead"
                                  >
                                    Release ×
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* CURRENT REP'S OWN LOCK BADGE (With 1-Click Release) */}
                          {isLockedByMe && (
                            <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-300">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                                <PhoneCall size={11} className="text-emerald-400 shrink-0" />
                                <span className="truncate">
                                  {directLock.reason === 'dialing' ? 'Dialing Lock Active (You)' : 'Viewing Dossier (You)'}
                                </span>
                              </div>
                              {onReleaseLock && (
                                <button
                                  type="button"
                                  draggable={false}
                                  onMouseDown={e => e.stopPropagation()}
                                  onPointerDown={e => e.stopPropagation()}
                                  onDoubleClick={e => e.stopPropagation()}
                                  onClick={e => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onReleaseLock(contact.id);
                                  }}
                                  className="relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/90 hover:bg-emerald-900 text-emerald-200 border border-emerald-700/60 transition cursor-pointer shrink-0"
                                  title="Release lock on this lead"
                                >
                                  Release ×
                                </button>
                              )}
                            </div>
                          )}

                          {/* SAME-COMPANY DIAL WARNING (Another rep is calling a colleague at this company right now) */}
                          {hasCompanyCollision && (
                            <div className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-700/50 flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-300">
                              <AlertTriangle size={11} className="text-amber-400 shrink-0" />
                              <span className="truncate">
                                {normalizeRepName(companyLock.rep_name)} is {companyLock.reason === 'dialing' ? 'dialing' : 'viewing'}{' '}
                                {companyLock.contact_name || 'a colleague'} at {contact.company}
                              </span>
                            </div>
                          )}

                          {/* Top: Name, Position, Company & City */}
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div
                                onClick={e => handleCopyName(e, contact.id, contact.name)}
                                className="inline-flex items-center gap-1.5 cursor-pointer group/name py-0.5 rounded transition max-w-full"
                                title="Click to copy name"
                              >
                                <span className="font-bold text-[15px] text-white group-hover/name:text-blue-300 transition truncate tracking-tight select-text">
                                  {contact.name || 'Unnamed Contact'}
                                </span>
                                {copiedNameId === contact.id ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-sans font-bold bg-emerald-950/90 px-1.5 py-0.5 rounded border border-emerald-800/80 animate-in fade-in shrink-0">
                                    <Check size={11} /> Copied!
                                  </span>
                                ) : (
                                  <span className="opacity-0 group-hover:opacity-100 group-hover/name:opacity-100 text-slate-400 hover:text-white p-0.5 transition shrink-0" title="Copy name">
                                    <Copy size={11} />
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                                <span className="font-semibold text-slate-300 select-text">{contact.position || 'Project Lead'}</span>
                                <span className="text-slate-600">•</span>
                                <span className="truncate text-slate-400 select-text">{contact.company || 'Commercial Prospect'}</span>
                              </div>
                            </div>

                            {contact.city && (
                              <span className="text-[10px] text-slate-400 font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 shrink-0">
                                {contact.city}
                              </span>
                            )}
                          </div>

                          {/* Middle: Phone Display - Entire Box is 1-Click Copy (With Collision Protection) */}
                          {(() => {
                            const phoneInfo = parsePhoneAndExt(contact.phone, contact.extension);
                            const isAwaitingOverride = overrideConfirmId === contact.id;
                            return (
                              <div
                                onClick={e => handleCopyPhone(e, contact, phoneInfo.display || contact.phone)}
                                className={`p-2.5 rounded-lg border flex items-center justify-between text-xs cursor-pointer transition group/phone ${
                                  isAwaitingOverride
                                    ? 'bg-rose-950/80 border-rose-500/80 text-rose-200'
                                    : isLockedByOther
                                    ? 'bg-amber-950/40 border-amber-700/60 hover:border-amber-500/80'
                                    : 'bg-slate-950/90 border-slate-800/80 hover:border-blue-600/50'
                                }`}
                                title={
                                  isLockedByOther
                                    ? `Locked by ${normalizeRepName(directLock.rep_name)} — click twice to override`
                                    : 'Click anywhere to copy phone number & claim 5m dial lock'
                                }
                              >
                                <div className="flex items-center gap-1.5 font-mono text-[12px] font-medium text-slate-200 flex-wrap">
                                  {isLockedByOther && (
                                    <Lock size={11} className="text-amber-400 shrink-0" />
                                  )}
                                  <span className="group-hover/phone:text-blue-300 transition">
                                    {isAwaitingOverride
                                      ? 'Click again to override lock & copy'
                                      : phoneInfo.phone || 'No direct phone'}
                                  </span>
                                  {!isAwaitingOverride && phoneInfo.ext && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                      Ext {phoneInfo.ext}
                                    </span>
                                  )}
                                  {contact.phone && !isAwaitingOverride && (
                                    <span className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 group-hover/phone:text-white transition ml-0.5">
                                      {copiedId === contact.id ? (
                                        <span className="flex items-center gap-1 text-emerald-400 text-[10px] font-sans font-bold">
                                          <Check size={11} /> Copied & Locked!
                                        </span>
                                      ) : (
                                        <Copy size={11} />
                                      )}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-[10px] shrink-0">
                                  {hasDials ? (
                                    <span className="text-blue-300 font-mono font-semibold">
                                      {contact.times_contacted} dials
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 font-mono">Untouched</span>
                                  )}
                                  {contact.last_outcome && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 font-mono border border-slate-700/80 font-bold">
                                      {contact.last_outcome}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Sector Tag & Stage Badge */}
                          <div className="flex items-center justify-between gap-2 text-xs">
                            {/* Sector Selector Dropdown */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setOpenSectorMenuId(openSectorMenuId === contact.id ? null : contact.id);
                                }}
                                className="px-2 py-1 rounded-md bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold flex items-center gap-1.5 transition"
                                title="Click to reassign sector"
                              >
                                <Building2 size={11} className="text-blue-400" />
                                <span>{sectorMeta.shortLabel}</span>
                                <ChevronDown size={11} className="text-slate-400" />
                              </button>

                              {openSectorMenuId === contact.id && (
                                <div
                                  className="absolute left-0 top-full mt-1 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1 z-50 space-y-0.5"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                                    Assign Sector
                                  </div>
                                  {allAvailableSectors.map(s => (
                                    <button
                                      key={s.key}
                                      type="button"
                                      onClick={() => {
                                        if (onUpdateSector) onUpdateSector(contact.id, s.key);
                                        setOpenSectorMenuId(null);
                                      }}
                                      className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                        contact.sector === s.key ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                                      }`}
                                    >
                                      <span>{s.label}</span>
                                      {contact.sector === s.key && <Check size={12} />}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <span className="text-[11px] text-slate-400 font-mono">
                              {formatDateRelative(contact.last_contacted_at)}
                            </span>
                          </div>

                          {/* Follow-up strip (Spec 7.2) */}
                          <FollowupStrip
                            contact={contact}
                            followupData={followupsByLeadId?.[contact.id]}
                            repSettings={followupMeta?.repSettings}
                            mailingAddressSet={followupMeta?.mailingAddressSet}
                            authError={followupAuthError}
                            onOpenDossier={() => onOpenDossier && onOpenDossier(contact)}
                            onStartCall={onStartCall}
                            onRefresh={onRefreshFollowups}
                            onOpenReplyModal={() => onOpenReplyModal && onOpenReplyModal(contact)}
                            onOpenOutOfOfficeModal={() => onOpenOutOfOfficeModal && onOpenOutOfOfficeModal(contact)}
                            onOpenVisitResultModal={(task) => onOpenVisitResultModal && onOpenVisitResultModal(contact, task)}
                            onOpenJobResultModal={(task) => onOpenJobResultModal && onOpenJobResultModal(contact, task)}
                            onOpenCallbackModal={() => onOpenCallbackModal && onOpenCallbackModal(contact)}
                            onOpenQuoteDetailsModal={(task, enr) => onOpenQuoteDetailsModal && onOpenQuoteDetailsModal(contact, task, enr)}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

    </div>
  );
}
