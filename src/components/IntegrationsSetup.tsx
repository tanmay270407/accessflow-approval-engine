import React from 'react';
import { SystemIntegrationStatus } from '../types';
import {
  Database,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Mail,
  Layers,
  Code2,
  FileSpreadsheet,
  Shield,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';

interface IntegrationsSetupProps {
  systemStatus: SystemIntegrationStatus | null;
}

export function IntegrationsSetup({ systemStatus }: IntegrationsSetupProps) {
  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 mb-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Database className="w-6 h-6 text-indigo-600" />
          <span>System & Notion Dual-Write Integrations</span>
        </h1>
        <p className="text-slate-600 text-sm mt-1">
          Monitor configuration status for the Smart Routing Engine, Notion Databases, and Resend Email notifications.
        </p>
      </div>

      {/* Integration Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {/* Smart Routing Engine Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            {systemStatus?.gemini_configured ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Fallback Mode
              </span>
            )}
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Smart Routing Engine</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Extracts JSON shape, infers department routing, evaluates confidence, and flags missing fields.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 font-mono text-[11px] text-slate-500">
            Engine: <code>AI Parser Core</code>
          </div>
        </div>

        {/* Notion Dual-Write Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            {systemStatus?.notion_configured ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Synced
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                <AlertCircle className="w-3.5 h-3.5 text-slate-500" /> Ready to Link
              </span>
            )}
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Notion Dual-Write</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Writes every request and atomic event to Notion "Requests" and "Run Log" databases.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 font-mono text-[11px] text-slate-500">
            Requests DB: {systemStatus?.notion_requests_db_configured ? '✓ Configured' : 'Env Var'}{' '}
            | Log DB: {systemStatus?.notion_run_log_db_configured ? '✓ Configured' : 'Env Var'}
          </div>
        </div>

        {/* Resend Email Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            {systemStatus?.resend_configured ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                <AlertCircle className="w-3.5 h-3.5 text-slate-500" /> Ready to Link
              </span>
            )}
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Resend Email Delivery</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Dispatches actual email notifications to requesters upon official human decision.
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 font-mono text-[11px] text-slate-500 truncate">
            Sender: {systemStatus?.resend_from_email || 'onboarding@resend.dev'}
          </div>
        </div>
      </div>

      {/* Notion Schema Reference */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs mb-8">
        <div className="flex items-center gap-2 mb-4">
          <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Notion System of Record Setup Guide
          </h2>
        </div>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          AccessFlow writes to two Notion databases. Configure your Notion Integration Token and Database IDs in the <strong>Settings &gt; Secrets</strong> panel to enable real-time cloud dual-writes.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Database 1: Requests */}
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900 mb-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                1. "Requests" Database
              </span>
              <span className="text-[10px] font-mono text-slate-500">NOTION_REQUESTS_DATABASE_ID</span>
            </div>
            <table className="w-full text-left mt-2">
              <thead>
                <tr className="text-slate-500 text-[10px] uppercase border-b border-slate-200">
                  <th className="py-1">Property</th>
                  <th className="py-1">Notion Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-700">
                <tr><td className="py-1">Name</td><td className="py-1 text-slate-500">Title</td></tr>
                <tr><td className="py-1">Request ID</td><td className="py-1 text-slate-500">Text</td></tr>
                <tr><td className="py-1">Requester</td><td className="py-1 text-slate-500">Text</td></tr>
                <tr><td className="py-1">Email</td><td className="py-1 text-slate-500">Email</td></tr>
                <tr><td className="py-1">Area</td><td className="py-1 text-slate-500">Text</td></tr>
                <tr><td className="py-1">Purpose</td><td className="py-1 text-slate-500">Text</td></tr>
                <tr><td className="py-1">Routed To</td><td className="py-1 text-slate-500">Select (Security / Facilities / IT)</td></tr>
                <tr><td className="py-1">Urgency</td><td className="py-1 text-slate-500">Select (Low / Medium / High)</td></tr>
                <tr><td className="py-1">Status</td><td className="py-1 text-slate-500">Select (Pending / Needs Review / Approved / Rejected)</td></tr>
                <tr><td className="py-1">Confidence</td><td className="py-1 text-slate-500">Number</td></tr>
                <tr><td className="py-1">AI Summary</td><td className="py-1 text-slate-500">Text</td></tr>
              </tbody>
            </table>
          </div>

          {/* Database 2: Run Log */}
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900 mb-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                2. "Run Log" Database
              </span>
              <span className="text-[10px] font-mono text-slate-500">NOTION_RUN_LOG_DATABASE_ID</span>
            </div>
            <table className="w-full text-left mt-2">
              <thead>
                <tr className="text-slate-500 text-[10px] uppercase border-b border-slate-200">
                  <th className="py-1">Property</th>
                  <th className="py-1">Notion Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-700">
                <tr><td className="py-1">Name</td><td className="py-1 text-slate-500">Title</td></tr>
                <tr><td className="py-1">Request ID</td><td className="py-1 text-slate-500">Text</td></tr>
                <tr><td className="py-1">Timestamp</td><td className="py-1 text-slate-500">Date</td></tr>
                <tr><td className="py-1">Action</td><td className="py-1 text-slate-500">Select (Received / Parsed / Routed / Approved / Rejected / Notified)</td></tr>
                <tr><td className="py-1">Actor</td><td className="py-1 text-slate-500">Select (AI / Human)</td></tr>
                <tr><td className="py-1">Status</td><td className="py-1 text-slate-500">Select / Text</td></tr>
                <tr><td className="py-1">Details</td><td className="py-1 text-slate-500">Text</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
