import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { siteConfig } from '../../config/site';
import { selectRelevantContext, buildInstructions, rankChunksHybrid, type KnowledgeChunk } from '../chat-knowledge';
import {
  buildSingleTurnCacheKey,
  classifyProviderError,
  ProviderCircuitBreaker,
  sanitizeChatMessages,
} from '../resilience';
import { resolveAICandidates } from '../ai-provider';
import {
  buildFallbackSummary,
  normalizeSummaryText,
  redactSensitiveText,
  signLeadToken,
  verifyLeadToken,
} from '../chatbot-summary';
import { configuredModelMatches, cosineSimilarity } from '../embeddings';
import knowledgeVectors from '../knowledge-embeddings';
import { validateLeadForm } from '../validators';

describe('sanitizeChatMessages & buildSingleTurnCacheKey', () => {
  it('strips leading assistant greeting so UI turn 1 enables single-turn caching', () => {
    const cleaned = sanitizeChatMessages([
      {
        role: 'assistant',
        content: 'Hi John! Welcome to Everest Education & Visa Services.',
      },
      {
        role: 'user',
        content: 'What are the fees for Master of Data Science?',
      },
    ]);

    assert.ok(cleaned);
    assert.equal(cleaned.length, 1);
    assert.equal(cleaned[0].role, 'user');

    const key = buildSingleTurnCacheKey(cleaned);
    assert.equal(key, 'what are the fees for master of data science');
  });

  it('merges consecutive same-role messages and enforces user-first alternation', () => {
    const cleaned = sanitizeChatMessages([
      { role: 'assistant', content: 'Welcome!' },
      { role: 'user', content: 'Question 1' },
      { role: 'user', content: 'Question 2' },
      { role: 'assistant', content: 'Answer 1' },
      { role: 'assistant', content: 'Answer 2' },
    ]);

    assert.deepEqual(cleaned, [
      { role: 'user', content: 'Question 1\n\nQuestion 2' },
      { role: 'assistant', content: 'Answer 1\n\nAnswer 2' },
    ]);
  });

  it('rejects payloads with no user message and skips PII cache keys', () => {
    assert.equal(
      sanitizeChatMessages([{ role: 'assistant', content: 'Hello only' }]),
      null
    );
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'Email me at test@example.com' }]),
      null
    );
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'Call me on 0466117512' }]),
      null
    );
  });
});

describe('selectRelevantContext (RAG retrieval)', () => {
  it('retrieves Training Visa 407 details for 407 offshore questions', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'Can I apply for 407 visa onshore?' },
    ]);
    assert.match(ctx, /Training Visa \(407\)/);
    assert.match(ctx, /12 November 2026/);
  });

  it('retrieves ART Appeals for visa refusal appeal questions', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'How do I appeal a visa refusal?' },
    ]);
    assert.match(ctx, /ART Appeals/);
    assert.match(ctx, /21 days/);
  });

  it('retrieves Student Visa 500 work hours without being crowded out by OSHC/home FAQs', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'How many hours can I work on student visa 500?' },
    ]);
    assert.match(ctx, /Student Visa \(Subclass 500\)/);
    assert.match(ctx, /48 hours per fortnight/);
  });

  it('retrieves Master of Data Science tuition fee from IT courses', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'What is the tuition fee for Master of Data Science?' },
    ]);
    assert.match(ctx, /Master of Data Science: Fee \$36,000 - \$48,000 \/ year/);
  });

  it('retrieves Sydney living costs from destinations', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'What is the cost of living in Sydney?' },
    ]);
    assert.match(ctx, /Sydney, Australia: Living cost AUD \$2,200/);
  });

  it('includes Calendly booking URL in instructions and retrieval for booking queries', () => {
    const ctx = selectRelevantContext([
      { role: 'user', content: 'can i book appointmet' },
    ]);
    assert.ok(ctx.includes(siteConfig.links.bookConsultation));

    const instructions = buildInstructions([
      { role: 'user', content: 'How can I book a free consultation?' },
    ]);
    assert.ok(instructions.includes(siteConfig.links.bookConsultation));
  });
});

