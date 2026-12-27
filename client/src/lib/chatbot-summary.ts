import crypto from 'node:crypto';
import { generateText } from 'ai';
import { resolveAICandidates } from '@/lib/ai-provider';
import {
  classifyProviderError,
  sharedAICircuitBreaker,
  type SanitizedChatMessage,
} from '@/lib/resilience';

/**
 * Strip common Australian personal identifiers from text before it is sent to a
 * summarization model or persisted to the CRM. Defence in depth for chat users
 * who paste sensitive details (TFN, BSB/account, passport, Medicare, DOB).
 */
// Keyword label + up to 3 short (<=4 letter) filler words, then the identifier value.
// Filler words longer than 4 letters do not match, so "account number needed for 189 visa"
// is never redacted — only a value carrying >= 6 digits is treated as an identifier.
const ID_FILLER = "[\\s:.,-]{0,12}(?:[a-z]{1,4}[\\s:.,-]){0,3}";
const KEYWORD_ID_RE = new RegExp(
  `(\\b(?:tfn|tax file number|bsb|bank details|account number|account no|acct|account|passport(?: number)?|medicare(?: card)?|date of birth|dob)\\b${ID_FILLER})([0-9a-z](?:(?![a-z]{4,})[0-9a-z\\s./-]){4,20}[0-9a-z])`,
  'gi'
);
const TFN_LIKE_RE = /\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b/g;
const MEDICARE_LIKE_RE = /\b\d{10,11}\b/g;

export function redactSensitiveText(text: string): string {
  if (typeof text !== 'string' || !text) return text;
  // Keyword-anchored identifiers: keep the label, drop the identifier value,
  // but only when the captured value carries at least 6 digits (so visa
  // subclass numbers like "189 visa" are never redacted).
  const keywordRedacted = text.replace(KEYWORD_ID_RE, (match, label: string, value: string) => {
    // Identifiers never contain whole words — reject values with 4+ consecutive letters
    // (e.g. "account 062-000 ..." swallowed at an earlier keyword position).
    if (/[a-z]{4,}/i.test(value)) return match;
    const digits = (value.match(/\d/g) || []).length;
    return digits >= 6 ? `${label}[redacted]` : match;
  });
  return keywordRedacted
    .replace(TFN_LIKE_RE, '[redacted]')
    .replace(MEDICARE_LIKE_RE, '[redacted]');
}

const LEAD_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SUMMARY_LINES = 4;
const MAX_SUMMARY_CHARS = 700;

interface LeadTokenPayload {
  s: string;
  r: number;
  e: string;
  exp: number;
}

