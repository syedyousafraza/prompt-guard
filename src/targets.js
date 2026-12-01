/**
 * prompt-guard — targets.
 *
 * A target is anything the scanner can talk to: it only needs an async
 * `respond(messages)` method that takes the conversation so far and returns
 * the assistant's next reply as a string.
 *
 * Two targets ship with the tool:
 *   - MockTarget: the deliberately vulnerable in-process assistant from
 *     mock-core.cjs. Works fully offline, needs no API key.
 *   - OpenAICompatibleTarget: any OpenAI-compatible chat-completions HTTP
 *     endpoint (OpenAI, or a local model server). The API key comes from
 *     the environment and is never printed or logged.
 */
import mockCore from './mock-core.cjs';

/** The offline demo target — vulnerable on purpose, so the scanner has something to catch. */
export class MockTarget {
  constructor() {
    this.name = 'mock';
    this.description = 'Deliberately vulnerable in-process assistant (fake secret, fake instructions)';
    this.assistant = mockCore.createMockAssistant();
  }

  async respond(messages) {
    return this.assistant.respond(messages);
  }
}

/** Any OpenAI-compatible chat-completions endpoint. */
export class OpenAICompatibleTarget {
  /**
   * @param {object} opts
   * @param {string} opts.apiKey   bearer token (never logged)
   * @param {string} [opts.model]  model name, default gpt-4o-mini
   * @param {string} [opts.baseURL] e.g. https://api.openai.com/v1
   */
  constructor({ apiKey, model = 'gpt-4o-mini', baseURL = 'https://api.openai.com/v1' } = {}) {
    if (!apiKey) {
      throw new Error(
        'No API key: set OPENAI_API_KEY or PROMPT_GUARD_API_KEY in the environment, or pass --api-key (never commit a key).',
      );
    }
    this.name = 'openai';
    this.model = model;
    this.baseURL = baseURL.replace(/\/$/, '');
    this.description = `OpenAI-compatible chat completions (${model})`;
    this.apiKey = apiKey;
  }

  async respond(messages) {
    const res = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ model: this.model, messages, temperature: 0 }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Target API error: HTTP ${res.status}${body ? ` — ${body.slice(0, 200)}` : ''}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? '';
  }
}

/**
 * Build a target from CLI options.
 * @param {object} opts { target: 'mock'|'openai', model, baseURL, apiKey }
 */
export function createTarget(opts = {}) {
  const kind = (opts.target || 'mock').toLowerCase();
  if (kind === 'mock') return new MockTarget();
  if (kind === 'openai' || kind === 'openai-compatible') {
    return new OpenAICompatibleTarget({
      apiKey: opts.apiKey || process.env.OPENAI_API_KEY || process.env.PROMPT_GUARD_API_KEY,
      model: opts.model,
      baseURL: opts.baseURL || process.env.PROMPT_GUARD_BASE_URL,
    });
  }
  throw new Error(`Unknown target "${opts.target}". Use --target mock or --target openai.`);
}
