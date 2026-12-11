import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  Minus,
  RefreshCw,
} from 'lucide-react';
import type { ComplaintPriority, ComplaintStatus } from '../types/portal';

export function StatusIndicator({ status }: { status: ComplaintStatus }) {
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 whitespace-nowrap">
        <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Resolved</span>
    </span>
  );
}

export function PriorityIndicator({ priority }: { priority: ComplaintPriority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>High</span>
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 whitespace-nowrap">
        <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Medium</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 whitespace-nowrap">
      <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Low</span>
    </span>
  );
}

export function formatPortalDate(isoString: string): string {
  const normalized = isoString.includes('T')
    ? isoString
    : `${isoString.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
