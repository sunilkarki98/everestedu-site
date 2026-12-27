import { NextRequest } from 'next/server';
import { appendCrmLead, findCrmLeadRowByEmailHash, hasGoogleAuthConfig, parseSheetRowFromRange } from '@/lib/google';
import { hashLeadEmail, signLeadToken } from '@/lib/chatbot-summary';
import { validateLeadForm } from '@/lib/validators';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';

export const maxDuration = 30;

// 10 lead submissions per minute per IP
const leadLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip = getClientIp(req);
    const { allowed } = leadLimiter.check(ip);
    if (!allowed) {
      return Response.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    let body: { name?: unknown; email?: unknown; phone?: unknown };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const validationError = validateLeadForm(body);
    if (validationError) {
      return Response.json({ error: validationError }, { status: 400 });
    }

    const sheetId = process.env.GOOGLE_CRM_SHEET_ID?.trim();
    if (!sheetId || !hasGoogleAuthConfig()) {
      console.error(
        'Chatbot leads config missing:',
        !sheetId ? 'GOOGLE_CRM_SHEET_ID' : 'GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY'
      );
      return Response.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const cleanName = String(body.name).trim().slice(0, 100);
    const cleanEmail = String(body.email).trim().slice(0, 254);
    const cleanPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 20) : '';

    // Deduplicate: if a CRM row already exists for this email, mint a token for that row
    // instead of creating a duplicate lead every time the form is re-submitted.
    try {
      const emailHash = hashLeadEmail(cleanEmail);
      const existingRow = await findCrmLeadRowByEmailHash({
        spreadsheetId: sheetId,
        sheetName: 'Sheet1',
        emailHash,
        hashFn: hashLeadEmail,
      });
      if (existingRow) {
        const leadToken = signLeadToken({ sheetName: 'Sheet1', rowNumber: existingRow, email: cleanEmail });
        return Response.json({ success: true, leadToken, deduplicated: true });
      }
    } catch (dedupeError) {
      // Lookup is a best-effort optimization; fall through to append on any failure
      console.warn('CRM dedupe lookup failed; appending a new row instead', dedupeError);
    }

    const { updatedRange } = await appendCrmLead({
      spreadsheetId: sheetId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      message: 'Started AI chat (no messages sent yet)',
      source: 'Chatbot',
    });

    const rowRef = parseSheetRowFromRange(updatedRange);
    const leadToken = rowRef
      ? signLeadToken({ ...rowRef, email: cleanEmail })
      : null;

    return Response.json({ success: true, leadToken });
  } catch (error) {
    console.error('Sheet append error:', error);
    return Response.json({ error: 'Failed to save lead' }, { status: 500 });
  }
}
