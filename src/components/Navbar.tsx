import React from 'react';
import { Shield, Sparkles, Inbox, CheckSquare, ScrollText, Database, Activity, Lock } from 'lucide-react';
import { SystemIntegrationStatus } from '../types';

interface NavbarProps {
  activeTab: 'intake' | 'approvals' | 'audit' | 'integrations';
  setActiveTab: (tab: 'intake' | 'approvals' | 'audit' | 'integrations') => void;
  pendingCount: number;
  needsReviewCount: number;
  systemStatus: SystemIntegrationStatus | null;
  isLiveConnected: boolean;
}

export function Navbar({
  activeTab,
  setActiveTab,
  pendingCount,
  needsReviewCount,
  systemStatus,
  isLiveConnected,
}: NavbarProps) {
  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-xs">
              <Shield className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-slate-900 tracking-tight">AccessFlow</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Operations Suite
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Automated Intake & Dual-Sync Approvals
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              id="nav-tab-intake"
              onClick={() => setActiveTab('intake')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'intake'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>Intake Form</span>
            </button>

            <button
              id="nav-tab-approvals"
              onClick={() => setActiveTab('approvals')}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'approvals'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>Approvals Queue</span>
              <Lock className={`w-3.5 h-3.5 ${activeTab === 'approvals' ? 'text-indigo-300' : 'text-slate-400'}`} />
              {pendingCount + needsReviewCount > 0 && (
                <span className="flex items-center gap-1 ml-1 px-1.5 py-0.2 rounded-full text-xs font-bold bg-amber-500 text-white">
                  {pendingCount + needsReviewCount}
                </span>
              )}
            </button>

            <button
              id="nav-tab-audit"
              onClick={() => setActiveTab('audit')}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ScrollText className="w-4 h-4" />
              <span className="hidden md:inline">Run Log & Audit</span>
              <span className="md:hidden">Audit</span>
              <Lock className={`w-3.5 h-3.5 ${activeTab === 'audit' ? 'text-indigo-300' : 'text-slate-400'}`} />
            </button>

            <button
              id="nav-tab-integrations"
              onClick={() => setActiveTab('integrations')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'integrations'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Database className="w-4 h-4" />
              <span className="hidden lg:inline">System & Notion</span>
              <span className="lg:hidden">Setup</span>
            </button>
          </nav>

          {/* Real-time Indicator & Service Badges */}
          <div className="hidden xl:flex items-center gap-2 text-xs">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                isLiveConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
              title={isLiveConnected ? 'Live server event stream connected' : 'Connecting to live events...'}
            >
              <span className={`w-2 h-2 rounded-full ${isLiveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              <span className="font-semibold">{isLiveConnected ? 'Live Real-time' : 'Reconnecting'}</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Smart Routing Engine</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
