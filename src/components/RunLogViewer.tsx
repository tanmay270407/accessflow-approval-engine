import React, { useState } from 'react';
import { LogAction, RunLogEntry } from '../types';
import { ActionBadge, ActorBadge } from './Badge';
import { ScrollText, Search, Database, RefreshCw, CheckCircle, Clock } from 'lucide-react';

interface RunLogViewerProps {
  logs: RunLogEntry[];
  onRefresh: () => void;
}

export function RunLogViewer({ logs, onRefresh }: RunLogViewerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.request_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase())) ||
      log.status.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-indigo-600" />
            <span>Audit Trail & Run Log</span>
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Immutable server-generated audit trail dual-written to the Notion Run Log database.
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="self-start sm:self-auto px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-5">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Request ID or keyword..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {['ALL', 'Received', 'Parsed', 'Routed', 'Approved', 'Rejected', 'Notified'].map((act) => (
            <button
              key={act}
              onClick={() => setActionFilter(act)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                actionFilter === act
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {act}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Server Timestamp</th>
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 min-w-[280px]">Event Details</th>
                <th className="py-3 px-4 text-right">Notion Dual-Write</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-sans">
                    No run log entries found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Timestamp */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                      <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {new Date(entry.timestamp).toISOString().slice(0, 10)}
                      </span>
                    </td>

                    {/* Request ID */}
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-slate-900 font-sans">
                      {entry.request_id}
                    </td>

                    {/* Action */}
                    <td className="py-3 px-4 whitespace-nowrap font-sans">
                      <ActionBadge action={entry.action} />
                    </td>

                    {/* Actor */}
                    <td className="py-3 px-4 whitespace-nowrap font-sans">
                      <ActorBadge actor={entry.actor} />
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap font-sans">
                      <span className="font-semibold text-slate-700">{entry.status}</span>
                    </td>

                    {/* Details */}
                    <td className="py-3 px-4 font-sans text-xs text-slate-700 max-w-md">
                      <p className="line-clamp-2 leading-relaxed">{entry.details || '—'}</p>
                    </td>

                    {/* Notion Sync Status */}
                    <td className="py-3 px-4 text-right whitespace-nowrap font-sans">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        Dual-Written
                      </span>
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
