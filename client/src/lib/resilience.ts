/**
 * Shared reliability, caching, and circuit-breaking utilities for EEVS API routes.
 */

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

const TRANSIENT_STATUS_CODES = new Set([408, 425, 429, 500, 502, 503, 504]);
const TRANSIENT_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ENOTFOUND',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
]);

function extractStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { status?: unknown; statusCode?: unknown; code?: unknown; response?: { status?: unknown } };
  if (typeof err.statusCode === 'number') return err.statusCode;
  if (typeof err.status === 'number') return err.status;
  if (typeof err.response?.status === 'number') return err.response.status;
  if (typeof err.code === 'number') return err.code;
  return undefined;
}

function isTransientError(error: unknown): boolean {
  const status = extractStatusCode(error);
  if (status !== undefined) {
    return TRANSIENT_STATUS_CODES.has(status);
  }
  if (!error || typeof error !== 'object') return false;
  const err = error as {
    code?: unknown;
    message?: unknown;
    cause?: { code?: unknown; errors?: unknown[] };
  };
  if (typeof err.code === 'string' && TRANSIENT_NETWORK_CODES.has(err.code)) return true;
  if (err.cause && typeof err.cause.code === 'string' && TRANSIENT_NETWORK_CODES.has(err.cause.code)) {
    return true;
  }
  if (
    err.cause &&
    Array.isArray(err.cause.errors) &&
    err.cause.errors.some((nested) => isTransientError(nested))
  ) {
    return true;
  }

  const msg = typeof err.message === 'string' ? err.message.toLowerCase() : '';
  return (
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up') ||
    msg.includes('fetch failed') ||
    msg.includes('failed, reason:')
  );
}

/**
 * Executes an async operation with bounded exponential backoff + jitter on transient failures.
 */
export async function retryAsync<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 300;
  const maxDelayMs = options.maxDelayMs ?? 2500;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === retries || !isTransientError(error)) {
        throw error;
      }
      const exp = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      const jitter = Math.floor(Math.random() * Math.min(200, exp * 0.25));
      await new Promise((resolve) => setTimeout(resolve, exp + jitter));
    }
  }
  throw lastError;
}

export type FailureKind = 'auth' | 'not_found' | 'transient';

/**
 * Classifies an AI provider error so the circuit breaker applies appropriate cooldowns
 * without disabling healthy sibling models sharing a valid key.
 */
export function classifyProviderError(errorMessage: string, errorObj?: unknown): FailureKind {
  const status = extractStatusCode(errorObj);
  const lower = errorMessage.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('missing authentication header') ||
    lower.includes('incorrect api key') ||
    lower.includes('unauthorized')
  ) {
    return 'auth';
  }

  if (
    status === 404 ||
    lower.includes('is no longer available') ||
    lower.includes('model not found') ||
    lower.includes('does not exist')
  ) {
    return 'not_found';
  }

  return 'transient';
}

interface CooldownEntry {
  until: number;
  reason: string;
}

/**
 * Per-model & per-provider-auth cooldown tracker.
 * Prevents concurrent callers from piling onto an exhausted or failing model/key.
 */
export class ProviderCircuitBreaker {
  private readonly modelCooldowns = new Map<string, CooldownEntry>();
  private readonly providerAuthCooldowns = new Map<string, CooldownEntry>();

  private pruneExpired(map: Map<string, CooldownEntry>, now: number): void {
    for (const [key, entry] of map) {
      if (entry.until <= now) map.delete(key);
    }
  }

  isCooledDown(candidateKey: string, providerAuthKey: string, now: number = Date.now()): boolean {
    const authEntry = this.providerAuthCooldowns.get(providerAuthKey);
    if (authEntry) {
      if (authEntry.until > now) return true;
      this.providerAuthCooldowns.delete(providerAuthKey);
    }

    const modelEntry = this.modelCooldowns.get(candidateKey);
    if (modelEntry) {
      if (modelEntry.until > now) return true;
      this.modelCooldowns.delete(candidateKey);
    }

    return false;
  }

  recordSuccess(candidateKey: string, providerAuthKey: string): void {
    this.modelCooldowns.delete(candidateKey);
    this.providerAuthCooldowns.delete(providerAuthKey);
  }

