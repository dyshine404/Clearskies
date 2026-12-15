import { useEffect } from "react";
import { TICK_SECONDS, addActiveTime, recordVisit } from "./progress";

const IDLE_AFTER_MS = 2 * 60 * 1000; // stop counting after 2 minutes with no taps, clicks, keys or scrolling

/**
 * Counts real learning time for the parent dashboard: time only adds up while the app is on screen
 * and the learner has interacted in the last 2 minutes, or a video or reading audio is playing.
 */
export function useActivityTracker(profileId: string | undefined) {
  useEffect(() => {
    if (!profileId) return;
    recordVisit();
    let lastInput = Date.now();
    const bump = () => {
      lastInput = Date.now();
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const iv = window.setInterval(() => {
      const playing = Array.from(document.querySelectorAll("video, audio")).some((m) => !(m as HTMLMediaElement).paused);
      const active = Date.now() - lastInput < IDLE_AFTER_MS;
      if (document.visibilityState === "visible" && (active || playing)) addActiveTime(TICK_SECONDS);
    }, TICK_SECONDS * 1000);
    return () => {
      window.clearInterval(iv);
      events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [profileId]);
}
