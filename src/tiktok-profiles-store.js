/**
 * Infrastructure persistence adapter for saved TikTok LIVE accounts
 * (username + EulerStream API key pairs).
 *
 * Persists user-configured profiles to the OS user-data directory with
 * owner-only (0600) permissions so credentials are never hardcoded in source.
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DEFAULT_USER_DATA_DIR =
  process.platform === "darwin"
    ? path.join(os.homedir(), "Library", "Application Support", "mystic-live-scroll")
    : path.join(os.homedir(), ".mystic-live-scroll");

const MAX_PROFILES = 25;

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .slice(0, 64);
}

function normalizeApiKey(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 256);
}

function maskApiKey(key) {
  const clean = normalizeApiKey(key);
  if (!clean) return "";
  if (clean.length <= 6) return "••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

function sanitizeProfile(raw) {
  if (!raw || typeof raw !== "object") return null;
  const username = normalizeUsername(raw.username);
  if (!username) return null;
  const eulerApiKey = normalizeApiKey(raw.eulerApiKey);
  const updatedAt =
    typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : Date.now();
  return { username, eulerApiKey, updatedAt };
}

function toPublicProfile(profile) {
  return {
    username: profile.username,
    eulerApiKey: profile.eulerApiKey,
    hasKey: Boolean(profile.eulerApiKey),
    keyHint: maskApiKey(profile.eulerApiKey),
    updatedAt: profile.updatedAt
  };
}

function createTikTokProfilesStore({
  userDataDir = DEFAULT_USER_DATA_DIR,
  defaultUsername = "",
  defaultEulerApiKey = ""
} = {}) {
  const storePath = path.join(userDataDir, "tiktok-profiles.json");

  let activeUsername = "";
  let profiles = [];

  function load() {
    try {
      if (fs.existsSync(storePath)) {
        const parsed = JSON.parse(fs.readFileSync(storePath, "utf8"));
        const rawList = Array.isArray(parsed?.profiles) ? parsed.profiles : [];
        const seen = new Set();
        profiles = [];
        for (const item of rawList) {
          const clean = sanitizeProfile(item);
          if (!clean) continue;
          const key = clean.username.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          profiles.push(clean);
        }
        profiles = profiles.slice(0, MAX_PROFILES);
        const requestedActive = normalizeUsername(parsed?.activeUsername);
        const match = profiles.find(
          (p) => p.username.toLowerCase() === requestedActive.toLowerCase()
        );
        activeUsername = match ? match.username : profiles[0]?.username || "";
        return;
      }
    } catch {
      profiles = [];
      activeUsername = "";
    }

    // Seed initial profile from configured defaults (env / api-keys.json) if no store file exists yet.
    const seedUser = normalizeUsername(defaultUsername);
    const seedKey = normalizeApiKey(defaultEulerApiKey);
    if (seedUser) {
      profiles = [{ username: seedUser, eulerApiKey: seedKey, updatedAt: Date.now() }];
      activeUsername = seedUser;
    }
  }

  function persist() {
    try {
      fs.mkdirSync(userDataDir, { recursive: true });
      const payload = JSON.stringify(
        {
          activeUsername,
          profiles
        },
        null,
        2
      );
      fs.writeFileSync(storePath, payload, { encoding: "utf8", mode: 0o600 });
      try {
        fs.chmodSync(storePath, 0o600);
      } catch {}
    } catch {}
  }

  function getState() {
    return {
      activeUsername,
      profiles: profiles.map(toPublicProfile)
    };
  }

  function getProfile(username) {
    const clean = normalizeUsername(username).toLowerCase();
    if (!clean) return null;
    const found = profiles.find((p) => p.username.toLowerCase() === clean);
    return found ? toPublicProfile(found) : null;
  }

  function getActiveProfile() {
    if (activeUsername) {
      const found = getProfile(activeUsername);
      if (found) return found;
    }
    return profiles[0] ? toPublicProfile(profiles[0]) : null;
  }

  function upsertProfile({ username, eulerApiKey, setActive = true } = {}) {
    const cleanUser = normalizeUsername(username);
    if (!cleanUser) return getState();

    const idx = profiles.findIndex(
      (p) => p.username.toLowerCase() === cleanUser.toLowerCase()
    );
    const existing = idx !== -1 ? profiles[idx] : null;
    const nextKey =
      eulerApiKey !== undefined
        ? normalizeApiKey(eulerApiKey)
        : existing
          ? existing.eulerApiKey
          : "";

    const entry = {
      username: cleanUser,
      eulerApiKey: nextKey,
      updatedAt: Date.now()
    };

    if (idx !== -1) {
      profiles.splice(idx, 1);
    }
    profiles.unshift(entry);
    if (profiles.length > MAX_PROFILES) {
      profiles = profiles.slice(0, MAX_PROFILES);
    }

    if (setActive) {
      activeUsername = cleanUser;
    }
    persist();
    return getState();
  }

  function selectProfile(username) {
    const cleanUser = normalizeUsername(username);
    if (!cleanUser) return getState();
    const match = profiles.find(
      (p) => p.username.toLowerCase() === cleanUser.toLowerCase()
    );
    if (match) {
      activeUsername = match.username;
      match.updatedAt = Date.now();
      persist();
    }
    return getState();
  }

  function removeProfile(username) {
    const cleanUser = normalizeUsername(username);
    if (!cleanUser) return getState();
    const next = profiles.filter(
      (p) => p.username.toLowerCase() !== cleanUser.toLowerCase()
    );
    if (next.length !== profiles.length) {
      profiles = next;
      if (activeUsername.toLowerCase() === cleanUser.toLowerCase()) {
        activeUsername = profiles[0]?.username || "";
      }
      persist();
    }
    return getState();
  }

  load();

  return {
    storePath,
    getState,
    getProfile,
    getActiveProfile,
    upsertProfile,
    selectProfile,
    removeProfile
  };
}

module.exports = {
  DEFAULT_USER_DATA_DIR,
  normalizeUsername,
  normalizeApiKey,
  maskApiKey,
  createTikTokProfilesStore
};
