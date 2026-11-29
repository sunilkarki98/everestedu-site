import { NextRequest } from 'next/server';
import { Readable } from 'stream';
import {
  sheets,
  drive,
  escapeCell,
  formatSubmissionDate,
  formatPhoneForSheet,
} from '@/lib/google';
import { transporter, ADMIN_EMAIL, TAX_EMAIL } from '@/lib/email';
import { validateTaxForm } from '@/lib/validators';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';
import { retryAsync } from '@/lib/resilience';

export const maxDuration = 60;

// 5 tax return submissions per minute per IP
const taxLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const { allowed } = taxLimiter.check(ip);
    if (!allowed) {
      return Response.json(
        { result: 'error', error: 'Too many submissions. Please wait a moment before trying again.' },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return Response.json({ result: 'error', error: 'Invalid request body.' }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return Response.json({ result: 'error', error: 'Invalid JSON request body.' }, { status: 400 });
    }

    // Validate required fields
    const validationError = validateTaxForm(body);
    if (validationError) {
      return Response.json({ result: 'error', error: validationError }, { status: 400 });
    }

    const sheetId = process.env.GOOGLE_TAX_SHEET_ID;
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

    if (!sheetId || !folderId) {
      console.error('Missing Google IDs in env');
      return Response.json({ result: 'error', error: 'Server configuration error.' }, { status: 500 });
    }

    // ── Independent Steps: failure of one must NEVER affect the others ──
    const results = { drive: false, sheets: false, email: false };
    const clientName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'Client';
    const sanitizedFileNamePart = clientName.replace(/[^a-zA-Z0-9]/g, '_') || 'Unknown';
    const rawPdfBase64 = typeof body.pdfBase64 === 'string' ? body.pdfBase64 : '';
    const cleanPdfBase64 = rawPdfBase64 ? (rawPdfBase64.split(',')[1] || rawPdfBase64) : '';

    // STEP 1: Upload PDF to Google Drive
    let pdfLink = '';
    if (cleanPdfBase64) {
      try {
        const buffer = Buffer.from(cleanPdfBase64, 'base64');
        const fileName = `TaxReturn_${sanitizedFileNamePart}_${Date.now()}.pdf`;

        const fileRes = await retryAsync(
          () => {
            const bufferStream = new Readable();
            bufferStream.push(buffer);
            bufferStream.push(null);
            return drive.files.create({
              requestBody: {
                name: fileName,
                parents: [folderId],
                mimeType: 'application/pdf',
              },
              media: {
                mimeType: 'application/pdf',
                body: bufferStream,
              },
              supportsAllDrives: true,
              fields: 'id, webViewLink',
            });
          },
          { retries: 2 }
        );
        pdfLink = fileRes.data.webViewLink || '';
        results.drive = true;
      } catch (driveErr) {
        console.error('STEP 1 FAILED — Google Drive upload:', driveErr);
      }
    }

    // STEP 2 & STEP 3: Append row to Google Sheets + Send Email concurrently
    const pdfCell = pdfLink ? `=HYPERLINK("${pdfLink}", "📄 View PDF")` : 'Upload Failed';

    const appendSheetTask = async () => {
      try {
        await retryAsync(
          () =>
            sheets.spreadsheets.values.append({
              spreadsheetId: sheetId,
              range: 'Sheet1!A:K',
              valueInputOption: 'USER_ENTERED',
              requestBody: {
                values: [[
                  `'${formatSubmissionDate()}`,
                  escapeCell(body.name),
                  escapeCell(body.email),
                  formatPhoneForSheet(
                    body.phone,
                    typeof body.country_code === 'string' ? body.country_code : undefined
                  ),
                  escapeCell(body.occupation),
                  escapeCell(body.dob),
                  escapeCell(body.visa_subclass || 'N/A'),
                  escapeCell(body.marital_status),
                  escapeCell(body.abn || 'N/A'),
                  escapeCell(body.address),
                  pdfCell,
                ]],
              },
            }),
          { retries: 2 }
        );
        results.sheets = true;
      } catch (sheetErr) {
        console.error('STEP 2 FAILED — Google Sheets append:', sheetErr);
      }
    };

    const sendEmailTask = async () => {
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
      try {
        const mailOptions = {
          from: `"Everest Tax System" <${process.env.EMAIL_USER}>`,
          to: `${TAX_EMAIL}, ${ADMIN_EMAIL}`,
          subject: `New Tax Return Submitted: ${clientName}`,
          text: `A new tax return has been submitted by ${clientName}.\n\nPhone: ${String(body.phone ?? '')}\nEmail: ${String(body.email ?? '')}\n\nYou can view the uploaded PDF in Google Drive here:\n${pdfLink || '(Drive upload failed — see email attachment)'}\n\nA copy of the PDF is also attached to this email.`,
          attachments: cleanPdfBase64
            ? [
                {
                  filename: `TaxReturn_${sanitizedFileNamePart}.pdf`,
                  content: cleanPdfBase64,
                  encoding: 'base64' as const,
                },
              ]
            : [],
        };

        await retryAsync(() => transporter.sendMail(mailOptions), { retries: 1 });
        results.email = true;
      } catch (emailErr) {
        console.error('STEP 3 FAILED — Email send:', emailErr);
      }
    };

    await Promise.all([appendSheetTask(), sendEmailTask()]);

    console.log('Tax submission results:', results);

    // If both Sheets and Email failed, do not falsely report success
    if (!results.sheets && !results.email) {
      console.error('CRITICAL: Both Sheets and Email delivery failed for tax submission');
      return Response.json(
        { result: 'error', error: 'Failed to record tax submission. Please try again or contact us directly.' },
        { status: 500 }
      );
    }

    return Response.json({ result: 'success' });
  } catch (err) {
    console.error('Tax form submission error:', err);
    return Response.json({ result: 'error', error: 'Failed to save tax return data.' }, { status: 500 });
  }
}
