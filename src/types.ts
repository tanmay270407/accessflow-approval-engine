export type UrgencyLevel = 'Low' | 'Medium' | 'High';
export type DepartmentRole = 'Security' | 'Facilities' | 'IT';
export type RequestStatus = 'Pending' | 'Needs Review' | 'Approved' | 'Rejected';
export type LogAction = 'Received' | 'Parsed' | 'Routed' | 'Approved' | 'Rejected' | 'Notified';
export type LogActor = 'AI' | 'Human';

export interface AIParsedResult {
  requester: string;
  purpose: string;
  area: string;
  urgency: UrgencyLevel;
  request_type: string;
  routed_to: DepartmentRole;
  ai_summary: string;
  confidence: number;
}

export interface AccessRequest {
  id: string;
  raw_text: string;
  requester: string;
  email: string;
  purpose: string;
  area: string;
  urgency: UrgencyLevel;
  request_type: string;
  routed_to: DepartmentRole;
  ai_summary: string;
  confidence: number;
  status: RequestStatus;
  flags: string[];
  created_at: string;
  updated_at: string;
  decision_by?: string;
  decision_at?: string;
  decision_notes?: string;
  notion_page_id?: string;
  notion_synced?: boolean;
  notion_error?: string;
  email_status?: 'Pending' | 'Sent' | 'Failed' | 'Skipped';
  email_error?: string;
  email_sent_at?: string;
}

export interface RunLogEntry {
  id: string;
  timestamp: string;
  request_id: string;
  action: LogAction;
  actor: LogActor;
  status: string;
  details?: string;
  notion_log_id?: string;
  notion_synced?: boolean;
}

export interface SystemIntegrationStatus {
  gemini_configured: boolean;
  notion_configured: boolean;
  notion_requests_db_configured: boolean;
  notion_run_log_db_configured: boolean;
  resend_configured: boolean;
  resend_from_email?: string;
}

export interface IntakeSubmission {
  raw_text: string;
  requester_name: string;
  requester_email: string;
}

export interface DecisionPayload {
  decision: 'Approve' | 'Reject';
  actor_name?: string;
  notes?: string;
}
