import { AccessRequest, LogAction, LogActor, RequestStatus, RunLogEntry } from '../src/types';
import { EventEmitter } from 'events';

class AccessStore extends EventEmitter {
  private requests: Map<string, AccessRequest> = new Map();
  private runLogs: RunLogEntry[] = [];

  constructor() {
    super();
    this.seedInitialData();
  }

  private seedInitialData() {
    const now = new Date();
    const isoString = (minutesAgo: number) =>
      new Date(now.getTime() - minutesAgo * 60 * 1000).toISOString();

    const sampleRequests: AccessRequest[] = [
      {
        id: 'REQ-8492',
        raw_text: 'Sarah Jenkins from Carrier HVAC needs access to Server Room B on Floor 3 for quarterly chiller unit servicing from 2 PM to 5 PM today.',
        requester: 'Sarah Jenkins',
        email: 'sarah.jenkins@carrierhvac.com',
        purpose: 'Quarterly chiller unit servicing for Server Room B',
        area: 'Server Room B (Floor 3)',
        urgency: 'Medium',
        request_type: 'Vendor Entry',
        routed_to: 'Facilities',
        ai_summary: 'Quarterly HVAC chiller servicing in Server Room B on Floor 3 today.',
        confidence: 0.95,
        status: 'Pending',
        flags: [],
        created_at: isoString(45),
        updated_at: isoString(45),
        notion_synced: true,
      },
      {
        id: 'REQ-8493',
        raw_text: 'Visiting external auditor Marcus Vance requesting temporary guest Wi-Fi access and staging room 104 credentials for compliance audit this week.',
        requester: 'Marcus Vance',
        email: 'm.vance@vanceaudit.org',
        purpose: 'Guest Wi-Fi credentials and staging room network access for audit',
        area: 'Staging Room 104 / Guest Network',
        urgency: 'Medium',
        request_type: 'Guest WiFi',
        routed_to: 'IT',
        ai_summary: 'Guest Wi-Fi and network staging access for external compliance auditor.',
        confidence: 0.92,
        status: 'Pending',
        flags: [],
        created_at: isoString(30),
        updated_at: isoString(30),
        notion_synced: true,
      },
      {
        id: 'REQ-8494',
        raw_text: 'Need badge clearance for delivery driver dropping off heavy laboratory equipment at Loading Dock Bay 2 right now.',
        requester: 'Loading Dock Attendant',
        email: 'dock.team@campus.edu',
        purpose: 'Delivery driver clearance for heavy equipment drop-off',
        area: 'Loading Dock Bay 2',
        urgency: 'High',
        request_type: 'Visitor Access',
        routed_to: 'Security',
        ai_summary: 'Urgent gate clearance for equipment delivery driver at Loading Dock Bay 2.',
        confidence: 0.88,
        status: 'Pending',
        flags: [],
        created_at: isoString(15),
        updated_at: isoString(15),
        notion_synced: true,
      },
      {
        id: 'REQ-8495',
        raw_text: 'Someone said I should get access to the building tomorrow. Need keys ASAP.',
        requester: '',
        email: 'unknown.user@external.com',
        purpose: 'Unspecified building access',
        area: '',
        urgency: 'High',
        request_type: 'General Access',
        routed_to: 'Security',
        ai_summary: 'Vague building key request with missing location and unverified identity.',
        confidence: 0.42,
        status: 'Needs Review',
        flags: [
          'Low confidence score (42%)',
          'Missing requester name',
          'Missing target area / location',
        ],
        created_at: isoString(8),
        updated_at: isoString(8),
        notion_synced: true,
      },
    ];

    sampleRequests.forEach((req) => {
      this.requests.set(req.id, req);

      this.runLogs.push({
        id: `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        timestamp: req.created_at,
        request_id: req.id,
        action: 'Received',
        actor: 'Human',
        status: 'Received',
        details: `Request received from ${req.requester || 'Anonymous'} (${req.email})`,
        notion_synced: true,
      });

      this.runLogs.push({
        id: `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        timestamp: req.created_at,
        request_id: req.id,
        action: 'Parsed',
        actor: 'AI',
        status: req.status,
        details: `Parsed with ${Math.round(req.confidence * 100)}% confidence: ${req.ai_summary}`,
        notion_synced: true,
      });

      this.runLogs.push({
        id: `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        timestamp: req.created_at,
        request_id: req.id,
        action: 'Routed',
        actor: 'AI',
        status: req.status,
        details: `Routed to ${req.routed_to} department queue`,
        notion_synced: true,
      });
    });
  }

  public getAllRequests(): AccessRequest[] {
    return Array.from(this.requests.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  public getRequestById(id: string): AccessRequest | undefined {
    return this.requests.get(id);
  }

  public getAllRunLogs(): RunLogEntry[] {
    return [...this.runLogs].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  public saveRequest(request: AccessRequest): void {
    this.requests.set(request.id, request);
    this.emit('change', { type: 'request_saved', request });
  }

  public recordLog(
    requestId: string,
    action: LogAction,
    actor: LogActor,
    status: string,
    details?: string,
    notionSynced: boolean = false,
    timestamp?: string
  ): RunLogEntry {
    const entry: RunLogEntry = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: timestamp || new Date().toISOString(),
      request_id: requestId,
      action,
      actor,
      status,
      details,
      notion_synced: notionSynced,
    };
    this.runLogs.push(entry);
    this.emit('change', { type: 'log_added', log: entry });
    return entry;
  }
}

export const store = new AccessStore();