function getLeadSigningSecret(): string | null {
  const explicit = process.env.CHATBOT_LEAD_SECRET?.trim();
  if (explicit) return explicit;

  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.trim();
  const sheetId = process.env.GOOGLE_CRM_SHEET_ID?.trim();
  if (!privateKey || !sheetId) return null;

  return crypto
    .createHash('sha256')
    .update(`${privateKey}|${sheetId}|eevs-chatbot-lead`)
    .digest('hex');
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

/** Deterministic short hash of a normalized lead email for row-scoped token verification. */
export function hashLeadEmail(email: string): string {
  return crypto
    .createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex')
    .slice(0, 16);
}

/** Create an HMAC-signed token authorizing summary updates only for the newly created CRM row. */
export function signLeadToken(input: {
  sheetName: string;
  rowNumber: number;
  email: string;
}): string | null {
  const secret = getLeadSigningSecret();
  if (!secret || !input.sheetName || input.rowNumber < 2) return null;

  const emailHash = hashLeadEmail(input.email);

  const payload: LeadTokenPayload = {
    s: input.sheetName,
    r: input.rowNumber,
    e: emailHash,
    exp: Date.now() + LEAD_TOKEN_TTL_MS,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = signPayload(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

/** Verify an HMAC-signed chatbot lead token and extract its row reference and email hash. */
export function verifyLeadToken(
  token: unknown
): { sheetName: string; rowNumber: number; emailHash: string } | null {
  if (typeof token !== 'string') return null;
  const secret = getLeadSigningSecret();
  if (!secret) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (sigB64.includes('.')) return null;

  const expectedSig = signPayload(payloadB64, secret);
  const actualBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<LeadTokenPayload>;

    if (
      typeof parsed.s !== 'string' ||
      !parsed.s ||
      parsed.s.length > 100 ||
      typeof parsed.r !== 'number' ||
      !Number.isInteger(parsed.r) ||
      parsed.r < 2 ||
      typeof parsed.e !== 'string' ||
      !/^[a-f0-9]{16}$/.test(parsed.e) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return { sheetName: parsed.s, rowNumber: parsed.r, emailHash: parsed.e };
  } catch {
    return null;
  }
}

function truncateLine(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

/** Clean AI summary text into 2-3 crisp plain-text lines suitable for a Google Sheet cell. */
export function normalizeSummaryText(raw: string): string {
  const lines = raw
    .split(/\r?\n+/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, '')
        .replace(/^\s*(?:[-*•]+|\d+[.)])\s+/, '')
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean);

  // If the model returned a single paragraph with multiple sentences, split cleanly into 2-3 lines
  const normalizedLines =
    lines.length === 1 && lines[0].length > 110
      ? lines[0]
          .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
          .map((s) => s.trim())
          .filter(Boolean)
      : lines;

  const bounded = normalizedLines.slice(0, MAX_SUMMARY_LINES).join('\n');
  if (bounded.length <= MAX_SUMMARY_CHARS) return bounded;
  return `${bounded.slice(0, MAX_SUMMARY_CHARS - 1).trimEnd()}…`;
}

/** Build a deterministic 2-3 line CRM summary from user questions when AI is unavailable. */
export function buildFallbackSummary(messages: SanitizedChatMessage[]): string {
  const userMsgs = messages.filter((m) => m.role === 'user').map((m) => m.content);
  if (userMsgs.length === 0) return '';

  const lines: string[] = [`Goal: ${truncateLine(redactSensitiveText(userMsgs[0]), 140)}`];
  if (userMsgs.length === 2) {
    lines.push(`Profile: ${truncateLine(redactSensitiveText(userMsgs[1]), 140)}`);
  } else if (userMsgs.length > 2) {
    lines.push(
      `Additional questions (${userMsgs.length - 1}): ${truncateLine(
        redactSensitiveText(userMsgs.slice(1).join(' | ')),
        150
      )}`
    );
  }

  return lines.slice(0, MAX_SUMMARY_LINES).join('\n');
}

function buildSummaryTranscript(messages: SanitizedChatMessage[]): string {
  const firstUserIdx = messages.findIndex((m) => m.role === 'user');
  const relevant = firstUserIdx >= 0 ? messages.slice(firstUserIdx) : messages;

  const lines: string[] = [];
  let charCount = 0;
  for (const msg of relevant) {
    const label = msg.role === 'user' ? 'Visitor' : 'Assistant';
    const entry = `${label}: ${redactSensitiveText(msg.content.replace(/\s+/g, ' ').trim().slice(0, 400))}`;
    if (charCount + entry.length > 3200 && lines.length > 0) break;
    lines.push(entry);
    charCount += entry.length;
  }
  return lines.join('\n');
}

const SUMMARY_INSTRUCTIONS = `Write a compact lead dossier of this Everest Education & Visa Services website chat for CRM staff — think "intake sheet for a registered advisor".

STRICT OUTPUT RULES:
- Exactly 4 lines, one per label, format "Label: value" with these labels in order: Goal, Profile, Concern, Next step. Maximum 650 characters total.
- Goal = what they want, specifically (visa/course/PR/tax/appeal; include subclass, course, city or tax topic when mentioned).
- Profile = what we know about them: age range, qualification, English score, occupation, destination/intake — only what the transcript shows.
- Concern = the key blocker or worry (budget, GS documents, age limit, refusal risk, deadline) — only if mentioned.
- Next step = what they were advised or offered (e.g. booked consult via Calendly, awaiting documents, advised to call).
- Plain text only: NO bullet characters, NO numbering, NO markdown, NO meta labels.
- NEVER include tax file numbers, bank account/BSB numbers, passport numbers, Medicare numbers, dates of birth, or any other personal identifiers — write [redacted] instead.
- Base every detail strictly on the conversation transcript; do not invent facts. Omit a label's value only with "not disclosed" if truly absent.`;

const AI_SUMMARY_BUDGET_MS = 16_000;

/**
 * Resolve AI candidates for conversation summarization.
 * Isolates AI_SUMMARY_* env overrides so chat's AI_BASE_URL/AI_API_KEY never bleed into summary
 * models, and appends deduplicated chat candidates as a safety net when AI_SUMMARY_FALLBACK_MODEL is unset.
 */
function resolveSummaryCandidates() {
  const summaryModel = process.env.AI_SUMMARY_MODEL?.trim();
  const summaryFallback = process.env.AI_SUMMARY_FALLBACK_MODEL?.trim();
  if (!summaryModel && !summaryFallback) {
    return resolveAICandidates();
  }

  const chatResult = resolveAICandidates();
  if (!summaryModel) {
    // Summary fallbacks only — preserve chat primary, swap fallback list cleanly
    const env: Record<string, string | undefined> = {
      ...process.env,
      AI_FALLBACK_MODEL: summaryFallback,
      AI_FALLBACK_BASE_URL: process.env.AI_SUMMARY_FALLBACK_BASE_URL?.trim() || undefined,
      AI_FALLBACK_API_KEY: process.env.AI_SUMMARY_FALLBACK_API_KEY?.trim() || undefined,
    };
    return resolveAICandidates(env);
  }

  const env: Record<string, string | undefined> = {
    ...process.env,
    AI_MODEL: summaryModel,
    AI_BASE_URL: process.env.AI_SUMMARY_BASE_URL?.trim() || undefined,
    AI_API_KEY: process.env.AI_SUMMARY_API_KEY?.trim() || undefined,
    AI_FALLBACK_MODEL: summaryFallback || undefined,
    AI_FALLBACK_BASE_URL: process.env.AI_SUMMARY_FALLBACK_BASE_URL?.trim() || undefined,
    AI_FALLBACK_API_KEY: process.env.AI_SUMMARY_FALLBACK_API_KEY?.trim() || undefined,
  };
  const summaryResult = resolveAICandidates(env);

  if (summaryFallback) {
    return summaryResult;
  }

  // No explicit summary fallback configured: keep default chat chain after AI_SUMMARY_MODEL
  const seen = new Set(
    summaryResult.candidates.map((c) => `${c.provider}:${c.baseURL ?? ''}:${c.modelId}`)
  );
  const merged = [...summaryResult.candidates];
  for (const c of chatResult.candidates) {
    const key = `${c.provider}:${c.baseURL ?? ''}:${c.modelId}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(c);
    }
  }
  return {
    candidates: merged,
    skippedReasons: [...summaryResult.skippedReasons, ...chatResult.skippedReasons],
  };
}

/**
 * Summarize a chatbot conversation into 2-3 concise lines using the configured AI failover chain,
 * falling back gracefully to a deterministic digest of the visitor's questions if AI is unavailable.
 *
 * Uses AI_SUMMARY_MODEL / AI_SUMMARY_FALLBACK_MODEL when set; otherwise inherits the chatbot's
 * AI_MODEL / AI_FALLBACK_MODEL chain (recommended — gemini-flash-lite-latest is optimal for both).
 */
export async function summarizeConversation(
  messages: SanitizedChatMessage[],
  parentSignal?: AbortSignal
): Promise<string> {
  const firstUserIdx = messages.findIndex((m) => m.role === 'user');
  const relevant = firstUserIdx >= 0 ? messages.slice(firstUserIdx) : [];
  if (relevant.length === 0) return '';

  const fallback = buildFallbackSummary(relevant);
  const transcript = buildSummaryTranscript(relevant);

  const { candidates } = resolveSummaryCandidates();
  if (candidates.length === 0) return fallback;

  const now = Date.now();
  const healthy = candidates.filter((c) => {
    const candidateKey = `${c.provider}:${c.baseURL ?? ''}:${c.modelId}`;
    const providerAuthKey = `${c.provider}:${c.baseURL ?? ''}`;
    return !sharedAICircuitBreaker.isCooledDown(candidateKey, providerAuthKey, now);
  });
  const candidatesToTry = healthy.length === 0 ? candidates : healthy;
  const usedFailOpen = healthy.length === 0;
  const failedAuthProviders = new Set<string>();
  const perCandidateTimeoutMs = candidatesToTry.length > 1 ? 5_500 : 8_000;
  const deadlineAt = Date.now() + AI_SUMMARY_BUDGET_MS;

  for (const candidate of candidatesToTry) {
    if (parentSignal?.aborted) break;

    const remainingBudgetMs = deadlineAt - Date.now();
    if (remainingBudgetMs < 1_000) break;

    const candidateKey = `${candidate.provider}:${candidate.baseURL ?? ''}:${candidate.modelId}`;
    const providerAuthKey = `${candidate.provider}:${candidate.baseURL ?? ''}`;
    if (failedAuthProviders.has(providerAuthKey)) continue;
    if (!usedFailOpen && sharedAICircuitBreaker.isCooledDown(candidateKey, providerAuthKey)) {
      continue;
    }

    const controller = new AbortController();
    const onParentAbort = () => controller.abort();
    parentSignal?.addEventListener('abort', onParentAbort, { once: true });
    const timeoutId = setTimeout(
      () => controller.abort(new Error('Summary timeout')),
      Math.min(perCandidateTimeoutMs, remainingBudgetMs)
    );

    try {
      const result = await generateText({
        model: candidate.model,
        instructions: SUMMARY_INSTRUCTIONS,
        prompt: transcript,
        maxOutputTokens: 220,
        temperature: 0.1,
        maxRetries: 0,
        abortSignal: controller.signal,
      });

      const cleaned = redactSensitiveText(normalizeSummaryText(result.text || ''));
      if (cleaned.length >= 12) {
        sharedAICircuitBreaker.recordSuccess(candidateKey, providerAuthKey);
        return cleaned;
      }

      const emptyReason = `Empty/short summary output (len=${cleaned.length}, finish=${result.finishReason})`;
      sharedAICircuitBreaker.recordFailure(candidateKey, providerAuthKey, 'transient', emptyReason);
      console.warn(
        `[chatbot-summary] Candidate unusable (${candidate.provider}/${candidate.modelId}): ${emptyReason}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const kind = classifyProviderError(msg, err);
      sharedAICircuitBreaker.recordFailure(candidateKey, providerAuthKey, kind, msg);
      if (kind === 'auth') {
        failedAuthProviders.add(providerAuthKey);
      }
      console.warn(
        `[chatbot-summary] Candidate failed (${candidate.provider}/${candidate.modelId}):`,
        msg
      );
    } finally {
      clearTimeout(timeoutId);
      parentSignal?.removeEventListener('abort', onParentAbort);
    }
  }

  return fallback;
}
