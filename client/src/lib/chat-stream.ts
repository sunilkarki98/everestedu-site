/**
 * Multi-provider AI streaming with automatic failover.
 *
 * WHY THIS MODULE EXISTS:
 * EEVS uses multiple AI providers (Gemini, OpenAI, NVIDIA NIM, OpenRouter) so the
 * chatbot stays online even if one provider has an outage. This module tries each
 * provider in order, detects the first successful text token, then streams the rest
 * to the client. If a provider fails, it moves to the next one.
 *
 * HOW IT WORKS:
 * 1. resolveAICandidates() reads AI_MODEL + AI_FALLBACK_MODEL from env vars
 * 2. Circuit breaker filters out providers that recently failed
 * 3. For each candidate: start streaming, wait for the first text chunk
 * 4. Once a provider succeeds → pipe the rest of the stream to the client
 * 5. If ALL providers fail → return 502
 *
 * KEY DECISIONS:
 * - First-token detection: Some providers accept the request but return empty/error
 *   streams. We wait for actual text before committing to a provider.
 * - Per-candidate timeout: 7s when fallbacks exist, 15s when it's the only provider.
 *   Short enough to try alternatives, long enough for cold starts.
 * - 45s total deadline: Vercel maxDuration is 60s; we keep 15s margin.
 * - 15s idle timeout per chunk: Catches providers that send one token then stall.
 * - Fail-open: If ALL providers are in cooldown, try them all anyway (better than
 *   returning 502 without attempting).
 */

import dns from 'node:dns';
import { streamText } from 'ai';
import { resolveAICandidates, type ResolvedModelCandidate } from '@/lib/ai-provider';
import {
  classifyProviderError,
  sharedAICircuitBreaker,
  type SanitizedChatMessage,
} from '@/lib/resilience';

// Prefer IPv4 so Node fetch doesn't stall on unreachable IPv6 routes
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  /* not supported in all runtimes */
}

/** How long to wait between stream chunks before aborting (prevents hanging on stalled providers). */
const STREAM_IDLE_TIMEOUT_MS = 15_000;

/** Total time budget for all provider attempts (Vercel maxDuration=60s minus safety margin). */
const REQUEST_DEADLINE_MS = 45_000;

// ─── Types ────────────────────────────────────────────────────────────────────

type StreamChunkPart = { type: string; text?: string; error?: unknown };
type StreamReader = ReadableStreamDefaultReader<StreamChunkPart>;

interface FailoverAttemptError {
  provider: string;
  modelId: string;
  error: string;
}

interface FailoverResult {
  /** The stream reader positioned after the first text chunk, or null if all failed. */
  reader: StreamReader | null;
  /** The first text chunk received (proves the provider works). */
  firstChunk: string | null;
  /** Errors from each failed provider attempt (useful for logging). */
  attemptErrors: FailoverAttemptError[];
  /** Config issues (e.g. missing API keys) skipped during resolution. */
  skippedReasons: string[];
}

export interface StreamChatOptions {
  messages: SanitizedChatMessage[];
  instructions: string;
  requestSignal?: AbortSignal;
  /** Called with the full accumulated text when the stream completes successfully. */
  onComplete?: (fullText: string) => void;
}

// ─── Provider Failover ────────────────────────────────────────────────────────

/**
 * Tries each AI provider in order until one produces text.
 *
 * WHY first-token detection:
 * Some providers return 200 OK but then send an error or empty stream.
 * We read until we see an actual `text-delta` chunk before committing.
 */
async function tryProvidersUntilFirstToken(
  candidates: ResolvedModelCandidate[],
  messages: SanitizedChatMessage[],
  instructions: string,
  requestSignal?: AbortSignal,
): Promise<Omit<FailoverResult, 'skippedReasons'>> {
  const circuitBreaker = sharedAICircuitBreaker;
  const now = Date.now();

  // Filter to healthy providers; fail-open if ALL are in cooldown
  const healthy = candidates.filter((c) => {
    const candidateKey = `${c.provider}:${c.baseURL ?? ''}:${c.modelId}`;
    const authKey = `${c.provider}:${c.baseURL ?? ''}`;
    return !circuitBreaker.isCooledDown(candidateKey, authKey, now);
  });
  const usedFailOpen = healthy.length === 0;
  const toTry = usedFailOpen ? candidates : healthy;

  // Shorter timeout when we have fallbacks to try
  const perCandidateTimeoutMs = candidates.length > 1 ? 7_000 : 15_000;
  const deadlineAt = Date.now() + REQUEST_DEADLINE_MS;
  const failedAuthProviders = new Set<string>();
  const attemptErrors: FailoverAttemptError[] = [];

  let activeReader: StreamReader | null = null;
  let firstChunk: string | null = null;

  for (const candidate of toTry) {
    if (requestSignal?.aborted) break;

    // Don't start a new attempt if we're close to Vercel's deadline
    const remainingMs = deadlineAt - Date.now();
    if (remainingMs < 1500) break;

    const candidateKey = `${candidate.provider}:${candidate.baseURL ?? ''}:${candidate.modelId}`;
    const authKey = `${candidate.provider}:${candidate.baseURL ?? ''}`;

    // Skip if same provider already had an auth failure in this request
    if (failedAuthProviders.has(authKey)) continue;
    // Skip if still in circuit breaker cooldown (unless fail-open)
    if (!usedFailOpen && circuitBreaker.isCooledDown(candidateKey, authKey)) continue;

    // Per-candidate abort: timeout OR client disconnect
    const controller = new AbortController();
    const onClientAbort = () => controller.abort(new Error('Client aborted'));
    requestSignal?.addEventListener('abort', onClientAbort, { once: true });
    const timeout = setTimeout(
      () => controller.abort(new Error('Provider timeout')),
      Math.min(perCandidateTimeoutMs, remainingMs),
    );

    let streamError: unknown = null;
    let reader: StreamReader | null = null;

    try {
      const result = streamText({
        model: candidate.model,
        instructions,
        messages,
        maxOutputTokens: 300,
        temperature: 0.2,
        maxRetries: candidates.length > 1 ? 0 : 1,
        abortSignal: controller.signal,
        onError: ({ error }) => {
          streamError = error;
        },
      });

      reader = result.stream.getReader() as unknown as StreamReader;

      // Read until we get real text or hit an error/abort
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (value.type === 'error') {
          streamError = value.error;
          break;
        }
        if (value.type === 'abort') {
          streamError = streamError ?? controller.signal.reason ?? new Error('Provider timeout');
          break;
        }
        if (value.type === 'text-delta' && typeof value.text === 'string' && value.text.length > 0) {
          // Success — this provider is working
          firstChunk = value.text;
          activeReader = reader;
          circuitBreaker.recordSuccess(candidateKey, authKey);
          break;
        }
      }
    } catch (err) {
      streamError = streamError ?? err;
    } finally {
      clearTimeout(timeout);
      requestSignal?.removeEventListener('abort', onClientAbort);
    }

    // If we got text, stop trying other providers
    if (firstChunk !== null && activeReader) break;

    // This provider failed — clean up and record
    if (reader) await reader.cancel().catch(() => {});

    const errorMsg = streamError instanceof Error
      ? streamError.message
      : String(streamError ?? 'Empty response stream');

    const failureKind = classifyProviderError(errorMsg, streamError);
    circuitBreaker.recordFailure(candidateKey, authKey, failureKind, errorMsg);

    // Auth failures affect all models on the same provider (same API key)
    if (failureKind === 'auth') failedAuthProviders.add(authKey);

    attemptErrors.push({ provider: candidate.provider, modelId: candidate.modelId, error: errorMsg });
    console.warn(`[chat] Provider failed (${candidate.provider}/${candidate.modelId}):`, errorMsg);
  }

  return { reader: activeReader, firstChunk, attemptErrors };
}

