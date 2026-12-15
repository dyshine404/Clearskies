import { useSyncExternalStore } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { LevelId } from "./data";
import { Profile, getActiveProfile, onBeforeSignOut, setCloudProfile } from "./profiles";
import { State, adoptProgress, onCommit } from "./progress";

/**
 * Family accounts, stored in a Supabase project (see supabase/setup.sql).
 * Parents sign in with email + password; learners sign in with the username + password their parent created.
 * When the site is built without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY, everything here is switched off
 * and the app keeps using profiles saved on the device only.
 */
const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudEnabled = !!(URL && KEY);

let clientPromise: Promise<SupabaseClient> | null = null;
/** The Supabase client, loaded only when it is first needed. */
export function sb(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(URL!, KEY!, {
        auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "roots-rising-parent-auth" },
      }),
    );
  }
  return clientPromise;
}

/* ------------------------------------------------------------------ *
 * Learners
 * ------------------------------------------------------------------ */
export type CloudLearner = {
  id: string; username: string; display_name: string; avatar: string; age: number; level: LevelId;
  progress: Record<string, unknown>; progress_updated_at: string | null; created_at?: string;
};
const TOKEN_KEY = "roots-rising-cloud-token";
const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const setToken = (t: string | null) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

export const toProfile = (l: CloudLearner): Profile => ({
  id: l.id, name: l.display_name, avatar: l.avatar, age: l.age, level: l.level, cloud: true, username: l.username,
});

const MESSAGES: Record<string, string> = {
  invalid_login: "That username and password don't match. Check the spelling and try again.",
  locked: "Too many wrong tries. This account is paused for 10 minutes. A parent can also reset the password.",
  network: "Can't reach the server. Check the internet connection and try again.",
  username_taken: "That username is already taken. Try adding a number.",
  password_too_short: "The password needs at least 6 characters.",
  too_many_learners: "A family account can have up to 12 learners.",
  not_found: "That learner wasn't found.",
  not_signed_in: "Please sign in again.",
};
export const messageFor = (code: string) => MESSAGES[code] ?? "Something went wrong. Please try again.";
const codeOf = (e: { message?: string } | null) => {
  const m = e?.message ?? "";
  if (/fetch|network/i.test(m)) return "network";
  if (/learners_username_format/.test(m)) return "bad_username";
  return Object.keys(MESSAGES).find((k) => m.includes(k)) ?? "unknown";
};
MESSAGES.bad_username = "Usernames use 3 to 20 lowercase letters, numbers or underscores.";

/** Learner sign-in with the username and password a parent created. Returns an error message or null. */
export async function learnerSignIn(username: string, password: string): Promise<string | null> {
  try {
    const c = await sb();
    const { data, error } = await c.rpc("learner_sign_in", { p_username: username, p_password: password });
    if (error) return messageFor(codeOf(error));
    if (data?.error) return messageFor(data.error);
    setToken(data.token);
    const learner = data.learner as CloudLearner;
    adoptProgress(learner.id, learner.progress);
    setCloudProfile(toProfile(learner));
    setSync("saved");
    return null;
  } catch {
    return messageFor("network");
  }
}

/** On page load: confirm the saved session is still valid and pick up changes made on other devices. */
export async function restoreLearnerSession() {
  const me = getActiveProfile();
  const token = getToken();
  if (!cloudEnabled || !me?.cloud) return;
  if (!token) return setCloudProfile(null);
  try {
    const c = await sb();
    const { data, error } = await c.rpc("learner_session", { p_token: token });
    if (error) return setSync("offline");
    if (!data) {
      // Expired, or a parent changed the password: sign out on this device.
      setToken(null);
      return setCloudProfile(null);
    }
    const learner = data as CloudLearner;
    adoptProgress(learner.id, learner.progress);
    setCloudProfile(toProfile(learner)); // picks up a level or name a parent changed
    setSync("saved");
  } catch {
    setSync("offline");
  }
}

/* ---------- saving progress ---------- */
export type SyncState = "idle" | "saving" | "saved" | "offline";
let sync: SyncState = "idle";
const syncListeners = new Set<() => void>();
const setSync = (s: SyncState) => {
  sync = s;
  syncListeners.forEach((l) => l());
};
export const useSyncState = () => useSyncExternalStore((cb) => (syncListeners.add(cb), () => syncListeners.delete(cb)), () => sync);

let pending: State | null = null;
let timer: number | undefined;
const SAVE_DELAY_MS = 4000;

async function flush() {
  window.clearTimeout(timer);
  const token = getToken();
  const snapshot = pending;
  if (!snapshot || !token) return;
  pending = null;
  setSync("saving");
  try {
    const c = await sb();
    const { error } = await c.rpc("learner_save_progress", { p_token: token, p_progress: snapshot });
    if (error) {
      if (codeOf(error) === "unknown" && /invalid_session/.test(error.message)) {
        setToken(null);
        setCloudProfile(null);
        return;
      }
      pending = pending ?? snapshot; // keep it and try again later
      setSync("offline");
      return;
    }
    setSync(pending ? "saving" : "saved");
  } catch {
    pending = pending ?? snapshot;
    setSync("offline");
  }
}

