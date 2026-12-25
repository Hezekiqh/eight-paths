import {
  createClient,
  FunctionsFetchError,
  FunctionsHttpError,
  type SupabaseClient,
} from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';
import { AppState } from 'react-native';

// Both are safe to ship in the app. The Claude key stays on the server (supabase/functions/guide).
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** False until the server is set up; the game then works without AI. */
export const guideReady = !!URL && !!KEY;

export type Ask = { kind: 'plan' | 'chat' } & Record<string, unknown>;
export type Answer = { answer: unknown } | { code: string };

let client: SupabaseClient | null = null;

function supabase() {
  if (client) return client;
  const made = createClient(URL, KEY, {
    auth: { storage: Storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  AppState.addEventListener('change', (state) => {
    if (state === 'active') made.auth.startAutoRefresh();
    else made.auth.stopAutoRefresh();
  });
  return (client = made);
}

let signingIn: Promise<boolean> | null = null;

/** Gives this phone an id with no email or name, so the server can count its messages. */
async function signIn() {
  const { auth } = supabase();
  if ((await auth.getSession()).data.session) return true;
  signingIn ??= auth
    .signInAnonymously()
    .then(({ error }) => !error)
    .finally(() => (signingIn = null));
  return signingIn;
}

/** Sends one question to the guide. Never throws. */
export async function askGuide(body: Ask, signal: AbortSignal): Promise<Answer> {
  try {
    if (!(await signIn())) return { code: 'signed_out' };
    const { data, error } = await supabase().functions.invoke('guide', { body, signal });
    if (!error) return data?.answer ? { answer: data.answer } : { code: 'no_answer' };
    if (error instanceof FunctionsHttpError) {
      const { status } = error.context as Response;
      if (status === 401) {
        // the server doesn't know this phone any more, so the next try starts over with a new id
        await supabase().auth.signOut({ scope: 'local' });
        return { code: 'signed_out' };
      }
      const reply = await (error.context as Response).json().catch(() => null);
      if (typeof reply?.error === 'string') return { code: reply.error };
      return { code: status === 404 ? 'not_set_up' : 'no_answer' };
    }
    return { code: error instanceof FunctionsFetchError ? 'offline' : 'no_answer' };
  } catch {
    return { code: 'no_answer' };
  }
}
