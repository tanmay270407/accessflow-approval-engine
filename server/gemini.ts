import { GoogleGenAI, Type } from '@google/genai';
import { AIParsedResult, DepartmentRole, RequestStatus, UrgencyLevel } from '../src/types';

let genAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

export interface ParseResultOutput {
  parsed: AIParsedResult;
  status: RequestStatus;
  flags: string[];
  isFallback: boolean;
}

export async function parseAccessRequest(
  rawText: string,
  providedRequesterName: string,
  providedRequesterEmail: string
): Promise<ParseResultOutput> {
  const ai = getGenAI();

  if (!ai) {
    console.warn('[Gemini] GEMINI_API_KEY is not configured. Using fallback parsing.');
    return buildFallbackResult(rawText, providedRequesterName, 'AI parsing skipped — GEMINI_API_KEY not configured');
  }

  const prompt = `You are the AI routing and analysis engine for AccessFlow, an access and request automation system for front-desk/admin operations.
Analyze the following free-text access request and extract structured information according to strict guidelines.

Provided Requester Name: "${providedRequesterName || ''}"
Provided Requester Email: "${providedRequesterEmail || ''}"
Request Free-Text Description:
"""
${rawText}
"""

Routing Rules (MUST follow):
1. Physical access, vendor entry, visitor passes, security badges, escort requests, gate passes -> "Security"
2. Network access, guest Wi-Fi, systems, software permissions, VPN, server accounts -> "IT"
3. Space reservations, lab access, equipment setup, keycards for rooms/offices, HVAC/repairs, facility maintenance -> "Facilities"

Urgency Rules:
- "High": Urgent emergencies, immediate today/safety/critical business blocking needs.
- "Medium": Scheduled for this week or standard operational needs.
- "Low": Future planning, routine non-urgent inquiries.

Field Strictness:
- "requester": Use the requester name. If provided name is given, use it, or extract from text. If entirely absent/unknown, return empty string "".
- "area": The specific physical room, building, system, or lab. If not specified in text, DO NOT GUESS — return empty string "".
- "purpose": The specific reason or project for access.
- "request_type": A short 2-4 word category name (e.g. "Vendor Entry", "Guest WiFi", "Lab Access", "Equipment Setup", "Security Escort"). If unclear, return empty string "".
- "routed_to": Exactly one of "Security", "Facilities", or "IT".
- "ai_summary": A concise single-line human-readable summary of the request.
- "confidence": A float from 0.0 to 1.0 representing how confident you are in the extracted information and routing. If details are ambiguous, missing, or contradictory, lower the confidence accordingly (e.g. below 0.6).

Return ONLY the JSON object.`;

  try {
    let response;
    // Prefer highly-available gemini-2.5-flash and gemini-3.7-flash with fallback
    const modelsToTry = ['gemini-2.5-flash', 'gemini-3.7-flash', 'gemini-2.5-pro'];
    let lastError: any = null;

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  requester: { type: Type.STRING, description: 'Requester name' },
                  purpose: { type: Type.STRING, description: 'Purpose or reason for access' },
                  area: { type: Type.STRING, description: 'Target room, building, lab, or system' },
                  urgency: {
                    type: Type.STRING,
                    enum: ['Low', 'Medium', 'High'],
                    description: 'Urgency level',
                  },
                  request_type: { type: Type.STRING, description: 'Category e.g. Vendor Entry, Guest WiFi' },
                  routed_to: {
                    type: Type.STRING,
                    enum: ['Security', 'Facilities', 'IT'],
                    description: 'Department routing',
                  },
                  ai_summary: { type: Type.STRING, description: 'One line human readable summary' },
                  confidence: { type: Type.NUMBER, description: 'Confidence score between 0 and 1' },
                },
                required: [
                  'requester',
                  'purpose',
                  'area',
                  'urgency',
                  'request_type',
                  'routed_to',
                  'ai_summary',
                  'confidence',
                ],
              },
            },
          });
          if (response?.text) break;
        } catch (err: any) {
          lastError = err;
          // If 503/429, wait briefly and retry or try next model
          if (attempt === 0 && (err?.status === 503 || err?.message?.includes('503') || err?.message?.includes('high demand'))) {
            await new Promise((resolve) => setTimeout(resolve, 400));
            continue;
          }
          console.warn(`[Gemini] Model ${model} (attempt ${attempt + 1}) encountered error: ${err?.message || err}`);
          break;
        }
      }
      if (response?.text) break;
    }

    const text = response?.text;
    if (!text) {
      throw lastError || new Error('Empty response from Gemini API');
    }

    const data = JSON.parse(text) as AIParsedResult;

    // Sanitize values
    const sanitizedRequester = (data.requester || providedRequesterName || '').trim();
    const sanitizedArea = (data.area || '').trim();
    const sanitizedRequestType = (data.request_type || '').trim();
    const sanitizedPurpose = (data.purpose || rawText.slice(0, 100)).trim();
    const validUrgency: UrgencyLevel = ['Low', 'Medium', 'High'].includes(data.urgency)
      ? (data.urgency as UrgencyLevel)
      : 'Medium';
    const validRoutedTo: DepartmentRole = ['Security', 'Facilities', 'IT'].includes(data.routed_to)
      ? (data.routed_to as DepartmentRole)
      : inferDepartment(rawText);
    const confidence = typeof data.confidence === 'number' ? Math.max(0, Math.min(1, data.confidence)) : 0.5;
    const aiSummary = data.ai_summary ? data.ai_summary.trim() : `Access request for ${sanitizedArea || 'unspecified area'}`;

    const parsed: AIParsedResult = {
      requester: sanitizedRequester,
      purpose: sanitizedPurpose,
      area: sanitizedArea,
      urgency: validUrgency,
      request_type: sanitizedRequestType,
      routed_to: validRoutedTo,
      ai_summary: aiSummary,
      confidence,
    };

    // Flagging logic
    const flags: string[] = [];
    if (confidence < 0.6) {
      flags.push(`Low confidence score (${Math.round(confidence * 100)}%)`);
    }
    if (!sanitizedRequester) {
      flags.push('Missing requester name');
    }
    if (!sanitizedArea) {
      flags.push('Missing target area / location');
    }
    if (!sanitizedRequestType) {
      flags.push('Missing request type classification');
    }

    // If confidence < 0.6 OR any required field (requester, area, request_type) is empty, status = "Needs Review"
    const status: RequestStatus = flags.length > 0 ? 'Needs Review' : 'Pending';

    return {
      parsed,
      status,
      flags,
      isFallback: false,
    };
  } catch (error: any) {
    console.error('[Gemini] Parsing error:', error?.message || error);
    return buildFallbackResult(
      rawText,
      providedRequesterName,
      'AI parsing failed — manual review required'
    );
  }
}

function inferDepartment(text: string): DepartmentRole {
  const lower = text.toLowerCase();
  if (lower.includes('wifi') || lower.includes('network') || lower.includes('software') || lower.includes('vpn') || lower.includes('server') || lower.includes('password')) {
    return 'IT';
  }
  if (lower.includes('lab') || lower.includes('room') || lower.includes('hvac') || lower.includes('door') || lower.includes('key') || lower.includes('building') || lower.includes('desk') || lower.includes('office')) {
    return 'Facilities';
  }
  return 'Security';
}

function buildFallbackResult(
  rawText: string,
  providedRequesterName: string,
  summaryMessage: string
): ParseResultOutput {
  const routedTo = inferDepartment(rawText);
  const flags = ['AI parsing failed / manual review required'];
  if (!providedRequesterName) {
    flags.push('Missing requester name');
  }

  const parsed: AIParsedResult = {
    requester: providedRequesterName || '',
    purpose: rawText.slice(0, 120),
    area: '',
    urgency: 'Medium',
    request_type: 'General Access',
    routed_to: routedTo,
    ai_summary: summaryMessage,
    confidence: 0.2,
  };

  return {
    parsed,
    status: 'Needs Review',
    flags,
    isFallback: true,
  };
}
