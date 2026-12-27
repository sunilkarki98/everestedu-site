/**
 * Generates src/lib/knowledge-embeddings.ts from the live knowledge chunks.
 * Usage: set -a; source .env.local; set +a; npm run embed
 *        (tsx does NOT auto-load .env.local — export the keys first)
 * Requires: GEMINI_API_KEY or OPENAI_API_KEY (see .env.example).
 */
import fs from 'node:fs';
import path from 'node:path';
import { KNOWLEDGE_CHUNKS } from '../src/lib/chat-knowledge';
import { computeContentHash, cosineSimilarity, embedTexts, getEmbeddingConfig } from '../src/lib/embeddings';
import type { KnowledgeVectors } from '../src/lib/embeddings';

async function main() {
  const config = getEmbeddingConfig();
  if (!config) {
    console.error('No embedding provider configured. Set GEMINI_API_KEY or OPENAI_API_KEY.');
    process.exit(1);
  }
  console.log(`Embedding ${KNOWLEDGE_CHUNKS.length} chunks via ${config.provider}:${config.model} …`);

  const ids = KNOWLEDGE_CHUNKS.map((c) => c.id);
  const docs = KNOWLEDGE_CHUNKS.map((c) => `${c.content}`);

  const vectors: Record<string, number[]> = {};
  // Batch in groups of 20 to stay under provider request limits
  for (let i = 0; i < docs.length; i += 20) {
    const slice = docs.slice(i, i + 20);
    const embedded = await embedTexts(slice, config, 'RETRIEVAL_DOCUMENT', 30_000);
    if (!embedded) {
      console.error(`Embedding batch failed at offset ${i}. Aborting — no file written.`);
      process.exit(1);
    }
    slice.forEach((_, j) => {
      vectors[ids[i + j]] = embedded[j];
    });
    console.log(`  embedded ${Math.min(i + 20, docs.length)}/${docs.length}`);
  }

  const contentHash = computeContentHash(KNOWLEDGE_CHUNKS.map((c) => ({ id: c.id, content: c.content })));
  const out: KnowledgeVectors = { model: `${config.provider}:${config.model}`, contentHash, vectors };
  const target = path.join(process.cwd(), 'src', 'lib', 'knowledge-embeddings.ts');
  const file = `/**\n * GENERATED FILE — do not edit by hand.\n * Regenerate with: npm run embed\n * Model: ${out.model} | chunks: ${ids.length}\n */\nimport type { KnowledgeVectors } from '@/lib/embeddings';\n\nconst knowledgeVectors: KnowledgeVectors = ${JSON.stringify(out, null, 1)};\n\nexport default knowledgeVectors;\n`;
  fs.writeFileSync(target, file);

  // Quick self-check: query "cheapest uni in perth wa" should rank destinations/universities high
  const probe = await embedTexts(['cheapest uni in perth wa'], config, 'RETRIEVAL_QUERY', 15_000);
  if (probe) {
    const ranked = ids
      .map((id) => ({ id, sim: cosineSimilarity(probe[0], vectors[id]) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 5)
      .map((r) => `${r.id} (${r.sim.toFixed(3)})`);
    console.log('Probe "cheapest uni in perth wa" → top-5:', ranked.join(', '));
  }

  console.log(`Wrote ${target} (${Math.round(fs.statSync(target).size / 1024)} KB)`);
}

void main();