  recordFailure(
    candidateKey: string,
    providerAuthKey: string,
    kind: FailureKind,
    reason: string,
    now: number = Date.now()
  ): void {
    this.pruneExpired(this.modelCooldowns, now);
    this.pruneExpired(this.providerAuthCooldowns, now);

    if (kind === 'auth') {
      this.providerAuthCooldowns.set(providerAuthKey, {
        until: now + 5 * 60_000,
        reason,
      });
      return;
    }

    const durationMs = kind === 'not_found' ? 10 * 60_000 : 45_000;
    this.modelCooldowns.set(candidateKey, {
      until: now + durationMs,
      reason,
    });
  }

  clear(): void {
    this.modelCooldowns.clear();
    this.providerAuthCooldowns.clear();
  }
}

export const sharedAICircuitBreaker = new ProviderCircuitBreaker();

export interface SanitizedChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Validates, bounds, and normalizes incoming chat message arrays across AI routes.
 * - Keeps at most the latest `maxMessages` entries.
 * - Strips any leading assistant greeting before the first user turn (so single-turn
 *   caching works and strict user-first chat templates do not reject the request).
 * - Merges consecutive same-role turns so user/assistant roles strictly alternate.
 */
export function sanitizeChatMessages(
  rawMessages: unknown,
  options: { maxMessages?: number; maxCharsPerMessage?: number } = {}
): SanitizedChatMessage[] | null {
  if (!Array.isArray(rawMessages)) return null;

  const maxMessages = options.maxMessages ?? 6;
  const maxCharsPerMessage = options.maxCharsPerMessage ?? 1200;

  const parsed: SanitizedChatMessage[] = [];
  for (const item of rawMessages.slice(-maxMessages)) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { role?: unknown; content?: unknown };
    if (record.role !== 'user' && record.role !== 'assistant') continue;
    if (typeof record.content !== 'string') continue;

    const trimmed = record.content.trim().slice(0, maxCharsPerMessage);
    if (!trimmed) continue;

    parsed.push({ role: record.role, content: trimmed });
  }

  const firstUserIdx = parsed.findIndex((m) => m.role === 'user');
  if (firstUserIdx === -1) {
    return null;
  }

  const cleaned: SanitizedChatMessage[] = [];
  for (const msg of parsed.slice(firstUserIdx)) {
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${msg.content}`.slice(0, maxCharsPerMessage);
    } else {
      cleaned.push({ role: msg.role, content: msg.content });
    }
  }

  return cleaned.length > 0 ? cleaned : null;
}

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

/**
 * Bounded in-memory LRU cache with TTL for identical single-turn FAQ queries.
 */
export class BoundedTTLCache<V> {
  private readonly store = new Map<string, CacheEntry<V>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(options: { maxEntries?: number; ttlMs?: number } = {}) {
    this.maxEntries = options.maxEntries ?? 200;
    this.ttlMs = options.ttlMs ?? 10 * 60_000;
  }

  get(key: string, now: number = Date.now()): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: V, now: number = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Prune expired entries first; evict oldest LRU if still at capacity
      for (const [k, entry] of this.store) {
        if (entry.expiresAt <= now) this.store.delete(k);
      }
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey !== undefined) this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: now + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
  }
}

/**
 * Normalizes a single-turn user question for FAQ caching.
 * Returns null for multi-turn chats, long inputs, or messages likely containing PII.
 */
export function buildSingleTurnCacheKey(
  messages: ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>
): string | null {
  if (messages.length !== 1 || messages[0]?.role !== 'user') return null;

  const raw = messages[0].content.trim();
  if (raw.length < 4 || raw.length > 220) return null;
  // Never cache inputs containing email-like strings or anything carrying PII-like identifiers
  if (raw.includes('@')) return null;
  if (/(tfn|tax file|passport|medicare|bsb|account number|bank details|date of birth|d\.o\.b)/i.test(raw)) {
    return null;
  }
  const digitCount = (raw.match(/\d/g) || []).length;
  if (digitCount >= 6) return null;

  const normalized = raw
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized.length >= 4 ? normalized : null;
}

