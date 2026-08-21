import React from 'react';
import { DepartmentRole, LogAction, LogActor, RequestStatus, UrgencyLevel } from '../types';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: RequestStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  switch (status) {
    case 'Approved':
      return (
        <span
          id={`badge-status-approved`}
          className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 ${sizeClasses}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Approved</span>
        </span>
      );
    case 'Rejected':
      return (
        <span
          id={`badge-status-rejected`}
          className={`inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 ${sizeClasses}`}
        >
          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    case 'Needs Review':
      return (
        <span
          id={`badge-status-needs-review`}
          className={`inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold ${sizeClasses} shadow-xs animate-pulse`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>Needs Review</span>
        </span>
      );
    case 'Pending':
    default:
      return (
        <span
          id={`badge-status-pending`}
          className={`inline-flex items-center gap-1.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 ${sizeClasses}`}
        >
          <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span>Pending</span>
        </span>
      );
  }
}

export function UrgencyBadge({ urgency }: { urgency: UrgencyLevel }) {
  switch (urgency) {
    case 'High':
      return (
        <span
          id="badge-urgency-high"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800 border border-red-200"
        >
          <ShieldAlert className="w-3 h-3 text-red-600" />
          High
        </span>
      );
    case 'Medium':
      return (
        <span
          id="badge-urgency-med"
          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200"
        >
          Medium
        </span>
      );
    case 'Low':
    default:
      return (
        <span
          id="badge-urgency-low"
          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
        >
          Low
        </span>
      );
  }
}

export function DepartmentBadge({ role }: { role: DepartmentRole }) {
  const styles: Record<DepartmentRole, string> = {
    Security: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Facilities: 'bg-teal-50 text-teal-700 border-teal-200',
    IT: 'bg-blue-50 text-blue-700 border-blue-200',
  };

  return (
    <span
      id={`badge-dept-${role.toLowerCase()}`}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${styles[role] || 'bg-slate-50 text-slate-700 border-slate-200'}`}
    >
      {role}
    </span>
  );
}

export function ActionBadge({ action }: { action: LogAction }) {
  const colorMap: Record<LogAction, string> = {
    Received: 'bg-slate-100 text-slate-800 border-slate-300',
    Parsed: 'bg-purple-100 text-purple-800 border-purple-300',
    Routed: 'bg-blue-100 text-blue-800 border-blue-300',
    Approved: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    Rejected: 'bg-rose-100 text-rose-800 border-rose-300',
    Notified: 'bg-amber-100 text-amber-800 border-amber-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-semibold border ${colorMap[action] || 'bg-gray-100 text-gray-800'}`}
    >
      {action}
    </span>
  );
}

export function ActorBadge({ actor }: { actor: LogActor }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
        actor === 'AI'
          ? 'bg-violet-100 text-violet-800 border border-violet-200'
          : 'bg-slate-100 text-slate-800 border border-slate-200'
      }`}
    >
      {actor === 'AI' ? '🤖 AI Engine' : '👤 Human Officer'}
    </span>
  );
}
