import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { store } from './server/store';
import { parseAccessRequest } from './server/gemini';
import {
  isNotionConfigured,
  updateRequestInNotion,
  writeRequestToNotion,
  writeRunLogToNotion,
} from './server/notion';
import { sendDecisionEmail } from './server/resend';
import { AccessRequest, SystemIntegrationStatus } from './src/types';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// ──────────────────────────────────────────────
// Real-time SSE Stream
// ──────────────────────────────────────────────
const sseClients = new Set<express.Response>();

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send initial ping
  res.write(`data: ${JSON.stringify({ type: 'connected', time: new Date().toISOString() })}\n\n`);

  sseClients.add(res);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

function broadcastEvent(eventType: string, payload: any) {
  const data = JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() });
  for (const client of sseClients) {
    client.write(`data: ${data}\n\n`);
  }
}

// Forward store changes to SSE clients
store.on('change', (change) => {
  broadcastEvent(change.type, change);
});

// ──────────────────────────────────────────────
// Passcode Verification Gate
// ──────────────────────────────────────────────
app.post('/api/verify-passcode', (req, res) => {
  const { passcode } = req.body;
  const configuredPasscode = (process.env.APPROVALS_PASSCODE || 'admin123').trim();
  
  if (typeof passcode === 'string' && passcode.trim() === configuredPasscode) {
    return res.json({ success: true });
  }
  
  return res.status(401).json({ success: false, error: 'Incorrect passcode' });
});

// ──────────────────────────────────────────────
// System Status / Diagnostics
// ──────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  const notionStatus = isNotionConfigured();
  const status: SystemIntegrationStatus = {
    gemini_configured: !!process.env.GEMINI_API_KEY,
    notion_configured: notionStatus.hasKey,
    notion_requests_db_configured: notionStatus.hasRequestsDb,
    notion_run_log_db_configured: notionStatus.hasRunLogDb,
    resend_configured: !!process.env.RESEND_API_KEY,
    resend_from_email: process.env.RESEND_FROM_EMAIL || 'AccessFlow System <onboarding@resend.dev>',
  };
  res.json(status);
});

// ──────────────────────────────────────────────
// Get Requests & Run Logs
// ──────────────────────────────────────────────
app.get('/api/requests', (req, res) => {
  res.json(store.getAllRequests());
});

app.get('/api/run-logs', (req, res) => {
  res.json(store.getAllRunLogs());
});

// ──────────────────────────────────────────────
// 1. INTAKE & AI PARSING PIPELINE
// ──────────────────────────────────────────────
app.post('/api/requests', async (req, res) => {
  try {
    const { raw_text, requester_name, requester_email } = req.body;

    if (!raw_text || typeof raw_text !== 'string' || !raw_text.trim()) {
      return res.status(400).json({ error: 'Request description is required.' });
    }

    const trimmedRawText = raw_text.trim();
    const trimmedName = (requester_name || '').trim();
    const trimmedEmail = (requester_email || '').trim();

    // 1. Generate unique Request ID and Server Timestamp
    const requestId = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const receivedTime = new Date().toISOString();

    // 2. Immediate Run Log event: "Received"
    const receivedLog = store.recordLog(
      requestId,
      'Received',
      'Human',
      'Received',
      `Access request received from ${trimmedName || 'Anonymous'} (${trimmedEmail || 'no-email'})`,
      false,
      receivedTime
    );
    writeRunLogToNotion(receivedLog).then((resNotion) => {
      if (resNotion.success) receivedLog.notion_synced = true;
    });

    // 3. Server-side AI Processing via Gemini
    const { parsed, status, flags } = await parseAccessRequest(
      trimmedRawText,
      trimmedName,
      trimmedEmail
    );

    const parsedTime = new Date().toISOString();

    // 4. Run Log event: "Parsed"
    const parsedLog = store.recordLog(
      requestId,
      'Parsed',
      'AI',
      status,
      `AI parsed with ${Math.round(parsed.confidence * 100)}% confidence: "${parsed.ai_summary}" [Flags: ${flags.join(', ') || 'None'}]`,
      false,
      parsedTime
    );
    writeRunLogToNotion(parsedLog).then((resNotion) => {
      if (resNotion.success) parsedLog.notion_synced = true;
    });

    // 5. Run Log event: "Routed"
    const routedTime = new Date().toISOString();
    const routedLog = store.recordLog(
      requestId,
      'Routed',
      'AI',
      status,
      `Routed to [${parsed.routed_to}] queue. Urgency: ${parsed.urgency}. Initial status: ${status}`,
      false,
      routedTime
    );
    writeRunLogToNotion(routedLog).then((resNotion) => {
      if (resNotion.success) routedLog.notion_synced = true;
    });

    // 6. Build final Request document
    const newRequest: AccessRequest = {
      id: requestId,
      raw_text: trimmedRawText,
      requester: parsed.requester || trimmedName || '',
      email: trimmedEmail,
      purpose: parsed.purpose,
      area: parsed.area,
      urgency: parsed.urgency,
      request_type: parsed.request_type,
      routed_to: parsed.routed_to,
      ai_summary: parsed.ai_summary,
      confidence: parsed.confidence,
      status,
      flags,
      created_at: receivedTime,
      updated_at: routedTime,
      notion_synced: false,
    };

    // 7. Dual Write to Store (UI / Firestore equivalent) & Notion Requests DB
    store.saveRequest(newRequest);

    writeRequestToNotion(newRequest).then((notionResult) => {
      if (notionResult.success) {
        newRequest.notion_synced = true;
        newRequest.notion_page_id = notionResult.pageId;
        store.saveRequest(newRequest);
      } else {
        newRequest.notion_error = notionResult.error;
        store.saveRequest(newRequest);
      }
    });

    return res.status(201).json(newRequest);
  } catch (error: any) {
    console.error('[API] /api/requests error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error processing intake' });
  }
});

