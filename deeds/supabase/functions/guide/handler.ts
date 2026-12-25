import type Anthropic from 'npm:@anthropic-ai/sdk@1';

import { build, readAsk } from './prompts.ts';

export type Deps = {
  client: Anthropic | null;
  /** Which Claude model answers. Set as a secret, so it can change without a new app version. */
  model: string | undefined;
  /** The signed-in phone's id, or null. */
  userOf: (token: string) => Promise<string | null>;
  /** Counts one message: 'ok', or the limit that was reached. */
  take: (user: string) => Promise<'ok' | 'user' | 'all'>;
};

const json = (body: unknown, status = 200) => Response.json(body, { status });
const fail = (error: string, status: number) => json({ error }, status);

/** The answer is the last text block. If a fallback model finished the first one's answer, it's all of them joined. */
function readAnswer(content: { type: string; text?: string }[]) {
  const texts = content.flatMap((b) => (b.type === 'text' ? [b.text ?? ''] : []));
  for (const t of [texts.at(-1) ?? '', texts.join('')]) {
    try {
      return JSON.parse(t);
    } catch {
      // try the next one
    }
  }
  return null;
}

export async function handle(req: Request, { client, model, userOf, take }: Deps) {
  if (req.method !== 'POST') return fail('method_not_allowed', 405);
  if (!client || !model) return fail('not_set_up', 503);

  const user = await userOf((req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return fail('signed_out', 401);

  const ask = readAsk(await req.json().catch(() => null));
  if (!ask) return fail('bad_request', 400);

  const taken = await take(user);
  if (taken !== 'ok') return fail(taken === 'user' ? 'daily_limit' : 'busy', 429);

  const { system, shape, effort, content } = build(ask);
  try {
    const send = () =>
      client.beta.messages.create(
        {
          model,
          max_tokens: 16000,
          system,
          messages: [{ role: 'user', content }],
          output_config: { effort, format: { type: 'json_schema', schema: shape } },
          // if a safety check wrongly declines an everyday goal, another model answers instead
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        },
        // the server has 150 seconds in all, which leaves room for one more try
        { timeout: 60_000, maxRetries: 1 },
      );
    const started = Date.now();
    let res = await send();
    // now and then an answer doesn't fit the shape; asking again usually works
    if ((res.stop_reason as string) === 'schema_enforcement_failed' && Date.now() - started < 40_000) res = await send();
    if (res.stop_reason === 'refusal') return fail('refused', 422);
    const answer = res.stop_reason === 'end_turn' ? readAnswer(res.content) : null;
    if (!answer) {
      console.error('No usable answer:', res.stop_reason);
      return fail('no_answer', 502);
    }
    return json({ answer });
  } catch (e) {
    const status = (e as { status?: number }).status;
    // never log the person's words, only what went wrong
    console.error('Claude error:', status ?? (e as Error).name, status ? (e as Error).message : '');
    if (status === 429 || status === 529) return fail('busy', 429);
    if (status === 401 || status === 403 || status === 404) return fail('not_set_up', 503);
    return fail('no_answer', 502);
  }
}
