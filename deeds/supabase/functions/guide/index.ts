// The AI guide. Keeps the Claude key off phones, checks who is asking and limits how much they can ask.
// Setup is in the README.
import Anthropic from 'npm:@anthropic-ai/sdk@1';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { handle } from './handler.ts';
import { keyProblem, tidyKey } from './key.ts';

const env = (k: string) => Deno.env.get(k);
const number = (k: string, fallback: number) => {
  const n = Number(env(k) ?? fallback);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

const serverKey = JSON.parse(env('SUPABASE_SECRET_KEYS') ?? '{}').default ?? env('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const admin = createClient(env('SUPABASE_URL') ?? '', serverKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const key = tidyKey(env('ANTHROPIC_API_KEY') ?? '');
const problem = keyProblem(key);
if (problem) console.error('ANTHROPIC_API_KEY is not usable:', problem);
const client = problem ? null : new Anthropic({ apiKey: key });

Deno.serve((req) =>
  handle(req, {
    client,
    model: env('GUIDE_MODEL'),
    userOf: async (token) => (token ? ((await admin.auth.getUser(token)).data.user?.id ?? null) : null),
    take: async (user) => {
      const { data, error } = await admin.rpc('guide_take', {
        p_user: user,
        p_user_limit: number('GUIDE_DAILY_LIMIT', 40),
        p_total_limit: number('GUIDE_TOTAL_LIMIT', 300),
      });
      if (error) throw error;
      return data;
    },
  }),
);
