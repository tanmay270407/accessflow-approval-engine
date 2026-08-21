import { AccessRequest, LogAction, LogActor, RequestStatus, RunLogEntry } from '../src/types';

const NOTION_API_VERSION = '2022-06-28';

function getNotionHeaders() {
  const apiKey = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
  if (!apiKey) return null;
  return {
    Authorization: `Bearer ${apiKey.trim()}`,
    'Notion-Version': NOTION_API_VERSION,
    'Content-Type': 'application/json',
  };
}

export function isNotionConfigured(): {
  hasKey: boolean;
  hasRequestsDb: boolean;
  hasRunLogDb: boolean;
} {
  const apiKey = !!(process.env.NOTION_API_KEY || process.env.NOTION_TOKEN);
  const requestsDb = !!process.env.NOTION_REQUESTS_DATABASE_ID;
  const runLogDb = !!process.env.NOTION_RUN_LOG_DATABASE_ID;
  return {
    hasKey: apiKey,
    hasRequestsDb: requestsDb,
    hasRunLogDb: runLogDb,
  };
}

// In-memory cache for database schemas so we only fetch them once
const schemaCache: Record<string, Record<string, { name: string; type: string }>> = {};

async function getDatabaseProperties(databaseId: string, headers: any): Promise<Record<string, { name: string; type: string }>> {
  const cleanId = databaseId.replace(/-/g, '').trim();
  if (schemaCache[cleanId]) {
    return schemaCache[cleanId];
  }

  try {
    const res = await fetch(`https://api.notion.com/v1/databases/${cleanId}`, { headers });
    if (res.ok) {
      const data: any = await res.json();
      const props: Record<string, { name: string; type: string }> = {};
      for (const [propName, propDef] of Object.entries<any>(data.properties || {})) {
        const normalized = propName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        props[normalized] = { name: propName, type: propDef.type };
      }
      schemaCache[cleanId] = props;
      return props;
    }
  } catch (err) {
    console.warn('[Notion] Failed to fetch database schema:', err);
  }
  return {};
}

/**
 * Write a new access request to the Notion "Requests" database.
 */
