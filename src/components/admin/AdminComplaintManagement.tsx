import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Filter, Search, X } from 'lucide-react';
import { api } from '../../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  PRIORITY_LEVELS,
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

interface AdminComplaintManagementProps {
  complaints: Complaint[];
  initialComplaintId?: string | null;
  onComplaintUpdated: () => void;
}

export function AdminComplaintManagement({
  complaints,
  initialComplaintId,
  onComplaintUpdated,
}: AdminComplaintManagementProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    initialComplaintId || null,
  );
  const [detail, setDetail] = useState<{
    complaint: Complaint;
    history: ComplaintHistoryItem[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Update form state
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Pending');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    if (initialComplaintId) {
      setSelectedComplaintId(initialComplaintId);
    }
  }, [initialComplaintId]);

  useEffect(() => {
    if (!selectedComplaintId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    setFormError('');
    setFormSuccess('');

    api
      .getComplaintDetail(selectedComplaintId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setNextStatus(res.complaint.status);
          setAdminRemarks(res.complaint.adminRemarks || '');
          setResolutionDetails(res.complaint.resolutionDetails || '');
          setRejectionReason(res.complaint.rejectionReason || '');
        }
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedComplaintId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (departmentFilter !== 'All' && c.department !== departmentFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
      if (dateFilter && !c.createdAt.startsWith(dateFilter)) return false;
      if (!q) return true;
      return (
        c.complaintId.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.studentId.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, categoryFilter, departmentFilter, statusFilter, priorityFilter, dateFilter]);

  async function handleUpdateStatus(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setFormError('');
    setFormSuccess('');

    if (nextStatus === 'Rejected' && rejectionReason.trim().length < 10) {
      setFormError('A mandatory rejection reason (minimum 10 characters) is required when rejecting a complaint.');
      return;
    }
    if (nextStatus === 'Resolved' && resolutionDetails.trim().length < 5 && adminRemarks.trim().length < 5) {
      setFormError('Provide resolution details or remarks when marking a complaint as Resolved.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateComplaintStatus(detail.complaint.complaintId, {
        status: nextStatus,
        adminRemarks: adminRemarks.trim(),
        resolutionDetails: resolutionDetails.trim(),
        rejectionReason: rejectionReason.trim(),
      });
      setDetail(updated);
      setFormSuccess(`Status updated to ${nextStatus} and student notified.`);
      onComplaintUpdated();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to update complaint.');
    } finally {
      setSaving(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setCategoryFilter('All');
    setDepartmentFilter('All');
    setStatusFilter('All');
    setPriorityFilter('All');
    setDateFilter('');
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Complaint ID, Student Name, Student ID, or Title..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters ({filtered.length} shown)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Filter by Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            <option value="Administration / General">Administration / General</option>
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Priorities</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter by Submission Date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Complaints Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Complaint ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Student Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Student ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap">Department</th>
                <th className="px-4 py-3 whitespace-nowrap">Complaint Title</th>
                <th className="px-4 py-3 whitespace-nowrap">Submission Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-sm text-slate-500">
                    No complaints match the current criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap tabular-nums">
                      {c.complaintId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {c.studentName}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {c.studentId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {c.department}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-sm font-medium text-slate-900">
                      {c.title}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateShort(c.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <PriorityLabel priority={c.priority} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusLabel status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedComplaintId(c.complaintId)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complaint Review & Update Modal */}
      {selectedComplaintId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {selectedComplaintId}
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {detail?.complaint.title || 'Complaint Details'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaintId(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loadingDetail || !detail ? (
                <p className="py-10 text-center text-sm text-slate-500">Loading complaint record...</p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-xs text-slate-500">Student</span>
                      <p className="text-sm font-semibold text-slate-900">
                        {detail.complaint.studentName} ({detail.complaint.studentId})
                      </p>
                      <p className="text-xs text-slate-600">{detail.complaint.studentEmail}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Category & Department</span>
                      <p className="text-sm font-medium text-slate-900">
                        {detail.complaint.category} · {detail.complaint.subcategory}
                      </p>
                      <p className="text-xs text-slate-600">
                        {detail.complaint.department} · {detail.complaint.location}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Incident Date / Submitted</span>
                      <p className="font-mono text-xs text-slate-800 tabular-nums">
                        Incident: {detail.complaint.incidentDate} · Filed:{' '}
                        {formatDateTime(detail.complaint.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <PriorityLabel priority={detail.complaint.priority} />
                      <StatusLabel status={detail.complaint.status} />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Complaint Description
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {detail.complaint.description}
                    </p>
                    {detail.complaint.attachmentUrl && (
                      <a
                        href={detail.complaint.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        Open Attachment ({detail.complaint.attachmentName})
                      </a>
                    )}
                  </div>

                  {/* Admin Action Form */}
                  <form
                    onSubmit={handleUpdateStatus}
                    className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <h3 className="text-sm font-bold text-slate-900">
                      Update Complaint Status & Remarks
                    </h3>

                    {formError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                        {formError}
                      </div>
                    )}
                    {formSuccess && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                        {formSuccess}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="adm-status" className="block text-xs font-medium text-slate-700">
                          Status
                        </label>
                        <select
                          id="adm-status"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                        >
                          {COMPLAINT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="adm-remarks" className="block text-xs font-medium text-slate-700">
                        Admin Remarks
                      </label>
                      <textarea
                        id="adm-remarks"
                        rows={2}
                        value={adminRemarks}
                        onChange={(e) => setAdminRemarks(e.target.value)}
                        placeholder="Notes visible to the student on their tracking page..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    {nextStatus === 'Resolved' && (
                      <div>
                        <label
                          htmlFor="adm-resolution"
                          className="block text-xs font-medium text-emerald-800"
                        >
                          Resolution Details <span className="text-red-600">*</span>
                        </label>
                        <textarea
                          id="adm-resolution"
                          rows={3}
                          value={resolutionDetails}
                          onChange={(e) => setResolutionDetails(e.target.value)}
                          placeholder="Describe the action taken to resolve this issue..."
                          className="mt-1 w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                    )}

                    {nextStatus === 'Rejected' && (
                      <div>
                        <label htmlFor="adm-reject" className="block text-xs font-medium text-red-800">
                          Mandatory Rejection Reason <span className="text-red-600">*</span>
                        </label>
                        <textarea
                          id="adm-reject"
                          rows={3}
                          required
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Provide a clear explanation for rejecting this complaint (minimum 10 characters)..."
                          className="mt-1 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm focus:border-red-700 focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedComplaintId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                      >
                        {saving ? 'Saving Update...' : 'Save Status Update'}
                      </button>
                    </div>
                  </form>

                  {/* Audit Trail */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status Change History
                    </h3>
                    <div className="mt-2 divide-y divide-slate-200 border-t border-slate-200">
                      {detail.history.map((h) => (
                        <div key={h.historyId} className="py-3 text-xs">
                          <div className="flex justify-between gap-2 font-semibold text-slate-900">
                            <span>
                              {h.previousStatus} → {h.newStatus}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              {formatDateTime(h.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-600">{h.remarks}</p>
                          <p className="mt-0.5 text-slate-400">Updated by {h.updatedBy}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
