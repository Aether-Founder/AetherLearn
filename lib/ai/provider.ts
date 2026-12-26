// AI provider abstraction.
//
// All AI calls in the app must go through `getAIProvider()` so the backend can
// be swapped (OpenAI, Anthropic, local model, Artisan pipeline…) by changing
// env config — never by editing feature code.
//
// Providers are selected via AI_PROVIDER env var. Currently no provider is
// configured: calls return { ok: false } so features degrade gracefully.
// When a provider key is added (e.g. OPENAI_API_KEY + AI_PROVIDER=openai),
// implement the matching class in lib/ai/providers/ and register it below.

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIGenerateOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json';
}

export interface AIProvider {
  readonly name: string;
  generate(prompt: string, options?: AIGenerateOptions): Promise<AIResult>;
  chat(messages: AIMessage[], options?: AIGenerateOptions): Promise<AIResult>;
}

export type AIResult =
  | { ok: true; text: string; provider: string }
  | { ok: false; error: string; provider: string };

class UnconfiguredProvider implements AIProvider {
  readonly name = 'unconfigured';

  async generate(): Promise<AIResult> {
    return { ok: false, error: 'No AI provider configured', provider: this.name };
  }

  async chat(): Promise<AIResult> {
    return { ok: false, error: 'No AI provider configured', provider: this.name };
  }
}

/**
 * OpenAI-compatible chat-completions provider (works with OpenAI, OpenRouter,
 * Together, local vLLM/Ollama /v1 endpoints). Configured via env:
 *   AI_PROVIDER=openai-compatible
 *   AI_BASE_URL   (e.g. https://api.openrouter.ai/api/v1 or http://localhost:11434/v1)
 *   AI_API_KEY    (optional for local endpoints)
 *   AI_MODEL      (e.g. openai/gpt-4o-mini, llama3.1)
 */
class OpenAICompatibleProvider implements AIProvider {
  readonly name = 'openai-compatible';

  private get config() {
    return {
      baseUrl: (process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, ''),
      apiKey: process.env.AI_API_KEY ?? '',
      model: process.env.AI_MODEL ?? 'gpt-4o-mini',
    };
  }

  async chat(
    messages: AIMessage[],
    options?: AIGenerateOptions
  ): Promise<AIResult> {
    const { baseUrl, apiKey, model } = this.config;
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: options?.model ?? model,
          messages,
          temperature: options?.temperature ?? 0.7,
          max_tokens: options?.maxTokens ?? 2000,
          ...(options?.responseFormat === 'json' ? { response_format: { type: 'json_object' } } : {}),
        }),
      });
      if (!res.ok) {
        return { ok: false, error: `AI provider HTTP ${res.status}`, provider: this.name };
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text) {
        return { ok: false, error: 'AI provider returned empty response', provider: this.name };
      }
      return { ok: true, text, provider: this.name };
    } catch (err) {
      return { ok: false, error: `AI provider request failed: ${err}`, provider: this.name };
    }
  }

  async generate(prompt: string, options?: AIGenerateOptions): Promise<AIResult> {
    return this.chat([{ role: 'user', content: prompt }], options);
  }
}

let cached: AIProvider | null = null;

/** Returns the configured AI provider; fails cleanly when unconfigured. */
export function getAIProvider(): AIProvider {
  if (cached) return cached;

  if (process.env.AI_PROVIDER === 'openai-compatible') {
    cached = new OpenAICompatibleProvider();
    return cached;
  }
  cached = new UnconfiguredProvider();
  return cached;
}

/** Server-side only helper for API routes. */
export async function aiGenerate(
  prompt: string,
  options?: AIGenerateOptions
): Promise<AIResult> {
  return getAIProvider().generate(prompt, options);
}
