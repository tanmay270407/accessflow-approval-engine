import React, { useState } from 'react';
import { AccessRequest, IntakeSubmission } from '../types';
import { StatusBadge, UrgencyBadge, DepartmentBadge } from './Badge';
import {
  Send,
  Sparkles,
  ArrowRight,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Zap,
  Info,
  Clock,
  ShieldCheck,
  Building,
  Laptop,
} from 'lucide-react';

interface IntakeFormProps {
  requests?: AccessRequest[];
  onSubmissionSuccess: (request: AccessRequest) => void;
  onNavigateToApprovals: (department?: string) => void;
}

const PRESET_EXAMPLES = [
  {
    title: 'Facilities / HVAC Vendor',
    icon: Building,
    desc: 'Sarah Jenkins (Carrier HVAC) needs Server Room B access today 2–5 PM for chiller servicing.',
    name: 'Sarah Jenkins',
    email: 'sarah.jenkins@carrierhvac.com',
  },
  {
    title: 'IT / Guest WiFi & Network',
    icon: Laptop,
    desc: 'Marcus Vance requesting guest Wi-Fi and Room 104 access for compliance audit.',
    name: 'Marcus Vance',
    email: 'm.vance@vanceaudit.org',
  },
  {
    title: 'Security / Loading Dock',
    icon: ShieldCheck,
    desc: 'Badge clearance for delivery driver dropping off lab equipment at Loading Dock Bay 2.',
    name: 'Loading Dock Attendant',
    email: 'dock.team@campus.edu',
  },
  {
    title: 'Vague / Incomplete (Needs Review)',
    icon: AlertTriangle,
    desc: 'Need building access and keys tomorrow ASAP.',
    name: '',
    email: 'unknown.guest@external.com',
  },
];