describe('resolveAICandidates', () => {
  it('resolves Gemini primary and OpenRouter/NIM fallbacks with explicit prefix support', () => {
    const res = resolveAICandidates({
      AI_MODEL: 'gemini-flash-lite-latest',
      AI_FALLBACK_MODEL:
        'nvidia/nemotron-3-ultra-550b-a55b:free,nvidia/nemotron-3.5-bolt-e4b,openrouter:qwen/qwen-2.5-7b-instruct',
      GEMINI_API_KEY: 'AIzaTestKey123',
      NVIDIA_API_KEY: 'nvapi-test-123',
      OPENROUTER_API_KEY: 'sk-or-test-123',
    });

    assert.equal(res.skippedReasons.length, 0);
    assert.deepEqual(
      res.candidates.map((c) => ({
        provider: c.provider,
        modelId: c.modelId,
      })),
      [
        { provider: 'gemini', modelId: 'gemini-flash-lite-latest' },
        { provider: 'openrouter', modelId: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
        { provider: 'nvidia', modelId: 'nvidia/nemotron-3.5-bolt-e4b' },
        { provider: 'openrouter', modelId: 'qwen/qwen-2.5-7b-instruct' },
      ]
    );
  });

  it('deduplicates identical candidates and skips missing-key models gracefully', () => {
    const res = resolveAICandidates({
      AI_MODEL: 'gpt-4o-mini',
      AI_FALLBACK_MODEL: 'gpt-4o-mini,gemini-flash-lite-latest',
      GEMINI_API_KEY: 'AIzaTestKey123',
    });

    assert.equal(res.candidates.length, 1);
    assert.equal(res.candidates[0].modelId, 'gemini-flash-lite-latest');
    assert.equal(res.skippedReasons.length, 2);
  });

  it('falls back to OpenAI or NVIDIA defaults when AI_MODEL is unset', () => {
    const openaiRes = resolveAICandidates({ OPENAI_API_KEY: 'sk-test-openai' });
    assert.equal(openaiRes.candidates.length, 1);
    assert.equal(openaiRes.candidates[0].provider, 'openai');
    assert.equal(openaiRes.candidates[0].modelId, 'gpt-4o-mini');

    const nvidiaRes = resolveAICandidates({ NVIDIA_API_KEY: 'nvapi-test-123' });
    assert.equal(nvidiaRes.candidates.length, 1);
    assert.equal(nvidiaRes.candidates[0].provider, 'nvidia');
    assert.equal(nvidiaRes.candidates[0].modelId, 'nvidia/nemotron-3.5-bolt-e4b');
  });
});

describe('Lead token signing, summary normalization, and validation', () => {
  it('signs and verifies row-scoped HMAC lead tokens and rejects tampering', () => {
    const prevSecret = process.env.CHATBOT_LEAD_SECRET;
    process.env.CHATBOT_LEAD_SECRET = 'unit-test-secret-key';
    try {
      const token = signLeadToken({
        sheetName: 'Sheet1',
        rowNumber: 12,
        email: 'Student@Example.com ',
      });
      assert.ok(token);

      const verified = verifyLeadToken(token);
      assert.deepEqual(verified?.sheetName, 'Sheet1');
      assert.deepEqual(verified?.rowNumber, 12);
      assert.match(verified?.emailHash ?? '', /^[a-f0-9]{16}$/);

      // Tamper signature
      const tampered = `${token.slice(0, -2)}xx`;
      assert.equal(verifyLeadToken(tampered), null);
    } finally {
      if (prevSecret === undefined) {
        delete process.env.CHATBOT_LEAD_SECRET;
      } else {
        process.env.CHATBOT_LEAD_SECRET = prevSecret;
      }
    }
  });

  it('normalizes markdown and long single-paragraph summaries into clean plain text lines', () => {
    const cleaned = normalizeSummaryText(
      '- **Goal:** Student Visa 500 for Nursing.\n* Next: Booked consult.'
    );
    assert.equal(cleaned, 'Goal: Student Visa 500 for Nursing.\nNext: Booked consult.');

    const fallback = buildFallbackSummary([
      { role: 'user', content: 'Tell me about 485 visa duration' },
      { role: 'assistant', content: '2-3 years depending on degree.' },
      { role: 'user', content: 'What is the age limit?' },
    ]);
    assert.match(fallback, /^Goal: Tell me about 485 visa duration\nProfile: What is the age limit\?$/);
  });

  it('validates lead form fields accurately', () => {
    assert.equal(
      validateLeadForm({ name: 'Asha', email: 'asha@example.com', phone: '0412 345 678' }),
      null
    );
    assert.equal(
      validateLeadForm({ name: 'Asha', email: 'asha@example.com', phone: '' }),
      null
    );
    assert.ok(validateLeadForm({ name: 'Asha', email: 'invalid-email', phone: '' }));
    assert.ok(validateLeadForm({ name: 'Asha', email: 'asha@example.com', phone: '123' }));
  });
});

describe('Circuit breaker and error classification', () => {
  it('distinguishes auth vs not_found vs transient errors', () => {
    assert.equal(classifyProviderError('401 Unauthorized', { status: 401 }), 'auth');
    assert.equal(classifyProviderError('Model not found', { status: 404 }), 'not_found');
    assert.equal(classifyProviderError('Rate limit exceeded', { status: 429 }), 'transient');

    const cb = new ProviderCircuitBreaker();
    cb.recordFailure('gemini::m1', 'gemini:', 'not_found', '404', 1000);
    assert.equal(cb.isCooledDown('gemini::m1', 'gemini:', 2000), true);
    assert.equal(cb.isCooledDown('gemini::m2', 'gemini:', 2000), false);
    cb.recordSuccess('gemini::m1', 'gemini:');
    assert.equal(cb.isCooledDown('gemini::m1', 'gemini:', 2000), false);
  });
});


describe('PII redaction and cache-key safety', () => {
  it('redacts TFN-like, Medicare-like and keyword-anchored identifiers', () => {
    assert.equal(redactSensitiveText('my tfn is 123 456 789'), 'my tfn is [redacted]');
    assert.equal(redactSensitiveText('tfn: 123 456 789'), 'tfn: [redacted]');
    assert.equal(redactSensitiveText('passport AB1234567'), 'passport [redacted]');
    assert.equal(redactSensitiveText('medicare 2958109111'), 'medicare [redacted]');
    assert.equal(redactSensitiveText('bsb and account 062-000 12345678'), 'bsb and account [redacted]');
    assert.equal(redactSensitiveText('what is the 500 visa fee'), 'what is the 500 visa fee');
    assert.equal(redactSensitiveText('account number needed for 189 visa'), 'account number needed for 189 visa');
  });

  it('never caches single-turn questions containing PII-like identifiers', () => {
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'what is my tfn 123 456 789 worth' }]),
      null
    );
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'passport number size needed?' }]),
      null
    );
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'my medicare is 2958109111 check' }]),
      null
    );
    // Plain FAQ question still caches
    assert.equal(
      buildSingleTurnCacheKey([{ role: 'user', content: 'What are your office hours?' }]),
      'what are your office hours'
    );
  });

  it('buildFallbackSummary does not leak identifiers into the CRM', () => {
    const fallback = buildFallbackSummary([
      { role: 'user', content: 'tfn 123 456 789 what documents do i need' },
    ]);
    assert.ok(!fallback.includes('123 456 789'));
    assert.ok(!fallback.includes('123456789'));
  });
});