// ─── Response Stream ──────────────────────────────────────────────────────────

/**
 * Wraps a successful provider's stream reader into an HTTP Response.
 *
 * WHY custom ReadableStream (not toDataStreamResponse):
 * 1. We already consumed the first chunk during failover detection
 * 2. We need a per-chunk idle timeout to catch stalled providers
 * 3. We want to accumulate the full reply for FAQ caching
 */
function buildStreamingResponse(
  reader: StreamReader,
  firstChunk: string,
  onComplete?: (fullText: string) => void,
): Response {
  const encoder = new TextEncoder();
  let accumulated = firstChunk;
  let interrupted = false;

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(firstChunk));
    },

    async pull(controller) {
      try {
        while (true) {
          // Race the next chunk against an idle timeout
          let idleTimer: ReturnType<typeof setTimeout> | undefined;
          const readResult = await Promise.race([
            reader.read(),
            new Promise<never>((_, reject) => {
              idleTimer = setTimeout(() => {
                void reader.cancel('Stream idle timeout').catch(() => {});
                reject(new Error('Stream idle timeout'));
              }, STREAM_IDLE_TIMEOUT_MS);
            }),
          ]).finally(() => {
            if (idleTimer !== undefined) clearTimeout(idleTimer);
          });

          const { done, value } = readResult;

          if (done) {
            // Stream completed — cache the reply if requested
            if (!interrupted && onComplete && accumulated.trim().length >= 20) {
              onComplete(accumulated);
            }
            controller.close();
            return;
          }

          if (value.type === 'error' || value.type === 'abort') {
            interrupted = true;
            console.error('Chat mid-stream error:', value.error ?? value.type);
            controller.error(value.error instanceof Error ? value.error : new Error('Stream interrupted'));
            return;
          }

          if (value.type === 'text-delta' && typeof value.text === 'string' && value.text.length > 0) {
            accumulated += value.text;
            controller.enqueue(encoder.encode(value.text));
            return;
          }
        }
      } catch (err) {
        interrupted = true;
        controller.error(err);
      }
    },

    async cancel(reason) {
      interrupted = true;
      await reader.cancel(reason).catch(() => {});
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Chat-Cache': 'MISS',
    },
  });
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Stream a chat response, automatically failing over across configured AI providers.
 *
 * Returns a streaming HTTP Response on success, or a JSON error Response (500/502).
 *
 * Usage in route.ts:
 * ```ts
 * return streamChatWithFailover({ messages, instructions, requestSignal: req.signal });
 * ```
 */
export async function streamChatWithFailover(options: StreamChatOptions): Promise<Response> {
  const { messages, instructions, requestSignal, onComplete } = options;

  // 1. Resolve which AI providers are available from env vars
  const { candidates, skippedReasons } = resolveAICandidates();

  if (candidates.length === 0) {
    console.error('Chat config error — no valid AI provider configured:', skippedReasons);
    return Response.json({ error: 'Assistant service is not configured.' }, { status: 500 });
  }
  if (skippedReasons.length > 0) {
    console.warn('[chat] Some AI candidates were skipped:', skippedReasons);
  }

  // 2. Try each provider until one streams text
  const { reader, firstChunk, attemptErrors } = await tryProvidersUntilFirstToken(
    candidates,
    messages,
    instructions,
    requestSignal,
  );

  // 3. All failed → 502
  if (firstChunk === null || !reader) {
    console.error('All AI provider candidates failed:', { attemptErrors, skippedReasons });
    return Response.json(
      { error: 'Assistant service is temporarily unavailable. Please try again.' },
      { status: 502 },
    );
  }

  // 4. Stream the response
  return buildStreamingResponse(reader, firstChunk, onComplete);
}
