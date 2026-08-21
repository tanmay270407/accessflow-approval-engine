import React, { useState } from 'react';
import { AccessRequest, DepartmentRole } from '../types';
import { StatusBadge, UrgencyBadge, DepartmentBadge } from './Badge';
import {
  Check,
  X,
  Shield,
  Building,
  Laptop,
  AlertTriangle,
  Mail,
  ExternalLink,
  Layers,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ApprovalsTableProps {
  requests: AccessRequest[];
  selectedRole: DepartmentRole | 'All';
  setSelectedRole: (role: DepartmentRole | 'All') => void;
  onDecision: (requestId: string, decision: 'Approve' | 'Reject', notes?: string) => Promise<void>;
}

export function ApprovalsTable({
  requests,
  selectedRole,
  setSelectedRole,
  onDecision,
}: ApprovalsTableProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | 'PendingOrReview' | 'Resolved'>('All');
  const [inspectingRequest, setInspectingRequest] = useState<AccessRequest | null>(null);
  const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
  const [actionModal, setActionModal] = useState<{
    request: AccessRequest;
    decision: 'Approve' | 'Reject';
  } | null>(null);
  const [officerName, setOfficerName] = useState('Front Desk Officer');
  const [officerNotes, setOfficerNotes] = useState('');
  const [isProcessingDecision, setIsProcessingDecision] = useState(false);
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);

  // Filter requests strictly where routed_to matches selected role (or all if selectedRole === 'All')
  const roleRequests = selectedRole === 'All'
    ? requests
    : requests.filter((req) => req.routed_to === selectedRole);

  const filteredRequests = roleRequests.filter((req) => {
    if (statusFilter === 'PendingOrReview') {
      return req.status === 'Pending' || req.status === 'Needs Review';
    }
    if (statusFilter === 'Resolved') {
      return req.status === 'Approved' || req.status === 'Rejected';
    }
    return true;
  });

  const pendingOrReviewCount = roleRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Needs Review'
  ).length;
  const needsReviewCount = roleRequests.filter((r) => r.status === 'Needs Review').length;

  const roleIcons: Record<DepartmentRole | 'All', React.ComponentType<{ className?: string }>> = {
    All: Layers,
    Security: Shield,
    Facilities: Building,
    IT: Laptop,
  };

  const SelectedIcon = roleIcons[selectedRole] || Layers;

  const handleOpenDecision = (request: AccessRequest, decision: 'Approve' | 'Reject') => {
    setActionModal({ request, decision });
    setOfficerNotes('');
    setDecisionFeedback(null);
  };

  const handleExecuteDecision = async () => {
    if (!actionModal) return;
    setIsProcessingDecision(true);
    setDecisionFeedback(null);

    try {
      await onDecision(actionModal.request.id, actionModal.decision, officerNotes.trim());
      setDecisionFeedback(`Request ${actionModal.request.id} successfully ${actionModal.decision.toLowerCase()}d! Notification email sent.`);
      setTimeout(() => {
        setActionModal(null);
        setDecisionFeedback(null);
      }, 1400);
    } catch (err: any) {
      setDecisionFeedback(`Error: ${err?.message || 'Failed to process decision'}`);
    } finally {
      setIsProcessingDecision(false);
    }
  };

  const toggleSummaryExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedSummaryId(expandedSummaryId === id ? null : id);
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      {/* Clean, Compact Header & Unified Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Approvals Queue</span>
            {needsReviewCount > 0 && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold border border-amber-300">
                {needsReviewCount} Needs Review
              </span>
            )}
          </h1>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-medium text-slate-600">Live Sync active</span>
        </div>
      </div>

      {/* Compact Single Toolbar with Queue Pills and Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5 pb-3 border-b border-slate-200/80">
        {/* Queue Filter Pills */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-lg border border-slate-200/80 overflow-x-auto">
          {(['All', 'Security', 'Facilities', 'IT'] as const).map((role) => {
            const isSelected = selectedRole === role;
            const actionableForRole = role === 'All'
              ? requests.filter((r) => r.status === 'Pending' || r.status === 'Needs Review').length
              : requests.filter((r) => r.routed_to === role && (r.status === 'Pending' || r.status === 'Needs Review')).length;
            const IconComp = roleIcons[role];

            return (
              <button
                key={role}
                id={`tab-role-${role.toLowerCase()}`}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <IconComp className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                <span>{role === 'All' ? 'All Queues' : role}</span>
                {actionableForRole > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isSelected ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {actionableForRole}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setStatusFilter('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'All'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All ({roleRequests.length})
          </button>
          <button
            onClick={() => setStatusFilter('PendingOrReview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'PendingOrReview'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Action Required ({pendingOrReviewCount})
          </button>
          <button
            onClick={() => setStatusFilter('Resolved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === 'Resolved'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Resolved ({roleRequests.length - pendingOrReviewCount})
          </button>
        </div>
      </div>

      {/* Requests Table */}
      {filteredRequests.length === 0 ? (
        /* Empty State */
        <div
          id="empty-state-role"
          className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs flex flex-col items-center justify-center min-h-[300px]"
        >
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
            <SelectedIcon className="w-7 h-7 text-slate-500" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            No requests waiting for {selectedRole} right now
          </h3>
          <p className="text-slate-500 text-xs max-w-md mb-5 leading-relaxed">
            All access and operational requests routed to {selectedRole} have been reviewed, or no new
            submissions match this filter.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => {
                const other = selectedRole === 'Security' ? 'Facilities' : selectedRole === 'Facilities' ? 'IT' : 'Security';
                setSelectedRole(other);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all cursor-pointer"
            >
              Switch Department
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Area</th>
                  {selectedRole === 'All' && <th className="py-3 px-4">Routed To</th>}
                  <th className="py-3 px-4 min-w-[240px]">AI Summary</th>
                  <th className="py-3 px-4">Urgency</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req) => {
                  const isNeedsReview = req.status === 'Needs Review';
                  const isActionable = req.status === 'Pending' || req.status === 'Needs Review';
                  const isExpanded = expandedSummaryId === req.id;

                  return (
                    <tr
                      key={req.id}
                      id={`request-row-${req.id}`}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isNeedsReview
                          ? 'bg-amber-50/35 border-l-4 border-l-amber-500'
                          : 'border-l-4 border-l-transparent'
                      }`}
                    >
                      {/* Requester (includes Request ID and timestamp on secondary line) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 text-sm leading-snug">
                          {req.requester || (
                            <span className="text-amber-700 italic font-normal text-xs">
                              [Missing Name]
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                          <button
                            onClick={() => setInspectingRequest(req)}
                            className="font-mono font-bold text-slate-600 hover:text-indigo-600 hover:underline flex items-center gap-0.5 text-left cursor-pointer"
                            title="Click to view details"
                          >
                            <span>{req.id}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                          </button>
                          <span className="text-slate-300">&bull;</span>
                          <span className="text-slate-400">
                            {new Date(req.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Area & Request Type in a single combined line */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                          <span>
                            {req.area || (
                              <span className="text-amber-700 italic font-normal text-xs">
                                [Unspecified Area]
                              </span>
                            )}
                          </span>
                          {req.request_type && (
                            <span className="text-xs text-slate-400 font-normal">
                              &bull; {req.request_type}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Department (shown when viewing All) */}
                      {selectedRole === 'All' && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <DepartmentBadge role={req.routed_to} />
                        </td>
                      )}

                      {/* AI Summary - Truncated to one short line, click to expand */}
                      <td className="py-3 px-4">
                        <div
                          onClick={(e) => toggleSummaryExpand(req.id, e)}
                          className="group cursor-pointer max-w-[340px] lg:max-w-[440px]"
                          title="Click to expand or collapse summary"
                        >
                          <div className="flex items-start gap-1">
                            <p
                              className={`text-xs text-slate-700 font-medium group-hover:text-slate-900 transition-colors ${
                                isExpanded ? 'whitespace-normal leading-relaxed' : 'truncate'
                              }`}
                            >
                              {req.ai_summary}
                            </p>
                            <span className="text-slate-400 group-hover:text-slate-600 shrink-0 mt-0.5">
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                              )}
                            </span>
                          </div>

                          {/* Flagged warning badge if Needs Review */}
                          {isNeedsReview && req.flags && req.flags.length > 0 && (
                            <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span className="truncate">{req.flags[0]}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Urgency */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <UrgencyBadge urgency={req.urgency} />
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={req.status} />
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isActionable ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              id={`btn-approve-${req.id}`}
                              onClick={() => handleOpenDecision(req, 'Approve')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title="Approve access and trigger Resend email"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              id={`btn-reject-${req.id}`}
                              onClick={() => handleOpenDecision(req, 'Reject')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-semibold text-xs flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title="Decline access and trigger Resend email"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <div className="text-right text-xs text-slate-400 font-medium">
                            <span>{req.status}</span>
                            {req.decision_by && (
                              <span className="block text-[10px] text-slate-400">
                                by {req.decision_by}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Decision Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div
            id="decision-modal"
            className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    actionModal.decision === 'Approve'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {actionModal.decision === 'Approve' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {actionModal.decision === 'Approve' ? 'Approve Access Request' : 'Decline Access Request'}
                  </h3>
                  <span className="text-xs font-mono text-slate-500">{actionModal.request.id}</span>
                </div>
              </div>
              <button
                onClick={() => setActionModal(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {decisionFeedback && (
              <div
                className={`mb-4 p-3 rounded-lg text-xs font-semibold ${
                  decisionFeedback.startsWith('Error')
                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                {decisionFeedback}
              </div>
            )}

            {/* Summary Box */}
            <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200 text-xs mb-4 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Requester:</span>
                <span className="font-bold text-slate-900">{actionModal.request.requester || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Recipient Email:</span>
                <span className="font-mono text-slate-800">{actionModal.request.email || 'None'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Target Area:</span>
                <span className="font-semibold text-slate-900">{actionModal.request.area || 'Unspecified'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Purpose:</span>
                <span className="text-slate-800 truncate max-w-[280px]">
                  {actionModal.request.purpose || actionModal.request.raw_text}
                </span>
              </div>
            </div>

            {/* Email Notification Notice */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Real Email Trigger:</span> Upon confirmation, the Resend API
                will automatically send a formal{' '}
                <strong>
                  {actionModal.decision === 'Approve' ? 'approval' : 'declination'} notification
                </strong>{' '}
                to <code>{actionModal.request.email || 'requester'}</code> and append a "Notified" audit
                event to Notion and the Run Log.
              </div>
            </div>

            {/* Reviewer Name */}
            <div className="mb-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reviewer / Officer Name
              </label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
              />
            </div>

            {/* Optional Notes */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Decision Notes / Audit Log Comment (Optional)
              </label>
              <textarea
                rows={2}
                value={officerNotes}
                onChange={(e) => setOfficerNotes(e.target.value)}
                placeholder="e.g. Identity verified via ID badge, escort assigned to John..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                disabled={isProcessingDecision}
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                id="btn-confirm-decision"
                onClick={handleExecuteDecision}
                disabled={isProcessingDecision}
                className={`px-4 py-2 rounded-lg text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer ${
                  actionModal.decision === 'Approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isProcessingDecision ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Sending Resend Email & Syncing Notion...</span>
                  </>
                ) : (
                  <>
                    {actionModal.decision === 'Approve' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <X className="w-4 h-4" />
                    )}
                    <span>Confirm & Send {actionModal.decision}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Request Drawer */}
      {inspectingRequest && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl p-6 overflow-y-auto border-l border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {inspectingRequest.id}
                </span>
                <h3 className="text-lg font-bold text-slate-900">Request Inspection</h3>
              </div>
              <button
                onClick={() => setInspectingRequest(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-semibold">Current Status</span>
                <StatusBadge status={inspectingRequest.status} />
              </div>

              <div>
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block mb-1">
                  AI Summary
                </span>
                <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 font-medium leading-relaxed">
                  {inspectingRequest.ai_summary}
                </p>
              </div>

              <div>
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block mb-1">
                  Original Free-Text Description
                </span>
                <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700 font-mono whitespace-pre-wrap">
                  {inspectingRequest.raw_text}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Requester</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{inspectingRequest.requester || 'N/A'}</span>
                  <span className="text-slate-500 block text-[11px]">{inspectingRequest.email}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Target Area</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{inspectingRequest.area || 'N/A'}</span>
                  <span className="text-slate-500 block text-[11px]">{inspectingRequest.request_type}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Routed To</span>
                  <div className="mt-1">
                    <DepartmentBadge role={inspectingRequest.routed_to} />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">AI Confidence</span>
                  <span className="font-mono font-bold text-slate-800 block mt-1">
                    {Math.round(inspectingRequest.confidence * 100)}%
                  </span>
                </div>
              </div>

              {inspectingRequest.flags && inspectingRequest.flags.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                  <span className="font-bold block mb-1">Review Flags:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {inspectingRequest.flags.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Email & Notion Sync Details */}
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Resend Email Status:</span>
                  <span className="font-semibold text-slate-900">
                    {inspectingRequest.email_status || 'Pending Review'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Notion Page Synced:</span>
                  <span className="font-semibold text-emerald-700">
                    {inspectingRequest.notion_synced ? 'Yes (Dual-write synced)' : 'Local Buffer'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

