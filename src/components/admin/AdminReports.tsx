import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type { Complaint } from '../../types/cms';
import { exportComplaintsCsv, exportComplaintsPdf } from '../../utils/exportReports';
import { StatusLabel, formatDateShort } from '../ui/StatusIndicators';

type ReportKind =
  | 'total'
  | 'department'
  | 'category'
  | 'pending'
  | 'resolved'
  | 'rejected';

const REPORT_TABS: { id: ReportKind; label: string }[] = [
  { id: 'total', label: 'Total Complaints' },
  { id: 'department', label: 'Department-wise' },
  { id: 'category', label: 'Category-wise' },
  { id: 'pending', label: 'Pending' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'rejected', label: 'Rejected' },
];

export function AdminReports({ complaints }: { complaints: Complaint[] }) {
  const [reportType, setReportType] = useState<ReportKind>('total');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const scopedComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const day = c.createdAt.slice(0, 10);
      if (fromDate && day < fromDate) return false;
      if (toDate && day > toDate) return false;
      if (reportType === 'pending') return c.status === 'Pending';
      if (reportType === 'resolved') return c.status === 'Resolved';
      if (reportType === 'rejected') return c.status === 'Rejected';
      return true;
    });
  }, [complaints, reportType, fromDate, toDate]);

  const groupedSummary = useMemo(() => {
    if (reportType !== 'department' && reportType !== 'category') return [];
    const map = new Map<
      string,
      { label: string; total: number; pending: number; inProgress: number; resolved: number; rejected: number }
    >();

    for (const c of scopedComplaints) {
      const key = reportType === 'department' ? c.department : c.category;
      const entry = map.get(key) || {
        label: key,
        total: 0,
        pending: 0,
        inProgress: 0,
        resolved: 0,
        rejected: 0,
      };
      entry.total += 1;
      if (c.status === 'Pending') entry.pending += 1;
      else if (c.status === 'In Progress') entry.inProgress += 1;
      else if (c.status === 'Resolved') entry.resolved += 1;
      else if (c.status === 'Rejected') entry.rejected += 1;
      map.set(key, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [scopedComplaints, reportType]);

  const reportTitle = `${REPORT_TABS.find((t) => t.id === reportType)?.label || 'Complaints'} Report`;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Administrative Reports & Analytics</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Generate structured departmental, categorical, and status-based reports and export them to CSV or PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={scopedComplaints.length === 0}
              onClick={() => exportComplaintsCsv(scopedComplaints, reportTitle)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={scopedComplaints.length === 0}
              onClick={() =>
                exportComplaintsPdf(
                  scopedComplaints,
                  reportTitle,
                  groupedSummary.length > 0 ? groupedSummary : undefined,
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportType(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  reportType === tab.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="text-slate-600">
              From:
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="ml-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-slate-600">
              To:
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="ml-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-700 focus:outline-none"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Grouped Breakdown for Department-wise or Category-wise */}
      {groupedSummary.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="text-sm font-bold text-slate-900">
              {reportType === 'department' ? 'Department-wise Breakdown' : 'Category-wise Breakdown'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">
                    {reportType === 'department' ? 'Department' : 'Category'}
                  </th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Pending</th>
                  <th className="px-5 py-3 text-right">In Progress</th>
                  <th className="px-5 py-3 text-right">Resolved</th>
                  <th className="px-5 py-3 text-right">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {groupedSummary.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{row.label}</td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                      {row.total}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-amber-700 tabular-nums">
                      {row.pending}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-blue-700 tabular-nums">
                      {row.inProgress}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {row.resolved}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-red-700 tabular-nums">
                      {row.rejected}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Matching Complaint Records Preview */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">
              {reportTitle} ({scopedComplaints.length} records)
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Complaint ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Student</th>
                <th className="px-4 py-3 whitespace-nowrap">Department</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap">Title</th>
                <th className="px-4 py-3 whitespace-nowrap">Submitted</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {scopedComplaints.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    No records found for this report filter.
                  </td>
                </tr>
              ) : (
                scopedComplaints.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      {c.complaintId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800 whitespace-nowrap">
                      {c.studentName} ({c.studentId})
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {c.department}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-sm font-medium text-slate-900">
                      {c.title}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateShort(c.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusLabel status={c.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