export async function writeRequestToNotion(
  request: AccessRequest
): Promise<{ success: boolean; pageId?: string; error?: string }> {
  const headers = getNotionHeaders();
  const databaseId = process.env.NOTION_REQUESTS_DATABASE_ID;

  if (!headers || !databaseId) {
    return {
      success: false,
      error: 'Notion API key or NOTION_REQUESTS_DATABASE_ID not configured.',
    };
  }

  try {
    const cleanDbId = databaseId.replace(/-/g, '').trim();
    const dbSchema = await getDatabaseProperties(cleanDbId, headers);

    const properties: Record<string, any> = {};

    // Helper to safely assign property based on discovered schema
    const setProp = (keyVariants: string[], valueObjBuilder: (type: string) => any) => {
      for (const variant of keyVariants) {
        const normalized = variant.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (dbSchema[normalized]) {
          const { name, type } = dbSchema[normalized];
          const val = valueObjBuilder(type);
          if (val !== undefined) {
            properties[name] = val;
            return;
          }
        }
      }
    };

    // If schema was successfully fetched, construct exact properties
    if (Object.keys(dbSchema).length > 0) {
      // Title property
      setProp(['name', 'title', 'request'], (type) => {
        if (type === 'title') {
          return { title: [{ text: { content: `${request.requester || 'Request'} - ${request.purpose || request.request_type || request.id}` } }] };
        }
      });

      // Request ID
      setProp(['requestid', 'id', 'reqid'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.id } }] };
        if (type === 'title') return { title: [{ text: { content: request.id } }] };
      });

      // Requester
      setProp(['requester', 'requestername', 'name'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.requester || 'N/A' } }] };
        if (type === 'title') return { title: [{ text: { content: request.requester || 'N/A' } }] };
      });

      // Email
      setProp(['email', 'requesteremail'], (type) => {
        if (type === 'email') return { email: request.email || null };
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.email || '' } }] };
      });

      // Area
      setProp(['area', 'location', 'targetarea'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.area || 'N/A' } }] };
        if (type === 'select') return { select: { name: request.area || 'N/A' } };
      });

      // Purpose
      setProp(['purpose', 'reason', 'description'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: (request.purpose || request.raw_text).slice(0, 1900) } }] };
      });

      // Request Type
      setProp(['requesttype', 'type', 'category'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.request_type || 'Access' } }] };
        if (type === 'select') return { select: { name: request.request_type || 'Access' } };
      });

      // Routed To
      setProp(['routedto', 'department', 'role'], (type) => {
        if (type === 'select') return { select: { name: request.routed_to } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.routed_to } }] };
      });

      // Urgency
      setProp(['urgency', 'priority'], (type) => {
        if (type === 'select') return { select: { name: request.urgency } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.urgency } }] };
      });

      // Status
      setProp(['status', 'state'], (type) => {
        if (type === 'select') return { select: { name: request.status } };
        if (type === 'status') return { status: { name: request.status } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: request.status } }] };
      });

      // AI Summary
      setProp(['aisummary', 'summary'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: (request.ai_summary || '').slice(0, 1900) } }] };
      });

      // Confidence
      setProp(['confidence', 'score'], (type) => {
        if (type === 'number') return { number: Math.round(request.confidence * 100) / 100 };
      });

      // Created At
      setProp(['createdat', 'created', 'date', 'timestamp'], (type) => {
        if (type === 'date') return { date: { start: request.created_at } };
      });
    } else {
      // Generic fallback payload if schema fetch failed
      properties['Name'] = {
        title: [{ text: { content: `${request.requester || 'Request'} - ${request.id}` } }],
      };
      properties['Status'] = { select: { name: request.status } };
    }

    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        parent: { database_id: cleanDbId },
        properties,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.warn(`[Notion] Failed to create request page (${res.status}):`, errBody);
      return await writeRequestMinimalFallback(request, cleanDbId, headers, errBody);
    }

    const data: any = await res.json();
    console.log(`[Notion] Successfully written request ${request.id} to page ${data.id}`);
    return { success: true, pageId: data.id };
  } catch (err: any) {
    console.error('[Notion] Error writing request:', err?.message || err);
    return { success: false, error: err?.message || 'Network error writing to Notion' };
  }
}

async function writeRequestMinimalFallback(
  request: AccessRequest,
  databaseId: string,
  headers: any,
  originalError: string
): Promise<{ success: boolean; pageId?: string; error?: string }> {
  try {
    const minimalPayload = {
      parent: { database_id: databaseId },
      properties: {
        Name: {
          title: [
            {
              text: {
                content: `[${request.routed_to}] ${request.requester || 'Request'} - ${request.id}`,
              },
            },
          ],
        },
      },
      children: [
        {
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [
              {
                type: 'text',
                text: {
                  content: `Status: ${request.status} | Urgency: ${request.urgency} | Routed: ${request.routed_to}\nRequester: ${request.requester} (${request.email})\nArea: ${request.area}\nSummary: ${request.ai_summary}\nConfidence: ${Math.round(request.confidence * 100)}%`,
                },
              },
            ],
          },
        },
      ],
    };

    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers,
      body: JSON.stringify(minimalPayload),
    });

    if (res.ok) {
      const data: any = await res.json();
      console.log(`[Notion] Fallback write succeeded for ${request.id} -> ${data.id}`);
      return { success: true, pageId: data.id };
    }
    return { success: false, error: originalError };
  } catch (err: any) {
    return { success: false, error: originalError };
  }
}

/**
 * Update request status in Notion (Approved / Rejected / Needs Review)
 */
export async function updateRequestInNotion(
  pageId: string,
  status: RequestStatus,
  decisionNotes?: string
): Promise<{ success: boolean; error?: string }> {
  const headers = getNotionHeaders();
  if (!headers || !pageId) {
    return { success: false, error: 'Notion credentials or pageId missing' };
  }

  try {
    const res = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        properties: {
          Status: {
            select: { name: status },
          },
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.warn(`[Notion] Update status failed (${res.status}):`, text);
      return { success: false, error: text };
    }

    return { success: true };
  } catch (err: any) {
    console.error('[Notion] Error updating request status:', err?.message || err);
    return { success: false, error: err?.message };
  }
}

