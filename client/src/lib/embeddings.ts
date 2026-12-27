import crypto from 'node:crypto';

/**
 * Deterministic fingerprint of the knowledge base (ids + contents).
 * Stored next to generated vectors; runtime rejects vectors that no longer match the KB.
 */
export function computeContentHash(items: ReadonlyArray<{ id: string; content: string }>): string {
  const hash = crypto.createHash('sha256');
  for (const item of items) {
    hash.update(item.id);
    hash.update('\n');
    hash.update(item.content);
    hash.update('\n');
  }
  return hash.digest('hex');
}

/**
 * Optional embeddings layer for hybrid retrieval.
 *
 * Design rules (same spirit as the rest of the pipeline):
 * - FAIL-OPEN ALWAYS: missing keys, network errors, model/dimension mismatch — in every
 *   case the caller gets null/empty and the lexical retriever takes over untouched.
 * - No runtime file IO: vectors ship as a generated TS module (knowledge-embeddings.ts),
 *   so serverless bundles are self-contained. Generate with `npm run embed`.
 * - Provider-agnostic: Gemini text-embedding-004 (768d) or OpenAI text-embedding-3-small (1536d).
 */

export interface EmbeddingConfig {
  provider: 'gemini' | 'openai';
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export function getEmbeddingConfig(env: NodeJS.ProcessEnv = process.env): EmbeddingConfig | null {
  const geminiKey = env.GEMINI_API_KEY?.trim() || env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const openaiKey = env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    return {
      provider: 'gemini',
      apiKey: geminiKey,
      model: env.EMBEDDING_MODEL?.trim() || 'text-embedding-004',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    };
  }
  if (openaiKey) {
    return {
      provider: 'openai',
      apiKey: openaiKey,
      model: env.EMBEDDING_MODEL?.trim() || 'text-embedding-3-small',
      baseUrl: (env.EMBEDDING_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''),
    };
  }
  return null;
}

export interface KnowledgeVectors {
  model: string;
  /** sha256 fingerprint of the knowledge base the vectors were generated from */
  contentHash: string;
  vectors: Record<string, number[]>;
}

/** Cosine similarity of two vectors; 0 when either is empty or dimension-mismatched. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(magA) * Math.sqrt(magB))));
}

export function configuredModelMatches(vectorsModel: string, config: EmbeddingConfig): boolean {
  return vectorsModel === `${config.provider}:${config.model}`;
}

/** Embed texts; returns null on any failure (fail-open). Chunks are embedded in batches. */
export async function embedTexts(
  texts: string[],
  config: EmbeddingConfig,
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT',
  timeoutMs = 10_000,
): Promise<number[][] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let result: number[][] | null = null;

    if (config.provider === 'gemini') {
      const res = await fetch(
        `${config.baseUrl}/models/${config.model}:batchEmbedContents`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
          body: JSON.stringify({
            requests: texts.map((text) => ({
              model: `models/${config.model}`,
              content: { parts: [{ text: text.slice(0, 2000) }] },
              taskType,
            })),
          }),
          signal: controller.signal,
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { embeddings?: Array<{ values?: number[] }> };
        const vectors = (data.embeddings ?? []).map((e) => e.values ?? []);
        if (vectors.length === texts.length && vectors.every((v) => v.length > 0)) {
          result = vectors;
        }
      }
    } else {
      const res = await fetch(`${config.baseUrl}/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
        body: JSON.stringify({ model: config.model, input: texts.map((t) => t.slice(0, 2000)) }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as { data?: Array<{ index?: number; embedding?: number[] }> };
        const sorted = [...(data.data ?? [])].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
        const vectors = sorted.map((d) => d.embedding ?? []);
        if (vectors.length === texts.length && vectors.every((v) => v.length > 0)) {
          result = vectors;
        }
      }
    }

    clearTimeout(timer);
    return result;
  } catch {
    return null;
  }
}
