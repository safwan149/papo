import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSearch,
  Loader2,
  Search,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  COMPLAINT_STATUSES,
  type Complaint,
  type ComplaintHistoryItem,
  type ComplaintStatus,
} from '../../types/cms';
import {
  PriorityLabel,
  StatusLabel,
  formatDateShort,
  formatDateTime,
} from '../ui/StatusIndicators';

interface ComplaintTrackerProps {
  complaints: Complaint[];
  initialComplaintId?: string | null;
  onNewComplaint: () => void;
}

export function ComplaintTracker({
  complaints,
  initialComplaintId,
  onNewComplaint,
}: ComplaintTrackerProps) {
  const [searchId, setSearchId] = useState(initialComplaintId || '');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [selectedId, setSelectedId] = useState<string | null>(initialComplaintId || null);
  const [detail, setDetail] = useState<{
    complaint: Complaint;
    history: ComplaintHistoryItem[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    if (initialComplaintId) {
      setSelectedId(initialComplaintId);
      setSearchId(initialComplaintId);
    }
  }, [initialComplaintId]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError('');
    api
      .getComplaintDetail(selectedId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Could not load complaint details.');
          setDetail(null);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, complaints]);

  const filtered = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesSearch =
        !q ||
        c.complaintId.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [complaints, searchId, statusFilter]);

  // Auto-select first complaint when none selected and complaints exist
  useEffect(() => {
    if (!selectedId && filtered.length > 0) {
      setSelectedId(filtered[0].complaintId);
    }
  }, [filtered, selectedId]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchId.trim();
    if (!trimmed) return;
    const exact = complaints.find((c) => c.complaintId.toLowerCase() === trimmed.toLowerCase());
    if (exact) {
      setSelectedId(exact.complaintId);
    } else if (filtered.length > 0) {
      setSelectedId(filtered[0].complaintId);
    } else {
      setSelectedId(trimmed.toUpperCase());
    }
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Search by Complaint ID (e.g. CMP-2026-1001) or keyword..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track ID
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['All', ...COMPLAINT_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {complaints.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <FileSearch className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">No Complaints Submitted Yet</h3>
          <p className="mt-1 text-sm text-slate-600">
            Once you file a complaint, you can track every status update and administrative remark here.
          </p>
          <button
            type="button"
            onClick={onNewComplaint}
            className="mt-5 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Submit Your First Complaint
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Complaint History List */}
          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Your Complaint History ({filtered.length})
              </h3>
            </div>
            <div className="max-h-[620px] divide-y divide-slate-200 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No complaints match your search or status filter.
                </div>
              ) : (
                filtered.map((item) => {
                  const isActive = item.complaintId === selectedId;
                  return (
                    <button
                      key={item.complaintId}
                      type="button"
                      onClick={() => setSelectedId(item.complaintId)}
                      className={`w-full px-5 py-4 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                          {item.complaintId}
                        </span>
                        <StatusLabel status={item.status} />
                      </div>
                      <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDateShort(item.createdAt)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Detailed Progress Tracker */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            {detailLoading && (
              <div className="flex items-center justify-center py-16 text-sm text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Loading complaint tracking record...
              </div>
            )}

            {!detailLoading && detailError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {detailError}
              </div>
            )}

            {!detailLoading && !detailError && detail && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        {detail.complaint.complaintId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{detail.complaint.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{detail.complaint.subcategory}</span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">
                      {detail.complaint.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <PriorityLabel priority={detail.complaint.priority} />
                    <StatusLabel status={detail.complaint.status} />
                  </div>
                </div>

                {/* Visual Progress Tracker */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Complaint Progress Tracker
                  </h3>
                  {detail.complaint.status === 'Rejected' ? (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-red-900">
                        <XCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
                        Complaint Rejected
                      </div>
                      <p className="mt-1.5 text-sm text-red-800">
                        <span className="font-semibold">Rejection Reason: </span>
                        {detail.complaint.rejectionReason || 'No reason specified.'}
                      </p>
                    </div>
                  ) : (
                    <ProgressStepper status={detail.complaint.status} />
                  )}
                </div>

                {/* Key Metadata Grid */}
                <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs text-slate-500">Submission Date</span>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">
                      {formatDateTime(detail.complaint.createdAt)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Last Updated Date</span>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">
                      {formatDateTime(detail.complaint.updatedAt)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Department & Location</span>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {detail.complaint.department} · {detail.complaint.location}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Incident Date</span>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">
                      {detail.complaint.incidentDate}
                    </p>
                  </div>
                </div>

                {/* Description & Attachment */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Submitted Description
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {detail.complaint.description}
                  </p>

                  {detail.complaint.attachmentUrl && (
                    <div className="mt-3">
                      <a
                        href={detail.complaint.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        View Uploaded Evidence ({detail.complaint.attachmentName || 'Attachment'})
                      </a>
                    </div>
                  )}
                </div>

                {/* Admin Remarks & Resolution Details */}
                {(detail.complaint.adminRemarks || detail.complaint.resolutionDetails) && (
                  <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                    {detail.complaint.adminRemarks && (
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-900">
                          Admin Remarks
                        </h4>
                        <p className="mt-1 text-sm text-slate-800">
                          {detail.complaint.adminRemarks}
                        </p>
                      </div>
                    )}
                    {detail.complaint.resolutionDetails && (
                      <div className="border-t border-blue-200/70 pt-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                          Resolution Details
                        </h4>
                        <p className="mt-1 text-sm text-slate-800">
                          {detail.complaint.resolutionDetails}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Complete Audit History */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status Update History
                  </h3>
                  <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
                    {detail.history.map((entry) => (
                      <div
                        key={entry.historyId}
                        className="flex flex-col justify-between gap-1 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {entry.previousStatus} → {entry.newStatus}
                          </span>
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{entry.remarks}</p>
                        <span className="text-xs text-slate-400">Updated by {entry.updatedBy}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProgressStepper({ status }: { status: ComplaintStatus }) {
  const steps: { key: string; label: string }[] = [
    { key: 'Submitted', label: 'Submitted' },
    { key: 'Pending', label: 'Pending' },
    { key: 'In Progress', label: 'In Progress' },
    { key: 'Resolved', label: 'Resolved' },
  ];

  const activeIdx =
    status === 'Pending' ? 1 : status === 'In Progress' ? 2 : status === 'Resolved' ? 3 : 0;

  return (
    <div className="mt-3 grid grid-cols-4 gap-2">
      {steps.map((step, idx) => {
        const completed = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <div key={step.key} className="flex flex-col">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  completed
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-400'
                }`}
              >
                {completed ? (
                  status === 'In Progress' && isCurrent ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                ) : (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </div>
              <div
                className={`h-0.5 flex-1 ${
                  idx === steps.length - 1
                    ? 'bg-transparent'
                    : idx < activeIdx
                      ? 'bg-blue-700'
                      : 'bg-slate-200'
                }`}
              />
            </div>
            <span
              className={`mt-1.5 text-xs font-medium ${
                completed ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
