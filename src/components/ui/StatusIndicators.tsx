import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { ComplaintStatus, PriorityLevel } from '../../types/cms';

export function StatusLabel({ status }: { status: ComplaintStatus }) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
          <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          Pending
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 whitespace-nowrap shrink-0">
          <Loader2 className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          In Progress
        </span>
      );
    case 'Resolved':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Resolved
        </span>
      );
    case 'Rejected':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 whitespace-nowrap shrink-0">
          <XCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
          Rejected
        </span>
      );
  }
}

export function PriorityLabel({ priority }: { priority: PriorityLevel }) {
  switch (priority) {
    case 'Low':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          <Flag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          Low
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
          <Flag className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          Medium
        </span>
      );
    case 'High':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          High
        </span>
      );
    case 'Urgent':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
          <ShieldAlert className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
          Urgent
        </span>
      );
  }
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
