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

let cached: AIProvider | null = null;

/** Returns the configured AI provider (currently a graceful no-op stub). */
export function getAIProvider(): AIProvider {
  if (cached) return cached;

  const selection = process.env.AI_PROVIDER;
  // Future: switch (selection) { case 'openai': cached = new OpenAIProvider(); … }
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
