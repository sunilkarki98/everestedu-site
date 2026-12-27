/**
 * Chat API Route — /api/chat
 *
 * Receives user messages, retrieves relevant EEVS knowledge (RAG),
 * and streams an AI response with automatic multi-provider failover.
 *
 * REQUEST:  POST { messages: [{ role, content }, ...] }
 * RESPONSE: Streaming text/plain (word-by-word)
 *
 * Flow:
 *  1. Rate limit by IP
 *  2. Sanitize & validate messages
 *  3. Check FAQ cache (single-turn questions get instant cached replies)
 *  4. Build grounded instructions (RAG retrieval from EEVS knowledge base)
 *  5. Stream AI response with failover across Gemini → OpenAI → NVIDIA → OpenRouter
 *
 * All streaming/failover complexity lives in lib/chat-stream.ts.
 * All knowledge retrieval lives in lib/chat-knowledge.ts.
 */

import { buildInstructions, selectRelevantContext } from '@/lib/chat-knowledge';
import { redactSensitiveText } from '@/lib/chatbot-summary';
import { embedTexts, getEmbeddingConfig } from '@/lib/embeddings';
import { streamChatWithFailover } from '@/lib/chat-stream';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';
import { BoundedTTLCache, buildSingleTurnCacheKey, sanitizeChatMessages } from '@/lib/resilience';
import type { SanitizedChatMessage } from '@/lib/resilience';

// Chat route: accepts an optional structured visitor profile from the widget.
// Strict whitelist — unknown shapes are dropped rather than trusted.
function sanitizeVisitorProfile(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 160);
  if (!/^[a-z]+=[a-z0-9 .-]{1,40}(\s\|\s[a-z]+=[a-z0-9 .-]{1,40})*$/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export const maxDuration = 60;

// 20 chat messages per minute per IP
const chatLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

// Cache replies for single-turn FAQ questions (e.g. "What are your office hours?")
// so identical questions from different users get instant responses without an AI call.
const faqCache = new BoundedTTLCache<string>({ maxEntries: 200, ttlMs: 10 * 60_000 });

// Cache query embeddings so repeat/near-identical questions never pay the provider round-trip again
const queryEmbeddingCache = new BoundedTTLCache<number[]>({ maxEntries: 100, ttlMs: 30 * 60_000 });

export async function POST(req: Request) {
  try {
    // ── 1. Rate Limit ──
    const ip = getClientIp(req);
    const { allowed, resetMs } = chatLimiter.check(ip);
    if (!allowed) {
      return Response.json(
        { error: 'Too many requests. Please wait a moment before sending another message.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(resetMs / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    // ── 2. Parse & Validate ──
    let body: { messages?: unknown; visitorProfile?: unknown };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request body' }, { status: 400 });
    }

    const messages = sanitizeChatMessages(body?.messages, {
      maxMessages: 6,
      maxCharsPerMessage: 1200,
    });
    if (!messages) {
      return Response.json({ error: 'Invalid messages payload' }, { status: 400 });
    }

    // ── 3. FAQ Cache ──
    const cacheKey = buildSingleTurnCacheKey(messages);
    if (cacheKey) {
      const cached = faqCache.get(cacheKey);
      if (cached) {
        return new Response(cached, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'X-Chat-Cache': 'HIT',
          },
        });
      }
    }

    // ── 4. Build Grounded Instructions (RAG) ──
    const visitorProfile = sanitizeVisitorProfile(body?.visitorProfile);

    // Optional semantic retrieval (fail-open): embed the visitor's message when a provider is configured.
    const lastUserMessage = [...messages].reverse().find((m: SanitizedChatMessage) => m.role === 'user')?.content ?? '';
    const embeddingConfig = getEmbeddingConfig();
    let queryEmbedding: number[] | null = null;
    if (embeddingConfig && lastUserMessage) {
      const cacheKey = lastUserMessage.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 200);
      queryEmbedding = queryEmbeddingCache.get(cacheKey) ?? null;
      if (!queryEmbedding) {
        queryEmbedding = await embedTexts([lastUserMessage], embeddingConfig, 'RETRIEVAL_QUERY', 4_000).then(
          (v) => v?.[0] ?? null
        );
        if (queryEmbedding) queryEmbeddingCache.set(cacheKey, queryEmbedding);
      }
    }

    const matchedDetails = selectRelevantContext(messages, queryEmbedding ?? undefined);
    if (!matchedDetails) {
      // KB miss — surface for the "teach the bot" backlog (never log PII, only the question shape)
      console.warn('[chat] KB miss — no knowledge chunks matched', JSON.stringify({ q: redactSensitiveText(lastUserMessage.slice(0, 120)) }));
    }
    const instructions = buildInstructions(messages, visitorProfile, matchedDetails);

    // ── 5. Stream AI Response ──
    return streamChatWithFailover({
      messages,
      instructions,
      requestSignal: req.signal,
      onComplete: cacheKey
        ? (fullText) => faqCache.set(cacheKey, fullText)
        : undefined,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
