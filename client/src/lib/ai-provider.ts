import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
export const NVIDIA_NIM_BASE_URL = 'https://integrate.api.nvidia.com/v1';

export interface ResolvedModelCandidate {
  provider: 'gemini' | 'openai' | 'openrouter' | 'nvidia' | 'openai-compatible';
  modelId: string;
  baseURL?: string;
  model: LanguageModel;
}

export interface ProviderResolutionResult {
  candidates: ResolvedModelCandidate[];
  skippedReasons: string[];
}

type EnvRecord = Record<string, string | undefined>;

function inferOpenAICompatibleEndpoint(apiKey?: string): {
  provider: 'openrouter' | 'nvidia';
  baseURL: string;
} | null {
  const key = apiKey?.trim();
  if (!key) return null;
  if (key.startsWith('sk-or-')) {
    return { provider: 'openrouter', baseURL: OPENROUTER_BASE_URL };
  }
  if (key.startsWith('nvapi-')) {
    return { provider: 'nvidia', baseURL: NVIDIA_NIM_BASE_URL };
  }
  return null;
}

function normalizeBaseUrl(url?: string): string | undefined {
  const cleaned = url?.trim().replace(/\/+$/, '');
  return cleaned || undefined;
}

function isGoogleModelId(modelId: string): boolean {
  return /^(gemini|gemma|learnlm)-/i.test(modelId);
}

function isOpenAIModelId(modelId: string): boolean {
  return /^(gpt-|chatgpt-|o[1-9](-|$))/i.test(modelId);
}

function labelForBaseUrl(baseURL: string): 'openrouter' | 'nvidia' | 'openai-compatible' {
  if (baseURL.includes('openrouter.ai')) return 'openrouter';
  if (baseURL.includes('nvidia.com')) return 'nvidia';
  return 'openai-compatible';
}

function createCompatibleModel(options: {
  modelId: string;
  baseURL: string;
  apiKey: string;
  siteUrl: string;
}): ResolvedModelCandidate {
  const provider = labelForBaseUrl(options.baseURL);
  const headers =
    provider === 'openrouter'
      ? {
          'HTTP-Referer': options.siteUrl,
          'X-Title': 'Everest Assistant',
        }
      : undefined;

  const client = createOpenAI({
    baseURL: options.baseURL,
    apiKey: options.apiKey,
    ...(headers ? { headers } : {}),
  });

  return {
    provider,
    modelId: options.modelId,
    baseURL: options.baseURL,
    // Third-party OpenAI-compatible gateways (NIM, OpenRouter, Groq, etc.) use /chat/completions
    model: client.chat(options.modelId),
  };
}

