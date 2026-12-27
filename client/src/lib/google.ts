import dns from 'node:dns';
import { google } from 'googleapis';
import { retryAsync } from '@/lib/resilience';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in runtimes that do not support setDefaultResultOrder
}

const clientEmail = process.env.GOOGLE_CLIENT_EMAIL?.trim();
const privateKey = process.env.GOOGLE_PRIVATE_KEY
  ?.trim()
  .replace(/^["']|["']$/g, '')
  .replace(/\\r\\n/g, '\n')
  .replace(/\\n/g, '\n');

export function hasGoogleAuthConfig(): boolean {
  return Boolean(clientEmail && privateKey);
}

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: clientEmail,
    private_key: privateKey,
  },
  scopes: [
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/drive.file',
  ],
});

export const sheets = google.sheets({ version: 'v4', auth });
export const drive = google.drive({ version: 'v3', auth });

/** Escape user text to prevent spreadsheet formula injection under USER_ENTERED. */
export function escapeCell(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  return /^[-+=@]/.test(trimmed) ? `'${trimmed}` : trimmed;
}

/** Format clean human-readable date in Australia/Sydney timezone (e.g. "29/11/2026, 01:30:38 PM"). */
export function formatSubmissionDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

/** Format phone number ensuring country code and preventing spreadsheet formula parsing. */
export function formatPhoneForSheet(phone: unknown, countryCode = '+61'): string {
  if (typeof phone !== 'string' || !phone.trim()) return '';
  let clean = phone.trim();
  if (!clean.startsWith('+')) {
    if (clean.startsWith('0')) clean = clean.slice(1);
    clean = `${countryCode} ${clean}`;
  }
  return `'${clean}`;
}

export interface CrmLeadInput {
  spreadsheetId: string;
  name: string;
  email: string;
  phone?: string;
  countryCode?: string;
  message?: string;
  source: string;
}

export interface SheetRowRef {
  sheetName: string;
  rowNumber: number;
}

/** Parse sheet name and row number from a Google Sheets updatedRange (e.g. "Sheet1!A7:F7" -> { sheetName: "Sheet1", rowNumber: 7 }). */
export function parseSheetRowFromRange(updatedRange?: string | null): SheetRowRef | null {
  if (!updatedRange) return null;
  const match = /^(.+)![A-Z]+(\d+)(?::[A-Z]+\d+)?$/.exec(updatedRange.trim());
  if (!match) return null;
  const rowNumber = Number.parseInt(match[2], 10);
  if (!Number.isFinite(rowNumber) || rowNumber < 2) return null;
  return { sheetName: match[1], rowNumber };
}

/** Append a consistently formatted 6-column lead row (Date | Name | Email | Phone | Message | Source) to GOOGLE_CRM_SHEET_ID. */
export async function appendCrmLead(input: CrmLeadInput): Promise<{ updatedRange?: string }> {
  const spreadsheetId = input.spreadsheetId.trim();
  const res = await retryAsync(
    () =>
      sheets.spreadsheets.values.append({
        spreadsheetId,
        range: 'Sheet1!A:F',
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[
            `'${formatSubmissionDate()}`,
            escapeCell(input.name),
            escapeCell(input.email),
            formatPhoneForSheet(input.phone ?? '', input.countryCode),
            escapeCell(input.message ?? ''),
            escapeCell(input.source),
          ]],
        },
      }),
    { retries: 2 }
  );
  return { updatedRange: res.data.updates?.updatedRange ?? undefined };
}

/** Read the email cell (Column C) for a specific CRM lead row, returning null if empty. */
export async function getCrmRowEmail(input: {
  spreadsheetId: string;
  sheetName?: string;
  rowNumber: number;
}): Promise<string | null> {
  const spreadsheetId = input.spreadsheetId.trim();
  const sheetRef = input.sheetName || 'Sheet1';
  const res = await retryAsync(
    () =>
      sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetRef}!C${input.rowNumber}`,
      }),
    { retries: 1 }
  );
  const raw = res.data.values?.[0]?.[0];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

/** Locate the most recent CRM row (2+) whose Column C email matches the given hash (after row shifts). */
export async function findCrmLeadRowByEmailHash(input: {
  spreadsheetId: string;
  sheetName: string;
  emailHash: string;
  hashFn: (email: string) => string;
}): Promise<number | null> {
  const res = await retryAsync(
    () =>
      sheets.spreadsheets.values.get({
        spreadsheetId: input.spreadsheetId,
        range: `${input.sheetName}!C2:C`,
      }),
    { retries: 1 }
  );
  const rows = res.data.values || [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const cell = rows[i]?.[0];
    if (typeof cell === 'string' && cell.trim() && input.hashFn(cell) === input.emailHash) {
      return i + 2;
    }
  }
  return null;
}

/**
 * Update the Message column (Column E) of an existing CRM lead row in GOOGLE_CRM_SHEET_ID.
 * When expectedEmailHash is provided, verifies Column C matches (or relocates if rows shifted)
 * so deleted/sorted rows never overwrite another lead's summary.
 */
export async function updateCrmLeadMessage(input: {
  spreadsheetId: string;
  sheetName?: string;
  rowNumber: number;
  message: string;
  expectedEmailHash?: string;
  hashEmail?: (email: string) => string;
  prefetchedRowEmail?: string | null;
}): Promise<{ updated: boolean; rowNumber?: number }> {
  const spreadsheetId = input.spreadsheetId.trim();
  const sheetRef = input.sheetName || 'Sheet1';
  let targetRow = input.rowNumber;

  if (input.expectedEmailHash && input.hashEmail) {
    const rowEmail =
      input.prefetchedRowEmail !== undefined
        ? input.prefetchedRowEmail
        : await getCrmRowEmail({
            spreadsheetId,
            sheetName: sheetRef,
            rowNumber: targetRow,
          });

    const matchesExpected =
      typeof rowEmail === 'string' &&
      rowEmail.length > 0 &&
      input.hashEmail(rowEmail) === input.expectedEmailHash;

    if (!matchesExpected) {
      const relocatedRow = await findCrmLeadRowByEmailHash({
        spreadsheetId,
        sheetName: sheetRef,
        emailHash: input.expectedEmailHash,
        hashFn: input.hashEmail,
      });
      if (!relocatedRow) {
        return { updated: false };
      }
      targetRow = relocatedRow;
    }
  }

  await retryAsync(
    () =>
      sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetRef}!E${targetRow}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[escapeCell(input.message)]],
        },
      }),
    { retries: 2 }
  );
  return { updated: true, rowNumber: targetRow };
}
