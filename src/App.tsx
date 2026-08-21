import React, { useState, useEffect, useCallback } from 'react';
import { AccessRequest, DepartmentRole, RunLogEntry, SystemIntegrationStatus } from './types';
import { Navbar } from './components/Navbar';
import { IntakeForm } from './components/IntakeForm';
import { ApprovalsTable } from './components/ApprovalsTable';
import { RunLogViewer } from './components/RunLogViewer';
import { IntegrationsSetup } from './components/IntegrationsSetup';
import { PasscodeModal } from './components/PasscodeModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<'intake' | 'approvals' | 'audit' | 'integrations'>('intake');
  const [isPasscodeModalOpen, setIsPasscodeModalOpen] = useState(false);
  const [pendingTargetTab, setPendingTargetTab] = useState<'approvals' | 'audit' | null>(null);
  const [pendingRole, setPendingRole] = useState<DepartmentRole | 'All' | null>(null);
  const [selectedRole, setSelectedRole] = useState<DepartmentRole | 'All'>('All');
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [runLogs, setRunLogs] = useState<RunLogEntry[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemIntegrationStatus | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Fetch all initial data
  const fetchData = useCallback(async () => {
    try {
      const [reqsRes, logsRes, statusRes] = await Promise.all([
        fetch('/api/requests'),
        fetch('/api/run-logs'),
        fetch('/api/status'),
      ]);

      if (reqsRes.ok) {
        const data = await reqsRes.json();
        setRequests(data);
      }
      if (logsRes.ok) {
        const data = await logsRes.json();
        setRunLogs(data);
      }
      if (statusRes.ok) {
        const data = await statusRes.json();
        setSystemStatus(data);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Connect to SSE for zero-latency live updates
  useEffect(() => {
    let eventSource: EventSource | null = null;

    try {
      eventSource = new EventSource('/api/events');

      eventSource.onopen = () => {
        setIsLiveConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'request_saved' && payload.data?.request) {
            const updatedReq: AccessRequest = payload.data.request;
            setRequests((prev) => {
              const idx = prev.findIndex((r) => r.id === updatedReq.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = updatedReq;
                return next;
              }
              return [updatedReq, ...prev];
            });
          } else if (payload.type === 'log_added' && payload.data?.log) {
            const newLog: RunLogEntry = payload.data.log;
            setRunLogs((prev) => [newLog, ...prev.filter((l) => l.id !== newLog.id)]);
          }
        } catch (e) {
          // ignore ping or malformed event
        }
      };

      eventSource.onerror = () => {
        setIsLiveConnected(false);
      };
    } catch (e) {
      console.warn('SSE not available, falling back to polling');
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, []);

  const handleDecision = async (
    requestId: string,
    decision: 'Approve' | 'Reject',
    notes?: string
  ) => {
    const res = await fetch(`/api/requests/${requestId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision,
        actor_name: `${selectedRole} Officer`,
        notes,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to apply decision');
    }

    const updated: AccessRequest = await res.json();
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    fetchData(); // Sync logs
  };

  const handleSubmissionSuccess = (newRequest: AccessRequest) => {
    setRequests((prev) => [newRequest, ...prev]);
    fetchData();
  };

  const handleTabChange = (tab: 'intake' | 'audit' | 'integrations' | 'approvals') => {
    if (tab === 'approvals' || tab === 'audit') {
      setPendingRole(null);
      setPendingTargetTab(tab);
      setIsPasscodeModalOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  const handlePasscodeSuccess = () => {
    setIsPasscodeModalOpen(false);
    const target = pendingTargetTab || 'approvals';
    if (target === 'approvals') {
      if (pendingRole) {
        setSelectedRole(pendingRole);
        setPendingRole(null);
      }
      setActiveTab('approvals');
    } else if (target === 'audit') {
      setActiveTab('audit');
    }
    setPendingTargetTab(null);
  };

  const handleNavigateToApprovals = (department?: string) => {
    if (department && (department === 'Security' || department === 'Facilities' || department === 'IT')) {
      setSelectedRole(department as DepartmentRole);
    }
    setPendingRole((department as DepartmentRole) || null);
    setPendingTargetTab('approvals');
    setIsPasscodeModalOpen(true);
  };

  const pendingCount = requests.filter((r) => r.status === 'Pending').length;
  const needsReviewCount = requests.filter((r) => r.status === 'Needs Review').length;

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        pendingCount={pendingCount}
        needsReviewCount={needsReviewCount}
        systemStatus={systemStatus}
        isLiveConnected={isLiveConnected}
      />

      {/* Passcode Gate Modal */}
      <PasscodeModal
        isOpen={isPasscodeModalOpen}
        onClose={() => {
          setIsPasscodeModalOpen(false);
          setPendingTargetTab(null);
        }}
        onSuccess={handlePasscodeSuccess}
        title={pendingTargetTab === 'audit' ? 'Restricted Audit Log' : 'Restricted Approvals Queue'}
        description={
          pendingTargetTab === 'audit'
            ? 'Enter the authorized passcode to view and inspect system audit logs.'
            : 'Enter the authorized passcode to view and manage the Approvals Queue.'
        }
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'intake' && (
          <IntakeForm
            requests={requests}
            onSubmissionSuccess={handleSubmissionSuccess}
            onNavigateToApprovals={handleNavigateToApprovals}
          />
        )}

        {activeTab === 'approvals' && (
          <ApprovalsTable
            requests={requests}
            selectedRole={selectedRole}
            setSelectedRole={setSelectedRole}
            onDecision={handleDecision}
          />
        )}

        {activeTab === 'audit' && (
          <RunLogViewer logs={runLogs} onRefresh={fetchData} />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsSetup systemStatus={systemStatus} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-center">
          <span className="font-medium text-slate-600">
            AccessFlow &middot; Notion + Firestore + Resend
          </span>
        </div>
      </footer>
    </div>
  );
}