function resolveSingleCandidate(options: {
  modelId: string;
  isFallback: boolean;
  explicitBaseUrl?: string;
  explicitApiKey?: string;
  env: EnvRecord;
  siteUrl: string;
}): { candidate?: ResolvedModelCandidate; reason?: string } {
  const modelId = options.modelId.trim();
  if (!modelId) return { reason: 'Empty model identifier' };

  const baseUrl = normalizeBaseUrl(options.explicitBaseUrl);
  const explicitKey = options.explicitApiKey?.trim();
  const { env, siteUrl, isFallback } = options;

  const primaryBaseUrl = normalizeBaseUrl(env.AI_BASE_URL);
  const rawPrimaryAiKey = env.AI_API_KEY?.trim();
  const rawOpenAiKey = env.OPENAI_API_KEY?.trim();
  const rawGeminiKey = env.GEMINI_API_KEY?.trim() || env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();

  // 1. Explicit baseURL (works with NVIDIA NIM, OpenRouter, Groq, Together, Ollama, etc.)
  if (baseUrl) {
    const providerHint = labelForBaseUrl(baseUrl);
    const matchingEnvKey =
      (providerHint === 'openrouter'
        ? env.OPENROUTER_API_KEY?.trim() ||
          (rawPrimaryAiKey?.startsWith('sk-or-') ? rawPrimaryAiKey : undefined) ||
          (rawOpenAiKey?.startsWith('sk-or-') ? rawOpenAiKey : undefined)
        : undefined) ||
      (providerHint === 'nvidia'
        ? env.NVIDIA_API_KEY?.trim() ||
          (rawPrimaryAiKey?.startsWith('nvapi-') ? rawPrimaryAiKey : undefined) ||
          (rawOpenAiKey?.startsWith('nvapi-') ? rawOpenAiKey : undefined)
        : undefined);

    // Only reuse primary AI_API_KEY on fallback when hitting the same gateway URL
    const canReusePrimaryAiKey = !isFallback || baseUrl === primaryBaseUrl;

    const key =
      explicitKey ||
      matchingEnvKey ||
      (canReusePrimaryAiKey ? rawPrimaryAiKey : undefined) ||
      (baseUrl.includes('generativelanguage.googleapis.com') ? rawGeminiKey : undefined) ||
      (!isFallback && providerHint === 'openai-compatible' ? rawOpenAiKey : undefined);

    if (!key) {
      return {
        reason: `Missing API key for ${modelId} (baseURL=${baseUrl}); set ${
          isFallback ? 'AI_FALLBACK_API_KEY' : 'AI_API_KEY'
        }`,
      };
    }

    return {
      candidate: createCompatibleModel({ modelId, baseURL: baseUrl, apiKey: key, siteUrl }),
    };
  }

  // 2. Direct Google Gemini models (never contain '/', e.g. gemini-flash-lite-latest)
  if (isGoogleModelId(modelId)) {
    const inferredExplicit = inferOpenAICompatibleEndpoint(explicitKey);
    if (inferredExplicit && explicitKey) {
      return {
        candidate: createCompatibleModel({
          modelId,
          baseURL: inferredExplicit.baseURL,
          apiKey: explicitKey,
          siteUrl,
        }),
      };
    }

    const geminiKey =
      explicitKey ||
      rawGeminiKey ||
      (rawPrimaryAiKey?.startsWith('AIza') ? rawPrimaryAiKey : undefined) ||
      (!isFallback && !primaryBaseUrl && !inferOpenAICompatibleEndpoint(rawPrimaryAiKey)
        ? rawPrimaryAiKey
        : undefined);

    if (geminiKey) {
      const googleClient = createGoogleGenerativeAI({ apiKey: geminiKey });
      return {
        candidate: {
          provider: 'gemini',
          modelId,
          model: googleClient(modelId),
        },
      };
    }

    if (isFallback && primaryBaseUrl && rawPrimaryAiKey) {
      return {
        candidate: createCompatibleModel({
          modelId,
          baseURL: primaryBaseUrl,
          apiKey: rawPrimaryAiKey,
          siteUrl,
        }),
      };
    }

    return { reason: `Missing GEMINI_API_KEY for ${modelId}` };
  }

  // 3. Direct OpenAI models (gpt-*, chatgpt-*, o1/o3/o4...)
  if (isOpenAIModelId(modelId)) {
    const rawKey =
      explicitKey ||
      rawOpenAiKey ||
      (!isFallback && !primaryBaseUrl ? rawPrimaryAiKey : undefined);

    if (!rawKey) {
      if (isFallback && primaryBaseUrl && rawPrimaryAiKey) {
        return {
          candidate: createCompatibleModel({
            modelId,
            baseURL: primaryBaseUrl,
            apiKey: rawPrimaryAiKey,
            siteUrl,
          }),
        };
      }
      return { reason: `Missing OPENAI_API_KEY for ${modelId}` };
    }

    // If an OpenRouter/NVIDIA key was supplied directly, route through its gateway automatically
    const inferred = inferOpenAICompatibleEndpoint(rawKey);
    if (inferred) {
      return {
        candidate: createCompatibleModel({
          modelId,
          baseURL: inferred.baseURL,
          apiKey: rawKey,
          siteUrl,
        }),
      };
    }

    const openaiClient = createOpenAI({ apiKey: rawKey });
    return {
      candidate: {
        provider: 'openai',
        modelId,
        model: openaiClient(modelId),
      },
    };
  }

  // 4. Third-party gateway model IDs (e.g. meta/llama-3.1-8b-instruct, anthropic/claude-3.5-haiku, google/gemini-2.5-flash)
  // Optional explicit disambiguation prefixes: "openrouter:<model>" or "nvidia:<model>"
  const hasExplicitOpenRouterPrefix = modelId.startsWith('openrouter:');
  const hasExplicitNvidiaPrefix = modelId.startsWith('nvidia:');
  const gatewayModelId = hasExplicitOpenRouterPrefix
    ? modelId.slice('openrouter:'.length).trim()
    : hasExplicitNvidiaPrefix
      ? modelId.slice('nvidia:'.length).trim()
      : modelId;

  if (!gatewayModelId) {
    return { reason: `Empty model identifier after prefix in ${modelId}` };
  }

  // Self-identifying gateway keys (sk-or-* for OpenRouter, nvapi-* for NVIDIA NIM) work for both primary & fallback
  const inferredExplicitKey = inferOpenAICompatibleEndpoint(explicitKey);
  if (inferredExplicitKey && explicitKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: inferredExplicitKey.baseURL,
        apiKey: explicitKey,
        siteUrl,
      }),
    };
  }

  const inferredPrimaryKey = inferOpenAICompatibleEndpoint(rawPrimaryAiKey);
  if (!isFallback && inferredPrimaryKey && rawPrimaryAiKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: inferredPrimaryKey.baseURL,
        apiKey: rawPrimaryAiKey,
        siteUrl,
      }),
    };
  }

  // Dedicated provider environment variables (safe across both primary & cross-provider fallback)
  const nvidiaKey = env.NVIDIA_API_KEY?.trim();
  const openRouterKey = env.OPENROUTER_API_KEY?.trim();

  if (hasExplicitOpenRouterPrefix) {
    if (!openRouterKey) {
      return { reason: `Missing OPENROUTER_API_KEY for ${modelId}` };
    }
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: OPENROUTER_BASE_URL,
        apiKey: openRouterKey,
        siteUrl,
      }),
    };
  }

  if (hasExplicitNvidiaPrefix) {
    if (!nvidiaKey) {
      return { reason: `Missing NVIDIA_API_KEY for ${modelId}` };
    }
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: NVIDIA_NIM_BASE_URL,
        apiKey: nvidiaKey,
        siteUrl,
      }),
    };
  }

  if (
    openRouterKey &&
    (gatewayModelId.includes(':free') ||
      gatewayModelId.startsWith('anthropic/') ||
      gatewayModelId.startsWith('openai/') ||
      gatewayModelId.startsWith('google/gemini') ||
      gatewayModelId.startsWith('meta-llama/') ||
      gatewayModelId.startsWith('x-ai/') ||
      gatewayModelId.startsWith('deepseek/') ||
      !nvidiaKey)
  ) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: OPENROUTER_BASE_URL,
        apiKey: openRouterKey,
        siteUrl,
      }),
    };
  }

  if (nvidiaKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: NVIDIA_NIM_BASE_URL,
        apiKey: nvidiaKey,
        siteUrl,
      }),
    };
  }

  // Fallback sharing primary custom gateway (AI_BASE_URL or self-identifying AI_API_KEY prefix)
  if (isFallback && primaryBaseUrl && rawPrimaryAiKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: primaryBaseUrl,
        apiKey: rawPrimaryAiKey,
        siteUrl,
      }),
    };
  }

  if (isFallback && inferredPrimaryKey && rawPrimaryAiKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: inferredPrimaryKey.baseURL,
        apiKey: rawPrimaryAiKey,
        siteUrl,
      }),
    };
  }

  const openaiFallbackInferred = inferOpenAICompatibleEndpoint(rawOpenAiKey);
  if (openaiFallbackInferred && rawOpenAiKey) {
    return {
      candidate: createCompatibleModel({
        modelId: gatewayModelId,
        baseURL: openaiFallbackInferred.baseURL,
        apiKey: rawOpenAiKey,
        siteUrl,
      }),
    };
  }

  if ((isFallback && explicitKey) || (!isFallback && rawPrimaryAiKey)) {
    return {
      reason: `Missing ${isFallback ? 'AI_FALLBACK_BASE_URL' : 'AI_BASE_URL'} for ${modelId} (non-OpenRouter/NVIDIA keys require an explicit base URL)`,
    };
  }

  return {
    reason: `No compatible provider credentials found for ${modelId}; set AI_BASE_URL + AI_API_KEY (or OPENROUTER_API_KEY / NVIDIA_API_KEY)`,
  };
}

