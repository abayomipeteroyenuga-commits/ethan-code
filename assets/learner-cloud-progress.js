import { createAuthClient } from "https://esm.sh/@neondatabase/auth";

(() => {
  "use strict";
  const AUTH_URL = "https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth";
  const DATA_URL = "https://ep-autumn-firefly-ba3rs5vd.apirest.c-8.eu-central-1.aws.neon.tech/ethancode/rest/v1";
  const auth = createAuthClient(AUTH_URL);
  const status = document.getElementById("cloudProgressStatus");
  const signInLink = document.getElementById("cloudProgressSignIn");
  let user = null, ready = false, timer = null, queue = Promise.resolve();

  const readChallengeProgress = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("ethanCodeChallengeV8") || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch (_) { return {}; }
  };
  const mergeChallengeProgress = (local, remote) => {
    const result = { ...(remote || {}) };
    Object.entries(local || {}).forEach(([key, value]) => {
      const previous = result[key] || {};
      result[key] = { ...previous, ...value, done: Boolean(previous.done || value?.done), code: value?.code || previous.code || "" };
    });
    return result;
  };
  const localState = () => {
    try {
      const value = JSON.parse(localStorage.getItem("ethanKidsCode") || "{}");
      return {
        done: Array.isArray(value.done) ? value.done.filter(x => typeof x === "string") : [],
        stars: Math.max(0, Number(value.stars) || 0),
        checks: value.checks && typeof value.checks === "object" ? value.checks : {},
        missions: value.missions && typeof value.missions === "object" ? value.missions : {},
        challengeProgress: readChallengeProgress()
      };
    } catch (_) {
      return { done: [], stars: 0, checks: {}, missions: {}, challengeProgress: readChallengeProgress() };
    }
  };
  const normalise = value => ({
    done: Array.isArray(value?.done) ? value.done.filter(x => typeof x === "string") : [],
    stars: Math.max(0, Number(value?.stars) || 0),
    checks: value?.checks && typeof value.checks === "object" ? value.checks : {},
    missions: value?.missions && typeof value.missions === "object" ? value.missions : {},
    challengeProgress: value?.challengeProgress && typeof value.challengeProgress === "object" ? value.challengeProgress : {}
  });
  const merge = (local, remote) => {
    const done = [...new Set([...remote.done, ...local.done])];
    return {
      done,
      stars: Math.max(local.stars, remote.stars, done.length),
      checks: { ...remote.checks, ...local.checks },
      missions: { ...remote.missions, ...local.missions },
      challengeProgress: mergeChallengeProgress(local.challengeProgress, remote.challengeProgress)
    };
  };
  const setStatus = (message, kind = "") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind;
  };
  const token = async () => {
    const result = await auth.getJWTToken();
    const value = result?.data?.token || result?.token || result;
    if (typeof value !== "string" || !value) throw new Error("Your session has expired. Sign in again to sync progress.");
    return value;
  };
  const api = async (path, options = {}) => {
    const jwt = await token();
    const response = await fetch(DATA_URL + path, {
      ...options,
      headers: {
        Authorization: "Bearer " + jwt,
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(options.headers || {})
      }
    });
    const raw = await response.text();
    let body = null;
    try { body = raw ? JSON.parse(raw) : null; } catch (_) { body = raw; }
    if (!response.ok) throw new Error(body?.message || body?.details || body?.hint || "Cloud progress request failed (" + response.status + ").");
    return body;
  };
  const saveLocal = state => {
    try {
      const { challengeProgress, ...lessonState } = state;
      localStorage.setItem("ethanKidsCode", JSON.stringify(lessonState));
      if (challengeProgress) localStorage.setItem("ethanCodeChallengeV8", JSON.stringify(challengeProgress));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("ethan:cloud-state-loaded", { detail: state }));
  };
  const currentUser = async () => {
    const result = await auth.getSession();
    if (result?.error) throw result.error;
    return result?.data?.user || result?.data?.session?.user || result?.user || null;
  };
  const syncNow = async () => {
    if (!user || !ready) return;
    if (!navigator.onLine) {
      setStatus("Offline • your progress is saved on this device and will sync when you reconnect.", "offline");
      return;
    }
    queue = queue.then(async () => {
      if (!user) return;
      setStatus("Synchronising your learning progress…", "syncing");
      const local = localState();
      const rows = await api("/ethan_code_learner_progress?select=state,updated_at&user_id=eq." + encodeURIComponent(user.id) + "&limit=1");
      const remote = normalise(rows?.[0]?.state);
      const combined = merge(local, remote);
      saveLocal(combined);
      await api("/ethan_code_learner_progress?on_conflict=user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: user.id, state: combined, updated_at: new Date().toISOString() })
      });
      setStatus("Cloud sync is up to date • your lessons and achievements are saved to your account.", "success");
    }).catch(error => {
      console.error("Ethan Code progress sync:", error);
      setStatus(error.message || "Cloud sync is unavailable. Your local progress is safe.", "error");
    });
    return queue;
  };
  const scheduleSync = () => {
    if (!user || !ready) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 650);
  };
  const onSignedIn = async event => {
    user = event?.detail?.user || await currentUser().catch(() => null);
    if (!user) return;
    ready = true;
    if (signInLink) signInLink.hidden = true;
    await syncNow();
  };
  const onSignedOut = () => {
    user = null;
    ready = false;
    clearTimeout(timer);
    setStatus("Sign in through Online Classroom to back up your progress and continue on other devices.");
    if (signInLink) signInLink.hidden = false;
  };

  window.addEventListener("ethan:progress-updated", scheduleSync);
  window.addEventListener("ethan:auth-changed", event => {
    if (event.detail?.signedIn) onSignedIn(event);
    else onSignedOut();
  });
  window.addEventListener("online", syncNow);
  window.addEventListener("offline", () => {
    if (user) setStatus("Offline • progress remains saved on this device and will sync when you reconnect.", "offline");
  });

  (async () => {
    try {
      user = await currentUser();
      if (user) {
        ready = true;
        if (signInLink) signInLink.hidden = true;
        await syncNow();
      } else {
        onSignedOut();
      }
    } catch (error) {
      setStatus("Cloud sync could not connect. Your progress remains saved on this device.", "error");
      console.warn("Ethan Code cloud progress:", error);
    }
  })();
})();
