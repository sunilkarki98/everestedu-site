import crypto from 'node:crypto';
import dns from 'node:dns';
import { NextRequest } from 'next/server';
import { getCrmRowEmail, updateCrmLeadMessage } from '@/lib/google';
import {
  hashLeadEmail,
  summarizeConversation,
  verifyLeadToken,
} from '@/lib/chatbot-summary';
import { BoundedTTLCache, sanitizeChatMessages } from '@/lib/resilience';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';

export const maxDuration = 30;

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in runtimes that do not support setDefaultResultOrder
}

// 25 summary updates per minute per IP (HMAC leadToken verified before any LLM/Sheets call)
const summaryLimiter = createRateLimiter({ limit: 25, windowMs: 60_000 });

// Avoid redundant LLM + Google Sheets calls when the exact same conversation state is synced repeatedly
const syncedTranscriptCache = new BoundedTTLCache<string>({
  maxEntries: 250,
  ttlMs: 15 * 60_000,
});

function buildTranscriptCacheKey(token: string, messages: Array<{ role: string; content: string }>): string {
  return crypto
    .createHash('sha256')
    .update(token)
    .update('|')
    .update(JSON.stringify(messages))
    .digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const { allowed, resetMs } = summaryLimiter.check(ip);
    if (!allowed) {
      return Response.json(
        { error: 'Too many requests. Please try again shortly.' },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.ceil(resetMs / 1000)) },
        }
      );
    }

    let body: { leadToken?: unknown; messages?: unknown };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const rowRef = verifyLeadToken(body?.leadToken);
    if (!rowRef) {
      return Response.json({ error: 'Invalid or expired lead token' }, { status: 401 });
    }

    if (!Array.isArray(body?.messages)) {
      return Response.json({ error: 'Invalid messages payload' }, { status: 400 });
    }

    const sanitizedMessages = sanitizeChatMessages(body.messages, {
      maxMessages: 16,
      maxCharsPerMessage: 1200,
    });
    if (!sanitizedMessages) {
      return Response.json({ success: true, skipped: true });
    }

    const cacheKey = buildTranscriptCacheKey(String(body.leadToken), sanitizedMessages);
    const cachedSummary = syncedTranscriptCache.get(cacheKey);
    if (cachedSummary) {
      return Response.json({ success: true, summary: cachedSummary, cached: true });
    }

    const sheetId = process.env.GOOGLE_CRM_SHEET_ID;
    if (!sheetId) {
      console.error('GOOGLE_CRM_SHEET_ID environment variable is not set');
      return Response.json({ error: 'Server configuration error' }, { status: 500 });
    }

    // Verify target row email concurrently with AI summarization (adds 0ms to happy path)
    const [summary, prefetchedRowEmail] = await Promise.all([
      summarizeConversation(sanitizedMessages, req.signal),
      getCrmRowEmail({
        spreadsheetId: sheetId,
        sheetName: rowRef.sheetName,
        rowNumber: rowRef.rowNumber,
      }).catch(() => undefined),
    ]);

    if (!summary) {
      return Response.json({ success: true, skipped: true });
    }

    const writeResult = await updateCrmLeadMessage({
      spreadsheetId: sheetId,
      sheetName: rowRef.sheetName,
      rowNumber: rowRef.rowNumber,
      message: summary,
      expectedEmailHash: rowRef.emailHash,
      hashEmail: hashLeadEmail,
      prefetchedRowEmail,
    });

    if (!writeResult.updated) {
      return Response.json({ success: true, skipped: true });
    }

    syncedTranscriptCache.set(cacheKey, summary);
    return Response.json({ success: true, summary });
  } catch (error) {
    console.error('Lead summary update error:', error);
    return Response.json({ error: 'Failed to update lead summary' }, { status: 500 });
  }
}
