import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const accountsEnabled = Boolean(url || key);
export let accountId = "";
export let accountEmail = "";
export let loginFailed = false;
let client: SupabaseClient;

export function journalKey(key: string) {
  return accountId ? `morrow.account.${accountId}.${key}` : key;
}

export async function initializeAccount() {
  if (!accountsEnabled) return;
  if (!url || !key || !url.startsWith("https://") || !key.startsWith("sb_publishable_")) {
    throw new Error("Invalid account configuration");
  }
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  loginFailed = params.has("error") || location.hash.startsWith("#error=");
  if (code || loginFailed) history.replaceState(null, "", location.pathname);
  const { createClient } = await import("@supabase/supabase-js");
  client = createClient(url, key, {
    auth: { flowType: "pkce", detectSessionInUrl: false },
  });
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    loginFailed = Boolean(error);
  }
  const session = await client.auth.getSession();
  if (session.error) throw session.error;
  if (session.data.session) {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new Error("Could not verify session");
    accountId = data.user.id;
    accountEmail = data.user.email ?? "";
  }
  if (loginFailed && !accountId) location.hash = "/login";
  // Recreate the entire store on account changes, including in other tabs.
  client.auth.onAuthStateChange((_event, session) => {
    if ((session?.user.id ?? "") !== accountId) {
      history.replaceState(null, "", location.pathname);
      location.reload();
    }
  });
}

export const providers = {
  google: "Google", apple: "Apple", azure: "Microsoft",
};

export async function signIn(provider: keyof typeof providers) {
  const { error } = await client.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: location.origin + location.pathname,
      scopes: provider === "azure" ? "email" : undefined,
    },
  });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
}