/**
 * Resolves the ordered list of primary + fallback AI models strictly from environment variables.
 */
export function resolveAICandidates(
  env: EnvRecord = process.env,
  siteUrl: string = env.NEXT_PUBLIC_SITE_URL || 'https://eevsgroup.com'
): ProviderResolutionResult {
  const candidates: ResolvedModelCandidate[] = [];
  const skippedReasons: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (
    modelId: string,
    isFallback: boolean,
    explicitBaseUrl?: string,
    explicitApiKey?: string
  ) => {
    const res = resolveSingleCandidate({
      modelId,
      isFallback,
      explicitBaseUrl,
      explicitApiKey,
      env,
      siteUrl,
    });
    if (res.candidate) {
      const key = `${res.candidate.provider}:${res.candidate.baseURL ?? ''}:${res.candidate.modelId}`;
      if (!seen.has(key)) {
        seen.add(key);
        candidates.push(res.candidate);
      }
    } else if (res.reason) {
      skippedReasons.push(res.reason);
    }
  };

  // Primary model from AI_MODEL (falls back to provider defaults if AI_MODEL is unset)
  const configuredPrimary = env.AI_MODEL?.trim();
  if (configuredPrimary) {
    pushUnique(configuredPrimary, false, env.AI_BASE_URL, env.AI_API_KEY);
  } else if (env.GEMINI_API_KEY?.trim() || env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    pushUnique('gemini-flash-lite-latest', false);
  } else if (env.OPENAI_API_KEY?.trim()) {
    pushUnique('gpt-4o-mini', false);
  } else if (env.NVIDIA_API_KEY?.trim()) {
    pushUnique('nvidia/nemotron-3.5-bolt-e4b', false);
  } else {
    skippedReasons.push('AI_MODEL is not set');
  }

  // Optional ordered fallback list (comma-separated in AI_FALLBACK_MODEL)
  const fallbackRaw = env.AI_FALLBACK_MODEL?.trim();
  if (fallbackRaw) {
    const fallbackModels = fallbackRaw
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    for (const fbModel of fallbackModels) {
      pushUnique(fbModel, true, env.AI_FALLBACK_BASE_URL, env.AI_FALLBACK_API_KEY);
    }
  }

  return { candidates, skippedReasons };
}