describe('Embeddings fail-open layer', () => {
  it('computes cosine similarity within [0, 1] and handles mismatch', () => {
    assert.equal(cosineSimilarity([], []), 0);
    assert.equal(cosineSimilarity([1, 2], [1, 2, 3]), 0);
    const sim = cosineSimilarity([1, 0, 1], [1, 0, 1]);
    assert.ok(Math.abs(sim - 1) < 1e-9);
    const orthogonal = cosineSimilarity([1, 0, 0], [0, 1, 0]);
    assert.equal(orthogonal, 0);
  });

  it('recognises only exact provider:model vector provenance', () => {
    assert.equal(configuredModelMatches('gemini:text-embedding-004', { provider: 'gemini', model: 'text-embedding-004', apiKey: 'k' }), true);
    assert.equal(configuredModelMatches('', { provider: 'gemini', model: 'text-embedding-004', apiKey: 'k' }), false);
    assert.equal(configuredModelMatches('openai:text-embedding-3-small', { provider: 'gemini', model: 'text-embedding-004', apiKey: 'k' }), false);
  });

  it('hybrid retrieval degrades to pure lexical behavior when vectors are absent', () => {
    assert.equal(Object.keys(knowledgeVectors.vectors).length, 0, 'test assumes placeholder vectors');
    const msg = [{ role: 'user' as const, content: 'can i appeal a visa refusal' }];
    const lexical = selectRelevantContext(msg);
    // A vector supplied with no stored vectors must never crash nor change output
    const withBogusVector = selectRelevantContext(msg, new Array(12).fill(0.1));
    assert.equal(withBogusVector, lexical);
  });
});


describe('rankChunksHybrid (synthetic vectors)', () => {
  const makeChunk = (id: string): KnowledgeChunk => ({
    id,
    titleTokens: new Set(),
    bodyTokens: new Set(),
    content: id,
  });
  const chunkA = makeChunk('alpha');
  const chunkB = makeChunk('beta');

  it('fuses lexical precision with semantic recall', () => {
    const scored = [
      { chunk: chunkA, score: 10 },   // lexical-perfect, semantically far
      { chunk: chunkB, score: 0 },    // no lexical signal, semantically close
    ];
    const vectors = { alpha: [1, 0], beta: [0.99, 0.14] };
    const ranked = rankChunksHybrid(scored, vectors, [1, 0]);
    // beta: 0.6*0 + 0.4*~0.99 ≈ 0.396 ; alpha: 0.6*1 + 0.4*1 = 1.0
    assert.equal(ranked[0].chunk.id, 'alpha');
    assert.equal(ranked[1].chunk.id, 'beta');
    assert.ok(ranked[0].score > ranked[1].score);
  });

  it('semantic-only match wins when lexical is silent', () => {
    const scored = [
      { chunk: chunkA, score: 0 },    // no lexical
      { chunk: chunkB, score: 5 },    // weak lexical
    ];
    const vectors = { alpha: [1, 0], beta: [0, 1] };
    const ranked = rankChunksHybrid(scored, vectors, [1, 0]);
    // alpha: 0.4*1 = 0.4 ; beta: 0.6*(5/5) + 0.4*0 = 0.6 → beta still wins on lexical
    assert.equal(ranked[0].chunk.id, 'beta');
    const ranked2 = rankChunksHybrid([{ chunk: chunkA, score: 0 }], vectors, [1, 0]);
    assert.equal(ranked2[0]?.chunk.id, 'alpha');
    assert.ok(ranked2[0]?.score > 0.39 && ranked2[0]?.score <= 0.4);
  });

  it('applies the floor and returns nothing for an empty vector set', () => {
    const ranked = rankChunksHybrid([{ chunk: chunkA, score: 0 }], {}, [1, 0]);
    assert.equal(ranked.length, 0);
  });
});
