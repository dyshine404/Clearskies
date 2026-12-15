import { useSyncExternalStore } from "react";
import { LevelId, levelForAge } from "./data";

/**
 * Learner profiles ("logins") live in this browser only. No names, ages or progress leave the device.
 * The optional 4-digit secret code keeps siblings and classmates out of each other's profiles;
 * it is a convenience lock, not strong security.
 */
export type Profile = {
  id: string; name: string; avatar: string; age: number; level: LevelId; pin?: string;
  /** Set for a learner signed in to a family account (progress is saved online). */
  cloud?: boolean; username?: string;
};
type Store = { profiles: Profile[]; activeId: string | null; cloud: Profile | null };

export const AVATARS = ["🦁", "🐘", "🦒", "🦓", "🐆", "🦅", "🐢", "🦋", "🌍", "🌟", "🎺", "📚", "🥁", "🚀", "🎨", "👑"];
const KEY = "roots-rising-profiles-v1";
const SESSION = "roots-rising-active";
const CLOUD_KEY = "roots-rising-cloud-profile"; // the family-account learner signed in on this device

const read = <T,>(storage: () => Storage, key: string): T | null => {
  try {
    const v = storage().getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
};
const write = (storage: () => Storage, key: string, value: unknown) => {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: profiles last for this visit only */
  }
};

let store: Store = {
  profiles: read<Profile[]>(() => localStorage, KEY) ?? [],
  // The learner stays signed in for this browser tab only; a new visit asks who is learning.
  activeId: read<string>(() => sessionStorage, SESSION),
  cloud: read<Profile>(() => localStorage, CLOUD_KEY),
};
if (store.activeId && !store.profiles.some((p) => p.id === store.activeId)) store.activeId = null;

const listeners = new Set<() => void>();
const commit = (next: Store) => {
  store = next;
  write(() => localStorage, KEY, store.profiles);
  write(() => sessionStorage, SESSION, store.activeId);
  write(() => localStorage, CLOUD_KEY, store.cloud);
  listeners.forEach((l) => l());
};

export const useProfiles = () => useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => store);
const activeOf = (s: Store) => s.cloud ?? s.profiles.find((p) => p.id === s.activeId) ?? null;
export const getActiveProfile = () => activeOf(store);
export const onProfileChange = (cb: () => void) => (listeners.add(cb), () => listeners.delete(cb));

// Not cryptographic: just avoids keeping the code readable in storage.
const scramble = (pin: string, salt: string) => {
  let h = 5381;
  for (const c of salt + ":" + pin) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return String(h);
};

export function createProfile(input: { name: string; avatar: string; age: number; pin?: string }) {
  const id = Math.random().toString(36).slice(2, 10);
  const profile: Profile = {
    id, name: input.name.trim().slice(0, 20), avatar: input.avatar, age: input.age, level: levelForAge(input.age),
    pin: input.pin ? scramble(input.pin, id) : undefined,
  };
  commit({ profiles: [...store.profiles, profile], activeId: id, cloud: null });
  return profile;
}

export const checkPin = (p: Profile, pin: string) => !p.pin || p.pin === scramble(pin, p.id);
export const signIn = (id: string) => commit({ ...store, activeId: id, cloud: null });
/** Called just before any learner signs out (the family-account module uses it to save and end the session). */
const signOutHooks = new Set<(p: Profile) => void>();
export const onBeforeSignOut = (cb: (p: Profile) => void) => (signOutHooks.add(cb), () => signOutHooks.delete(cb));
export const signOut = () => {
  const p = getActiveProfile();
  if (p) signOutHooks.forEach((h) => h(p));
  commit({ ...store, activeId: null, cloud: null });
};
/** Sign in (or update) the family-account learner on this device. */
export const setCloudProfile = (p: Profile | null) => commit({ ...store, cloud: p, activeId: p ? null : store.activeId });

export function updateProfile(id: string, patch: Partial<Pick<Profile, "name" | "avatar" | "age" | "level">>) {
  commit({ ...store, profiles: store.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
}

export function deleteProfile(id: string) {
  try {
    localStorage.removeItem(`roots-rising-progress-v1:${id}`);
  } catch {
    /* ignore */
  }
  commit({ ...store, profiles: store.profiles.filter((p) => p.id !== id), activeId: store.activeId === id ? null : store.activeId });
}

export function useActiveProfile(): Profile | null {
  return activeOf(useProfiles());
}

/* ------------------------------------------------------------------ *
 * Parent / teacher access (separate code, kept on this device only)
 * ------------------------------------------------------------------ */
const PARENT_KEY = "roots-rising-parent-v1";
const PARENT_SALT = "parent";
export const hasParentPin = () => !!read<string>(() => localStorage, PARENT_KEY);
export const setParentPin = (pin: string) => write(() => localStorage, PARENT_KEY, scramble(pin, PARENT_SALT));
export const checkParentPin = (pin: string) => read<string>(() => localStorage, PARENT_KEY) === scramble(pin, PARENT_SALT);

/** A parent can set, change or clear a learner's secret code (for a forgotten code). */
export function setLearnerPin(id: string, pin: string | undefined) {
  commit({ ...store, profiles: store.profiles.map((p) => (p.id === id ? { ...p, pin: pin ? scramble(pin, p.id) : undefined } : p)) });
}
