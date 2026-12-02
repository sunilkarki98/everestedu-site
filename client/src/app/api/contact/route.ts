import { NextRequest } from 'next/server';
import { appendCrmLead, hasGoogleAuthConfig } from '@/lib/google';
import { validateContactForm } from '@/lib/validators';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';

export const maxDuration = 30;

// 5 contact form submissions per minute per IP
const contactLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip = getClientIp(req);
    const { allowed } = contactLimiter.check(ip);
    if (!allowed) {
      return Response.json(
        { result: 'error', error: 'Too many requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    const sheetId = process.env.GOOGLE_CRM_SHEET_ID?.trim();

    if (!sheetId || !hasGoogleAuthConfig()) {
      console.error(
        'Contact form config missing:',
        !sheetId ? 'GOOGLE_CRM_SHEET_ID' : 'GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY'
      );
      return Response.json({ result: 'error', error: 'Server configuration error.' }, { status: 500 });
    }

    let body: { name?: unknown; email?: unknown; phone?: unknown; message?: unknown };
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return Response.json({ result: 'error', error: 'Invalid request body.' }, { status: 400 });
      }
      body = parsed;
    } catch {
      return Response.json({ result: 'error', error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const validationError = validateContactForm({
      name: typeof body.name === 'string' ? body.name : undefined,
      email: typeof body.email === 'string' ? body.email : undefined,
      phone: typeof body.phone === 'string' ? body.phone : undefined,
      message: typeof body.message === 'string' ? body.message : undefined,
    });
    if (validationError) {
      return Response.json({ result: 'error', error: validationError }, { status: 400 });
    }

    // Sanitize inputs
    const sanitized = {
      name: String(body.name).trim().slice(0, 100),
      email: String(body.email).trim().slice(0, 254),
      phone: String(body.phone).trim().slice(0, 20),
      message: String(body.message).trim().slice(0, 2000),
    };

    // Append to the separate CRM sheet using shared tax/lead sheet formatting
    await appendCrmLead({
      spreadsheetId: sheetId,
      name: sanitized.name,
      email: sanitized.email,
      phone: sanitized.phone,
      message: sanitized.message,
      source: 'Contact Page',
    });

    return Response.json({ result: 'success' });
  } catch (err) {
    console.error('Contact form submission error:', err instanceof Error ? err.message : 'Unknown error');
    return Response.json({ result: 'error', error: 'Failed to send message. Please try again.' }, { status: 500 });
  }
}