/**
 * Write a new audit row to the Notion "Run Log" database.
 */
export async function writeRunLogToNotion(
  entry: RunLogEntry
): Promise<{ success: boolean; logId?: string; error?: string }> {
  const headers = getNotionHeaders();
  const databaseId = process.env.NOTION_RUN_LOG_DATABASE_ID;

  if (!headers || !databaseId) {
    return {
      success: false,
      error: 'Notion API key or NOTION_RUN_LOG_DATABASE_ID not configured.',
    };
  }

  try {
    const cleanDbId = databaseId.replace(/-/g, '').trim();
    const dbSchema = await getDatabaseProperties(cleanDbId, headers);

    const properties: Record<string, any> = {};

    const setProp = (keyVariants: string[], valueObjBuilder: (type: string) => any) => {
      for (const variant of keyVariants) {
        const normalized = variant.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (dbSchema[normalized]) {
          const { name, type } = dbSchema[normalized];
          const val = valueObjBuilder(type);
          if (val !== undefined) {
            properties[name] = val;
            return;
          }
        }
      }
    };

    if (Object.keys(dbSchema).length > 0) {
      // Title
      setProp(['name', 'title', 'event', 'action'], (type) => {
        if (type === 'title') {
          return { title: [{ text: { content: `[${entry.action}] ${entry.request_id} - ${entry.actor}` } }] };
        }
      });

      // Request ID
      setProp(['requestid', 'id', 'reqid'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: entry.request_id } }] };
        if (type === 'title') return { title: [{ text: { content: entry.request_id } }] };
      });

      // Timestamp
      setProp(['timestamp', 'date', 'time', 'createdat'], (type) => {
        if (type === 'date') return { date: { start: entry.timestamp } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: entry.timestamp } }] };
      });

      // Action
      setProp(['action', 'event', 'operation'], (type) => {
        if (type === 'select') return { select: { name: entry.action } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: entry.action } }] };
      });

      // Actor
      setProp(['actor', 'user', 'by'], (type) => {
        if (type === 'select') return { select: { name: entry.actor } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: entry.actor } }] };
      });

      // Status
      setProp(['status', 'state'], (type) => {
        if (type === 'select') return { select: { name: entry.status } };
        if (type === 'status') return { status: { name: entry.status } };
        if (type === 'rich_text') return { rich_text: [{ text: { content: entry.status } }] };
      });

      // Details
      setProp(['details', 'notes', 'comment', 'description'], (type) => {
        if (type === 'rich_text') return { rich_text: [{ text: { content: (entry.details || '').slice(0, 1900) } }] };
      });
    } else {
      properties['Name'] = {
        title: [{ text: { content: `[${entry.action}] ${entry.request_id} - ${entry.actor}` } }],
      };
    }

    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        parent: { database_id: cleanDbId },
        properties,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.warn(`[Notion] Run log write failed (${res.status}):`, errBody);
      return await writeRunLogMinimalFallback(entry, cleanDbId, headers, errBody);
    }

    const data: any = await res.json();
    console.log(`[Notion] Log entry ${entry.action} written to page ${data.id}`);
    return { success: true, logId: data.id };
  } catch (err: any) {
    console.error('[Notion] Error writing run log:', err?.message || err);
    return { success: false, error: err?.message };
  }
}

async function writeRunLogMinimalFallback(
  entry: RunLogEntry,
  databaseId: string,
  headers: any,
  originalError: string
): Promise<{ success: boolean; logId?: string; error?: string }> {
  try {
    const fallbackPayload = {
      parent: { database_id: databaseId },
      properties: {
        Name: {
          title: [
            {
              text: {
                content: `${entry.timestamp} | ${entry.action} | ${entry.request_id} (${entry.actor}) -> ${entry.status}`,
              },
            },
          ],
        },
      },
    };
    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers,
      body: JSON.stringify(fallbackPayload),
    });

    if (res.ok) {
      const data: any = await res.json();
      return { success: true, logId: data.id };
    }
    return { success: false, error: originalError };
  } catch {
    return { success: false, error: originalError };
  }
}