if (cloudEnabled) {
  onCommit((profileId, s) => {
    if (getActiveProfile()?.id !== profileId || !getActiveProfile()?.cloud) return;
    pending = s;
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, SAVE_DELAY_MS);
  });
  onBeforeSignOut((p) => {
    if (!p.cloud) return;
    const token = getToken();
    void flush().finally(() => {
      if (token) void sb().then((c) => c.rpc("learner_sign_out", { p_token: token }));
    });
    setToken(null);
  });
  window.addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
}

/* ------------------------------------------------------------------ *
 * Parents
 * ------------------------------------------------------------------ */
export type ParentAuth = { session: Session | null; ready: boolean; recovering: boolean };
let parentAuth: ParentAuth = { session: null, ready: false, recovering: false };
const parentListeners = new Set<() => void>();
const setParentAuth = (p: Partial<ParentAuth>) => {
  parentAuth = { ...parentAuth, ...p };
  parentListeners.forEach((l) => l());
};
let watching = false;
/** Parent sign-in state. Starts the Supabase client (and finishes an email link) the first time it is used. */
export function useParentAuth(): ParentAuth {
  if (!watching && cloudEnabled) {
    watching = true;
    void sb().then(async (c) => {
      c.auth.onAuthStateChange((event, session) => {
        setParentAuth({ session, ready: true, ...(event === "PASSWORD_RECOVERY" ? { recovering: true } : {}) });
      });
      const { data } = await c.auth.getSession();
      setParentAuth({ session: data.session, ready: true });
      // Remove ?code=… left by an email link, keeping the page's #route.
      if (/[?&]code=/.test(window.location.search)) {
        window.history.replaceState(null, "", window.location.pathname + (window.location.hash || "#parents"));
      }
    });
  }
  return useSyncExternalStore((cb) => (parentListeners.add(cb), () => parentListeners.delete(cb)), () => parentAuth);
}
export const finishRecovery = () => setParentAuth({ recovering: false });

/** Where email links (confirm sign-up, reset password) send the parent back to. */
const returnUrl = () => window.location.origin + window.location.pathname;

const authMessage = (m: string) =>
  /invalid login/i.test(m) ? "That email and password don't match."
  : /not confirmed/i.test(m) ? "Please confirm your email first: open the link we sent you, then sign in."
  : /already registered/i.test(m) ? "There's already an account with that email. Try signing in."
  : /rate limit|too many/i.test(m) ? "Too many tries. Please wait a few minutes."
  : /fetch|network/i.test(m) ? messageFor("network")
  : m;

export async function parentSignIn(email: string, password: string) {
  const c = await sb();
  const { error } = await c.auth.signInWithPassword({ email, password });
  return error ? authMessage(error.message) : null;
}
/** Returns { error } or { confirm: true } when the parent must click the link in their email first. */
export async function parentSignUp(email: string, password: string): Promise<{ error?: string; confirm?: boolean }> {
  const c = await sb();
  const { data, error } = await c.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl() } });
  if (error) return { error: authMessage(error.message) };
  return { confirm: !data.session };
}
export async function parentResetPassword(email: string) {
  const c = await sb();
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: returnUrl() });
  return error ? authMessage(error.message) : null;
}
export async function parentSetPassword(password: string) {
  const c = await sb();
  const { error } = await c.auth.updateUser({ password });
  return error ? authMessage(error.message) : null;
}
export async function parentSignOut() {
  const c = await sb();
  await c.auth.signOut();
}

export async function listLearners(): Promise<{ learners?: CloudLearner[]; error?: string }> {
  const c = await sb();
  const { data, error } = await c.from("learners")
    .select("id, username, display_name, avatar, age, level, progress, progress_updated_at, created_at")
    .order("created_at");
  return error ? { error: messageFor(codeOf(error)) } : { learners: data as CloudLearner[] };
}
export async function createLearner(input: { username: string; password: string; name: string; avatar: string; age: number; level: LevelId }) {
  const c = await sb();
  const { error } = await c.rpc("create_learner", {
    p_username: input.username, p_password: input.password, p_display_name: input.name, p_avatar: input.avatar, p_age: input.age, p_level: input.level,
  });
  return error ? messageFor(codeOf(error)) : null;
}
export async function updateLearner(id: string, patch: Partial<Pick<CloudLearner, "display_name" | "avatar" | "age" | "level">>) {
  const c = await sb();
  const { error } = await c.from("learners").update(patch).eq("id", id);
  return error ? messageFor(codeOf(error)) : null;
}
export async function setLearnerPassword(id: string, password: string) {
  const c = await sb();
  const { error } = await c.rpc("set_learner_password", { p_learner_id: id, p_password: password });
  return error ? messageFor(codeOf(error)) : null;
}
export async function deleteLearner(id: string) {
  const c = await sb();
  const { error } = await c.from("learners").delete().eq("id", id);
  return error ? messageFor(codeOf(error)) : null;
}
