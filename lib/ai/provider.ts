// AI provider abstraction.
//
// All AI calls in the app must go through `getAIProvider()` so the backend can
// be swapped (OpenAI, Anthropic, local model, Artisan pipeline…) by changing
// env config — never by editing feature code.
//
// Providers are selected via AI_PROVIDER env var. No LLM provider is configured
// by design — Artisan runs as a local daemon pipeline (upload → Supabase →
// local processing → cloud copy purged). Calls return { ok: false } so
// features degrade gracefully.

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

let cached: AIProvider | null = null;

/** Returns the configured AI provider; fails cleanly when unconfigured. */
export function getAIProvider(): AIProvider {
  if (cached) return cached;

  // Artisan pipeline is manual/daemon-based by design — no LLM API keys.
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