// ──────────────────────────────────────────────
// 2. HUMAN DECISION & REAL EMAIL ACTION PIPELINE
// ──────────────────────────────────────────────
app.post('/api/requests/:id/decision', async (req, res) => {
  try {
    const { id } = req.params;
    const { decision, actor_name, notes } = req.body;

    if (decision !== 'Approve' && decision !== 'Reject') {
      return res.status(400).json({ error: 'Decision must be either "Approve" or "Reject".' });
    }

    const request = store.getRequestById(id);
    if (!request) {
      return res.status(404).json({ error: `Request ${id} not found.` });
    }

    if (request.status === 'Approved' || request.status === 'Rejected') {
      return res.status(400).json({
        error: `Request has already been ${request.status.toLowerCase()} and cannot be modified.`,
      });
    }

    const decisionTime = new Date().toISOString();
    const actor = actor_name || 'Front Desk Officer';
    const newStatus = decision === 'Approve' ? 'Approved' : 'Rejected';
    const actionName = decision === 'Approve' ? 'Approved' : 'Rejected';

    // 1. Record Decision Log
    const decisionLog = store.recordLog(
      request.id,
      actionName,
      'Human',
      newStatus,
      `Request was officially ${newStatus.toUpperCase()} by ${actor}.${notes ? ` Notes: "${notes}"` : ''}`,
      false,
      decisionTime
    );
    writeRunLogToNotion(decisionLog).then((resNotion) => {
      if (resNotion.success) decisionLog.notion_synced = true;
    });

    // 2. Update Request object
    request.status = newStatus;
    request.decision_by = actor;
    request.decision_at = decisionTime;
    request.decision_notes = notes || undefined;
    request.updated_at = decisionTime;

    // Update Notion Requests database
    if (request.notion_page_id) {
      updateRequestInNotion(request.notion_page_id, newStatus, notes);
    }

    // 3. Real Email send via Resend API
    console.log(`[Decision] Processing ${decision} for Request ${request.id}. Requester: "${request.requester}", Email: "${request.email || 'NONE'}"`);
    console.log(`[Resend Env Check] RESEND_API_KEY present: ${!!(process.env.RESEND_API_KEY || process.env.RESEND_TOKEN)}, RESEND_FROM_EMAIL present: ${!!process.env.RESEND_FROM_EMAIL} (${process.env.RESEND_FROM_EMAIL || 'default: onboarding@resend.dev'})`);

    const emailResult = await sendDecisionEmail(request, decision, actor, notes);

    request.email_status = emailResult.success ? 'Sent' : 'Failed';
    if (!emailResult.success && emailResult.error) {
      request.email_error = emailResult.error;
      console.error(`[Resend Error] Notification failed for ${request.id}: ${emailResult.error}`);
    }
    if (emailResult.success) {
      request.email_sent_at = new Date().toISOString();
      console.log(`[Resend Success] Notification sent for ${request.id}. Message ID: ${emailResult.id}`);
    }

    // 4. Run Log event: "Notified"
    const notifyTime = new Date().toISOString();
    const notifyStatus = emailResult.success ? 'Approved' : 'Needs Review';
    const notifyDetails = emailResult.success
      ? `Notification email successfully dispatched to ${request.email || process.env.USER_EMAIL} via Resend. Message ID: ${emailResult.id}`
      : `Email notification failed: ${emailResult.error}`;

    const notifyLog = store.recordLog(
      request.id,
      'Notified',
      'AI',
      notifyStatus,
      notifyDetails,
      false,
      notifyTime
    );
    writeRunLogToNotion(notifyLog).then((resNotion) => {
      if (resNotion.success) notifyLog.notion_synced = true;
    });

    // Save final state in Store
    store.saveRequest(request);

    return res.json({
      ...request,
      email_result: emailResult,
    });
  } catch (error: any) {
    console.error('[API] /api/requests/:id/decision error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error processing decision' });
  }
});

// ──────────────────────────────────────────────
// Vite Middleware / Static Server
// ──────────────────────────────────────────────
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AccessFlow server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