export function IntakeForm({ requests, onSubmissionSuccess, onNavigateToApprovals }: IntakeFormProps) {
  const [rawText, setRawText] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmissionId, setLastSubmissionId] = useState<string | null>(null);
  const [lastSubmissionFallback, setLastSubmissionFallback] = useState<AccessRequest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSubmission =
    (requests && lastSubmissionId ? requests.find((r) => r.id === lastSubmissionId) : null) ||
    lastSubmissionFallback;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      setError('Please provide a request description.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload: IntakeSubmission = {
        raw_text: rawText.trim(),
        requester_name: requesterName.trim(),
        requester_email: requesterEmail.trim(),
      };

      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit request');
      }

      const createdRequest: AccessRequest = await res.json();
      setLastSubmissionId(createdRequest.id);
      setLastSubmissionFallback(createdRequest);
      onSubmissionSuccess(createdRequest);

      // Reset form
      setRawText('');
      setRequesterName('');
      setRequesterEmail('');
    } catch (err: any) {
      setError(err?.message || 'An error occurred during intake processing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyPreset = (preset: typeof PRESET_EXAMPLES[0]) => {
    setRawText(preset.desc);
    setRequesterName(preset.name);
    setRequesterEmail(preset.email);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Intro Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Front-Desk Access Intake
        </h1>
        <p className="text-slate-600 mt-1 text-sm">
          Submit any request in plain text — routing and priority are handled automatically.
        </p>
      </div>

      <div className={`grid grid-cols-1 ${activeSubmission ? 'lg:grid-cols-12 gap-6' : 'gap-6'}`}>
        {/* Main Intake Form */}
        <div className={activeSubmission ? 'lg:col-span-7' : 'w-full'}>
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs relative"
          >
            {error && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-800 text-sm">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Field 1: Free-text Request Description */}
            <div className="mb-5">
              <label
                htmlFor="input-raw-text"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Request Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="input-raw-text"
                rows={4}
                required
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. John Doe from Acme Security needs badge access for Loading Dock 2 tomorrow morning at 8am to deliver server racks..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-all placeholder:text-slate-400"
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span>Area, purpose, urgency, and routing are extracted automatically.</span>
              </p>
            </div>

            {/* Field 2: Requester Name */}
            <div className="mb-5">
              <label
                htmlFor="input-requester-name"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Requester Name
              </label>
              <input
                id="input-requester-name"
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="e.g. Dr. Jane Smith or Sarah Jenkins"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Field 3: Requester Email */}
            <div className="mb-6">
              <label
                htmlFor="input-requester-email"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Requester Email
              </label>
              <input
                id="input-requester-email"
                type="email"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                placeholder="e.g. jane.smith@example.com"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-all placeholder:text-slate-400"
              />
              <p className="text-xs text-slate-500 mt-1">
                You'll receive an email when your request is approved or declined.
              </p>
            </div>

            {/* Submit Button */}
            <button
              id="btn-submit-intake"
              type="submit"
              disabled={isSubmitting || !rawText.trim()}
              className="w-full py-3 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Processing Request & Syncing Records...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Request</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Presets for Rapid Evaluation */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                Quick Test Scenarios
              </span>
              <span className="text-[11px] text-slate-400">Click to autofill</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PRESET_EXAMPLES.map((preset, idx) => {
                const IconComponent = preset.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="text-left p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all group cursor-pointer"
                  >
                    <div className="flex items-center gap-2 font-medium text-xs text-slate-800 group-hover:text-indigo-600 mb-1">
                      <IconComponent className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-600" />
                      <span>{preset.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Live Result & Extraction Feed (displayed once submitted) */}
        {activeSubmission && (
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      activeSubmission.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : activeSubmission.status === 'Rejected'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {activeSubmission.status === 'Rejected' ? (
                      <XCircle className="w-4 h-4" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    Submission {activeSubmission.id}
                  </span>
                </div>
                <StatusBadge status={activeSubmission.status} size="sm" />
              </div>

              {/* Flags if Needs Review */}
              {activeSubmission.flags && activeSubmission.flags.length > 0 && (
                <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs">
                  <div className="font-bold flex items-center gap-1 mb-1 text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Review Required:
                  </div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {activeSubmission.flags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted JSON Attributes */}
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block mb-0.5">Summary</span>
                  <p className="font-semibold text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {activeSubmission.ai_summary}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Routed To
                    </span>
                    <div className="mt-1">
                      <DepartmentBadge role={activeSubmission.routed_to} />
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Urgency
                    </span>
                    <div className="mt-1">
                      <UrgencyBadge urgency={activeSubmission.urgency} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Area / Target
                    </span>
                    <span className="font-medium text-slate-800 truncate block mt-0.5">
                      {activeSubmission.area || <em className="text-amber-600">Unspecified</em>}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Confidence
                    </span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className="w-16 bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            activeSubmission.confidence >= 0.6 ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.round(activeSubmission.confidence * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono font-bold text-slate-700">
                        {Math.round(activeSubmission.confidence * 100)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">
                    Requester
                  </span>
                  <span className="font-medium text-slate-800">
                    {activeSubmission.requester || <em className="text-amber-600">Unspecified</em>}{' '}
                    {activeSubmission.email && (
                      <span className="text-slate-500">({activeSubmission.email})</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Dual Write Status */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Dual-write dispatched (Store + Notion + Run Log)
                </span>
              </div>

              {/* Admin Decision State / Status Badge */}
              {activeSubmission.status === 'Approved' ? (
                <button
                  type="button"
                  id="submission-status-btn-approved"
                  className="mt-4 w-full py-2.5 px-3 rounded-lg bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-default"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Approved {activeSubmission.decision_by ? `by ${activeSubmission.decision_by}` : ''}</span>
                </button>
              ) : activeSubmission.status === 'Rejected' ? (
                <button
                  type="button"
                  id="submission-status-btn-rejected"
                  className="mt-4 w-full py-2.5 px-3 rounded-lg bg-rose-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-default"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Rejected {activeSubmission.decision_by ? `by ${activeSubmission.decision_by}` : ''}</span>
                </button>
              ) : (
                <button
                  type="button"
                  id="submission-status-btn-pending"
                  className="mt-4 w-full py-2.5 px-3 rounded-lg bg-amber-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-default"
                >
                  <Clock className="w-4 h-4" />
                  <span>Pending Admin Decision</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
