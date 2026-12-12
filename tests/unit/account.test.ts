import { afterEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithOAuth: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth }) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  vi.resetModules();
  localStorage.clear();
});

async function boot() {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_example");
  const account = await import("../../src/lib/account");
  await account.initializeAccount();
  return account;
}

it("scopes reads, drafts and deletion to the verified account", async () => {
  auth.getSession.mockResolvedValue({ data: { session: { user: { id: "other" } } } });
  auth.getUser.mockResolvedValue({ data: { user: { id: "alice" } } });
  await boot();
  const { KEYS, resetAll, loadData } = await import("../../src/lib/storage");
  localStorage.setItem("morrow.v1", "legacy");
  localStorage.setItem("morrow.account.other.morrow.v1", "other");
  expect(loadData().kind).toBe("empty");
  expect(KEYS.draft).toContain(".alice.");
  localStorage.setItem(KEYS.data, "mine");
  resetAll();
  expect(localStorage.getItem(KEYS.data)).toBeNull();
  expect(localStorage.getItem("morrow.v1")).toBe("legacy");
  expect(localStorage.getItem("morrow.account.other.morrow.v1")).toBe("other");
});

it("does not open a journal when verification fails", async () => {
  auth.getSession.mockResolvedValue({ data: { session: {} } });
  auth.getUser.mockResolvedValue({ data: { user: null }, error: {} });
  await expect(boot()).rejects.toThrow("verify");
});

it("starts provider sign-in with a fixed return URL", async () => {
  auth.getSession.mockResolvedValue({ data: { session: null } });
  auth.signInWithOAuth.mockResolvedValue({ error: null });
  const account = await boot();
  expect(account.accountId).toBe("");
  await account.signIn("azure");
  expect(auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: "azure", options: { redirectTo: location.origin + location.pathname, scopes: "email" },
  });
});
