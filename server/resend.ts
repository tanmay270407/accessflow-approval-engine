import { AccessRequest } from '../src/types';

export function isResendConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY || process.env.RESEND_TOKEN);
}

function getSenderAddress(): string {
  const custom = process.env.RESEND_FROM_EMAIL?.trim();
  if (custom && custom.length > 0) {
    // If user provided an email without display name or with quotes, clean it
    if (custom.includes('<') && custom.includes('>')) {
      return custom;
    }
    return `AccessFlow <${custom}>`;
  }
  // Standard Resend default verified sender
  return 'AccessFlow <onboarding@resend.dev>';
}

function extractValidEmails(input?: string): string[] {
  if (!input) return [];
  const parts = input.split(/[,;\s]+/);
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const valid: string[] = [];
  for (const part of parts) {
    const clean = part.replace(/[<>()[\]]/g, '').trim();
    if (emailRegex.test(clean) && !valid.includes(clean)) {
      valid.push(clean);
    }
  }
  return valid;
}

export async function sendDecisionEmail(
  request: AccessRequest,
  decision: 'Approve' | 'Reject',
  actorName: string = 'Operations Team',
  decisionNotes?: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || process.env.RESEND_TOKEN || '').trim();

  if (!apiKey) {
    console.warn('[Resend] RESEND_API_KEY not configured. Email notification skipped.');
    return {
      success: false,
      error: 'RESEND_API_KEY secret is not set in environment.',
    };
  }

  let recipients = extractValidEmails(request.email);
  if (recipients.length === 0) {
    // Try extracting from raw text if any email was mentioned
    recipients = extractValidEmails(request.raw_text);
  }

  // If no recipient or testing with dummy email, use account owner email as fallback
  const accountOwner = process.env.USER_EMAIL?.trim();
  if (recipients.length === 0 && accountOwner) {
    recipients = [accountOwner];
  }

  if (recipients.length === 0) {
    console.warn(`[Resend] Invalid or missing recipient email for request ${request.id}`);
    return {
      success: false,
      error: 'Requester email is invalid or missing.',
    };
  }

  const isApproved = decision === 'Approve';
  const subject = isApproved
    ? `[Approved] Access Request Confirmed: ${request.id}`
    : `[Declined] Access Request Update: ${request.id}`;

  const fromSender = getSenderAddress();

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; background-color: #f8fafc; margin: 0; padding: 24px; }
    .container { max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .header { padding: 24px; background: ${isApproved ? '#065f46' : '#991b1b'}; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .content { padding: 24px; line-height: 1.6; }
    .status-badge { display: inline-block; padding: 4px 12px; font-size: 13px; font-weight: 600; border-radius: 9999px; background: ${isApproved ? '#d1fae5' : '#fee2e2'}; color: ${isApproved ? '#065f46' : '#991b1b'}; margin-bottom: 16px; }
    .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px; }
    .meta-row { margin-bottom: 8px; }
    .footer { padding: 16px 24px; background: #f1f5f9; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>AccessFlow Notification</h1>
    </div>
    <div class="content">
      <div class="status-badge">${isApproved ? 'APPROVED' : 'DECLINED'}</div>
      <p>Hello <strong>${request.requester || 'Requester'}</strong>,</p>

      ${
        isApproved
          ? `<p>Your access request has been officially <strong>approved</strong> by the ${request.routed_to} department. You may now proceed with your planned visit or access.</p>`
          : `<p>Thank you for submitting your access request. Following operational review by the ${request.routed_to} department, your request has been <strong>declined</strong> at this time.</p>`
      }

      <div class="meta-box">
        <div class="meta-row"><strong>Request ID:</strong> ${request.id}</div>
        <div class="meta-row"><strong>Target Area / Room:</strong> ${request.area || 'General Facility'}</div>
        <div class="meta-row"><strong>Purpose:</strong> ${request.purpose || request.raw_text}</div>
        <div class="meta-row"><strong>Department:</strong> ${request.routed_to}</div>
        <div class="meta-row"><strong>Reviewed By:</strong> ${actorName}</div>
        ${decisionNotes ? `<div class="meta-row"><strong>Officer Notes:</strong> ${decisionNotes}</div>` : ''}
      </div>

      ${
        isApproved
          ? `<p>Please present this confirmation email or check in with front-desk security upon arrival if an escort or physical badge is required.</p>`
          : `<p>If you believe this determination was made in error or if your requirements have changed, please contact the front desk or submit an updated request with additional operational details.</p>`
      }

      <p>Best regards,<br><strong>AccessFlow Administration</strong></p>
    </div>
    <div class="footer">
      Automated notification issued at ${new Date().toISOString()} via AccessFlow System of Record.
    </div>
  </div>
</body>
</html>
`;

  const textContent = `
AccessFlow - Access Request ${isApproved ? 'Approved' : 'Declined'}

Hello ${request.requester || 'Requester'},

${
  isApproved
    ? `Your access request has been approved by the ${request.routed_to} department.`
    : `Your access request has been declined by the ${request.routed_to} department.`
}

Request Details:
- Request ID: ${request.id}
- Target Area: ${request.area || 'General Facility'}
- Purpose: ${request.purpose || request.raw_text}
- Department: ${request.routed_to}
- Reviewed by: ${actorName}

Best regards,
AccessFlow Administration
`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromSender,
        to: recipients,
        subject,
        html: htmlContent,
        text: textContent,
      }),
    });

    const responseData: any = await res.json();

    if (!res.ok) {
      console.warn(`[Resend] Primary send to ${recipients.join(', ')} failed (${res.status}):`, responseData);

      // Handle Resend free tier restriction: if sending to unverified domain or sandbox limitation,
      // fallback to sending to the registered account owner email
      if (accountOwner && !recipients.includes(accountOwner)) {
        console.log(`[Resend] Retrying delivery via Sandbox relay to ${accountOwner}...`);
        const fallbackRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'AccessFlow <onboarding@resend.dev>',
            to: [accountOwner],
            subject: `[Sandbox Relay for ${recipients.join(', ')}] ${subject}`,
            html: htmlContent,
            text: textContent,
          }),
        });

        if (fallbackRes.ok) {
          const fallbackData: any = await fallbackRes.json();
          console.log(`[Resend] Fallback delivery successful to ${accountOwner} (ID: ${fallbackData.id})`);
          return {
            success: true,
            id: fallbackData.id,
          };
        }
      }

      return {
        success: false,
        error: responseData?.message || responseData?.error || `HTTP ${res.status}`,
      };
    }

    console.log(`[Resend] Successfully sent email to ${recipients.join(', ')} (Email ID: ${responseData.id})`);
    return {
      success: true,
      id: responseData.id,
    };
  } catch (err: any) {
    console.error('[Resend] Error sending email:', err?.message || err);
    return {
      success: false,
      error: err?.message || 'Network error delivering email',
    };
  }
}
