const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const {
  DEFAULT_TIKTOK_USERNAME,
  DEFAULT_EULER_API_KEY,
  TikTokConnectorManager,
  cleanName,
  extractAvatarUrl
} = require("./tiktok-connector");
const { createTikTokProfilesStore } = require("./tiktok-profiles-store");
const { createLiveFxBackend } = require("./livefx-backend");

const LEADERBOARD_MAX_ENTRIES = 10;
const LEADERBOARD_RESET_MS = 3 * 60 * 1000;

const GIFT_CATEGORY_META = {
  viewer: { category: "viewer", label: "Viewer (B&W)", priority: 0 },
  small: { category: "small", label: "Broderes", priority: 1 },
  medium: { category: "medium", label: "Los Tuanis", priority: 2 },
  big: { category: "big", label: "Super Tuanis", priority: 3 },
  super_big: { category: "super_big", label: "Los Patrones", priority: 4 }
};

function classifyGiftCategory(coins, explicitCategory) {
  const normalized = String(explicitCategory || "").trim().toLowerCase();
  if (normalized && GIFT_CATEGORY_META[normalized]) {
    return GIFT_CATEGORY_META[normalized];
  }
  const value = Math.max(0, Math.round(Number(coins) || 0));
  if (value >= 500) return GIFT_CATEGORY_META.super_big;
  if (value >= 100) return GIFT_CATEGORY_META.big;
  if (value >= 20) return GIFT_CATEGORY_META.medium;
  if (value >= 1) return GIFT_CATEGORY_META.small;
  return GIFT_CATEGORY_META.viewer;
}

const POINTS_PER_LIKE = 2;
const POINTS_PER_COMMENT = 15;
const POINTS_PER_SHARE = 50;

function calculateLikePoints(likeCount) {
  const safeLikes = Math.max(1, Math.min(500, Math.round(Number(likeCount) || 1)));
  return safeLikes * POINTS_PER_LIKE;
}

function calculateGiftPoints(totalDiamonds) {
  const safeDiamonds = Math.max(1, Math.min(10000000, Math.round(Number(totalDiamonds) || 1)));
  let multiplier = 1.0;
  if (safeDiamonds >= 1000) multiplier = 2.0;
  else if (safeDiamonds >= 500) multiplier = 1.6;
  else if (safeDiamonds >= 100) multiplier = 1.35;
  else if (safeDiamonds >= 10) multiplier = 1.15;
  return Math.round(safeDiamonds * 100 * multiplier);
}

const DEFAULT_OVERLAY_CONFIG = {
  language: "en",
  speedMultiplier: 0.65,
  soundEnabled: true,
  soundVolume: 0.65,
  handAdj: { dx: 61, dy: 20, scale: 1.09, rot: 7 },
  writingNameHandPosition: { dx: 10, dy: 11, scale: 1.09, rot: 7 },
  captionBox: { x: 35.2, y: 81.6, width: 63, scale: 1.0 },
  vipCaptionBox: { x: 14, y: 10.5, width: 72, scale: 0.86 },
  captionEditMode: false,
  flagBubblesEnabled: true,
  customBackgroundUrl: null,
  customBackgroundName: null,
  customHandUrl: null,
  customAudioUrl: null,
  customAudioName: null,
  customWritingAudioUrl: null,
  customWritingAudioName: null,
  customPaperAudioUrl: null,
  customPaperAudioName: null
};

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeHandProfile(input, fallback) {
  const src = input && typeof input === "object" ? input : {};
  return {
    dx: clampNumber(src.dx, -250, 250, fallback.dx),
    dy: clampNumber(src.dy, -250, 250, fallback.dy),
    scale: clampNumber(src.scale, 0.4, 1.6, fallback.scale),
    rot: clampNumber(src.rot, -60, 60, fallback.rot)
  };
}

function sanitizeCaptionBox(input, fallback) {
  const src = input && typeof input === "object" ? input : {};
  return {
    x: Number(clampNumber(src.x, 0, 95, fallback.x).toFixed(1)),
    y: Number(clampNumber(src.y, 0, 95, fallback.y).toFixed(1)),
    width: Number(clampNumber(src.width, 28, 96, fallback.width).toFixed(1)),
    scale: Number(clampNumber(src.scale, 0.6, 1.6, fallback.scale).toFixed(2))
  };
}

function isAllowedRemoteUrl(raw) {
  try {
    const parsed = new URL(String(raw || ""));
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.endsWith(".local")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function createMysticServer(options = {}) {
  const host = options.host || "127.0.0.1";
  const requestedPort =
    options.port !== undefined ? Number(options.port) : Number(process.env.PORT || 3000);

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    maxHttpBufferSize: 25 * 1024 * 1024
  });

  const state = {
    viewers: new Map(),
    joins: [],
    gifts: [],
    gifters: new Map(),
    leaderboard: new Map(),
    roundGifters: new Set(),
    previousTop3: [],
    leaderboardResetAt: Date.now() + LEADERBOARD_RESET_MS,
    eventCount: 0,
    eventLog: []
  };

  let overlayConfig = {
    ...DEFAULT_OVERLAY_CONFIG,
    handAdj: { ...DEFAULT_OVERLAY_CONFIG.handAdj },
    writingNameHandPosition: { ...DEFAULT_OVERLAY_CONFIG.writingNameHandPosition },
    captionBox: { ...DEFAULT_OVERLAY_CONFIG.captionBox }
  };

  let overlayStatus = {
    statusText: "Ready for TikTok Live",
    isDrawing: false,
    queueLength: 0,
    effectiveSpeed: DEFAULT_OVERLAY_CONFIG.speedMultiplier,
    queueBoost: 1,
    animationRunning: false,
    animationPaused: false
  };

  function getLeaderboardEntries() {
    return [...state.leaderboard.values()]
      .filter((entry) => entry.points > 0)
      .sort((a, b) => b.points - a.points || a.lastUpdatedAt - b.lastUpdatedAt)
      .slice(0, LEADERBOARD_MAX_ENTRIES);
  }

  let leaderboardResetTimer = null;
  let leaderboardPaused = false;
  let leaderboardPausedRemainingMs = null;

  function getLeaderboardPayload(extra = {}) {
    return {
      entries: getLeaderboardEntries(),
      maxEntries: LEADERBOARD_MAX_ENTRIES,
      resetIntervalMs: LEADERBOARD_RESET_MS,
      resetAt: state.leaderboardResetAt,
      serverNow: Date.now(),
      paused: leaderboardPaused,
      pausedRemainingMs: leaderboardPaused ? leaderboardPausedRemainingMs : null,
      ...extra
    };
  }

  function addLeaderboardPoints({
    user,
    points,
    likes = 0,
    comments = 0,
    shares = 0,
    gifts = 0,
    diamonds = 0,
    action = "like"
  }) {
    if (!user || !points || points <= 0) return null;
    if (state.roundGifters.has(user.id)) return null;
    const prevTop3 = state.previousTop3;

    const existing = state.leaderboard.get(user.id) || {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      points: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      gifts: 0,
      diamonds: 0,
      lastAction: action,
      lastUpdatedAt: Date.now()
    };

    existing.username = user.username;
    if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
    existing.points += points;
    existing.likes += likes;
    existing.comments += comments;
    existing.shares += shares;
    existing.gifts += gifts;
    existing.diamonds += diamonds;
    existing.lastAction = action;
    existing.lastUpdatedAt = Date.now();
    state.leaderboard.set(user.id, existing);

    const entries = getLeaderboardEntries();
    const nextTop3 = entries.slice(0, 3).map((item) => item.id);

    let top3Event = null;
    const newRankIdx = nextTop3.indexOf(user.id);
    if (newRankIdx !== -1) {
      const oldRankIdx = prevTop3.indexOf(user.id);
      if (oldRankIdx === -1 || newRankIdx < oldRankIdx) {
        top3Event = {
          userId: user.id,
          username: user.username,
          rank: newRankIdx + 1,
          points: existing.points,
          delta: points
        };
      }
    }

    state.previousTop3 = nextTop3;

    const payload = getLeaderboardPayload({
      top3Event,
      updatedUserId: user.id,
      deltaPoints: points
    });
    io.emit("leaderboard:update", payload);
    return payload;
  }

  function scheduleLeaderboardReset(durationMs = LEADERBOARD_RESET_MS) {
    if (leaderboardResetTimer) {
      clearTimeout(leaderboardResetTimer);
      leaderboardResetTimer = null;
    }
    const safeMs = Math.max(1000, Math.round(Number(durationMs) || LEADERBOARD_RESET_MS));
    state.leaderboardResetAt = Date.now() + safeMs;
    if (leaderboardPaused) {
      leaderboardPausedRemainingMs = safeMs;
      return;
    }
    leaderboardResetTimer = setTimeout(() => {
      resetLeaderboard({ automatic: true });
    }, safeMs);
  }

  function setLeaderboardPaused(paused) {
    const next = Boolean(paused);
    if (next === leaderboardPaused) return;
    leaderboardPaused = next;
    if (leaderboardPaused) {
      leaderboardPausedRemainingMs = Math.max(0, state.leaderboardResetAt - Date.now());
      if (leaderboardResetTimer) {
        clearTimeout(leaderboardResetTimer);
        leaderboardResetTimer = null;
      }
    } else {
      const resumeMs = Math.max(
        1000,
        typeof leaderboardPausedRemainingMs === "number"
          ? leaderboardPausedRemainingMs
          : LEADERBOARD_RESET_MS
      );
      leaderboardPausedRemainingMs = null;
      scheduleLeaderboardReset(resumeMs);
    }
    io.emit("leaderboard:update", getLeaderboardPayload());
  }

  function resetLeaderboard({ automatic = false, silent = false, awardTop3 = true } = {}) {
    const top3Winners = awardTop3 ? getLeaderboardEntries().slice(0, 3) : [];
    state.leaderboard.clear();
    state.roundGifters.clear();
    state.previousTop3 = [];
    scheduleLeaderboardReset();
    io.emit(
      "leaderboard:update",
      getLeaderboardPayload({ wasReset: true, automatic, top3Winners })
    );

    if (top3Winners.length > 0) {
      const rankRewardTiers = [
        GIFT_CATEGORY_META.big, // #1 -> Super Tuanis
        GIFT_CATEGORY_META.medium, // #2 -> Los Tuanis
        GIFT_CATEGORY_META.small // #3 -> Broderes
      ];
      top3Winners.forEach((winner, idx) => {
        const rank = idx + 1;
        const rewardTier = rankRewardTiers[idx] || GIFT_CATEGORY_META.small;
        console.log(
          `[TOP 3 REWARD] #${rank} ${winner.username} (${winner.points} pts) -> ${rewardTier.label}`
        );
        emitEvent("top3_reward", {
          rank,
          viewer: {
            id: winner.id,
            username: winner.username,
            avatarUrl: winner.avatarUrl
          },
          points: winner.points,
          category: rewardTier.category,
          categoryLabel: rewardTier.label,
          priority: rewardTier.priority
        });
      });

      if (!silent) {
        const names = top3Winners
          .map((w, i) => {
            const rewardTier = rankRewardTiers[i] || GIFT_CATEGORY_META.small;
            return `#${i + 1} @${w.username} (${rewardTier.label})`;
          })
          .join(", ");
        emitSystemMessage(
          `${automatic ? "3-minute ranking reset!" : "Ranking round ended!"} Top 3 rewarded: ${names}`
        );
      }
      return top3Winners;
    }

    if (!silent) {
      emitSystemMessage(
        automatic
          ? "Leaderboard reset (3-minute cycle)."
          : "Leaderboard was reset."
      );
    }
    return [];
  }

  scheduleLeaderboardReset();

  function publicState() {
    return {
      joins: state.joins.slice(0, 20),
      gifts: state.gifts.slice(0, 20),
      gifters: [...state.gifters.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10),
      leaderboard: getLeaderboardEntries(),
      leaderboardResetAt: state.leaderboardResetAt,
      viewerCount: state.viewers.size,
      eventCount: state.eventCount
    };
  }

  function recordLog(entry) {
    state.eventLog.unshift(entry);
    if (state.eventLog.length > 80) {
      state.eventLog = state.eventLog.slice(0, 80);
    }
  }

  function emitSystemMessage(message) {
    const payload = {
      type: "system",
      message: String(message || ""),
      eventCount: state.eventCount,
      at: Date.now()
    };
    recordLog(payload);
    io.emit("live:event", payload);
  }

  function upsertViewer(userId, username, avatarUrl) {
    const id = String(userId || username || "guest").slice(0, 80);
    const cleanAvatar = extractAvatarUrl({ avatarUrl });

    if (!state.viewers.has(id)) {
      state.viewers.set(id, {
        id,
        username: cleanName(username),
        avatarUrl: cleanAvatar,
        gifts: 0,
        giftScore: 0
      });
    } else {
      const existing = state.viewers.get(id);
      if (username) existing.username = cleanName(username);
      if (cleanAvatar) existing.avatarUrl = cleanAvatar;
    }

    return state.viewers.get(id);
  }

  function emitEvent(type, payload = {}) {
    state.eventCount += 1;

    const event = {
      type,
      ...payload,
      eventCount: state.eventCount,
      at: Date.now()
    };

    recordLog(event);
    io.emit("live:event", event);
    io.emit("state:update", publicState());
    if (livefx) livefx.forwardMysticEvent(type, payload);
  }

  function handleEvent(type, data = {}) {
    const username = cleanName(data.username);

    switch (type) {
      case "join": {
        const user = upsertViewer(data.userId, username, data.avatarUrl);
        const entry = {
          id: `${user.id}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          userId: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          joinedAt: Date.now()
        };

        state.joins.unshift(entry);
        state.joins = state.joins.slice(0, 20);

        addLeaderboardPoints({
          user,
          points: 1,
          action: "join"
        });

        console.log(`[JOIN] ${user.username}${user.avatarUrl ? " (avatar)" : ""} (+1 pt)`);
        emitEvent("join", {
          viewer: { ...user },
          entry,
          category: "viewer",
          priority: 0,
          coins: 0,
          points: 1
        });
        break;
      }

      case "gift": {
        const user = upsertViewer(data.userId, username, data.avatarUrl);
        const quantity = Math.max(1, Math.min(999, Number(data.quantity) || 1));
        const unitScore = Math.max(1, Math.min(1000000, Number(data.score) || 1));
        const score = quantity * unitScore;
        const giftName = cleanName(data.giftName || "Gift");
        const tierInfo = classifyGiftCategory(score, data.giftCategory);

        user.gifts += quantity;
        user.giftScore += score;

        const existing = state.gifters.get(user.id) || {
          id: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          gifts: 0,
          score: 0,
          lastGift: ""
        };

        existing.username = user.username;
        if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
        existing.gifts += quantity;
        existing.score += score;
        existing.lastGift = giftName;

        state.gifters.set(user.id, existing);

        const giftEntry = {
          id: `${user.id}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          userId: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          giftId: data.giftId ?? null,
          giftName,
          giftPictureUrl: extractAvatarUrl({ avatarUrl: data.giftPictureUrl }),
          quantity,
          score,
          coins: score,
          category: tierInfo.category,
          categoryLabel: tierInfo.label,
          priority: tierInfo.priority,
          at: Date.now()
        };

        state.gifts.unshift(giftEntry);
        state.gifts = state.gifts.slice(0, 20);

        // Engagement-only Top 10 Ranking: gifts do not add ranking points, and
        // gifters who already earned a priority portrait are excluded from the
        // current round's free-viewer Top 10 race.
        state.roundGifters.add(user.id);
        if (state.leaderboard.delete(user.id)) {
          state.previousTop3 = getLeaderboardEntries().slice(0, 3).map((item) => item.id);
          io.emit("leaderboard:update", getLeaderboardPayload());
        }

        console.log(
          `[GIFT] [${tierInfo.label.toUpperCase()}] ${user.username}: ${quantity} x ${giftName} (${score} coins)${user.avatarUrl ? " (avatar)" : ""}`
        );
        emitEvent("gift", {
          viewer: { ...user },
          gift: {
            id: giftEntry.giftId,
            name: giftName,
            pictureUrl: giftEntry.giftPictureUrl,
            quantity,
            score,
            coins: score,
            category: tierInfo.category,
            categoryLabel: tierInfo.label,
            priority: tierInfo.priority
          },
          entry: giftEntry
        });
        break;
      }

      case "like": {
        const user = upsertViewer(data.userId, username, data.avatarUrl);
        const rawLikes = data.likeCount ?? data.count;
        const likeCount = Math.max(1, Math.min(500, Math.round(Number(rawLikes) || 1)));
        const likePoints = calculateLikePoints(likeCount);

        addLeaderboardPoints({
          user,
          points: likePoints,
          likes: likeCount,
          action: "like"
        });

        console.log(`[LIKE] ${user.username}: ${likeCount} likes (+${likePoints} pts)`);
        emitEvent("like", {
          viewer: { ...user },
          likeCount,
          points: likePoints
        });
        break;
      }

      case "chat": {
        const user = upsertViewer(data.userId, username, data.avatarUrl);
        const comment = String(data.comment || "").trim().slice(0, 140);
        const commentPoints = POINTS_PER_COMMENT;

        addLeaderboardPoints({
          user,
          points: commentPoints,
          comments: 1,
          action: "chat"
        });

        console.log(
          `[CHAT] ${user.username}: "${comment || "comment"}" (+${commentPoints} pts)`
        );
        emitEvent("chat", {
          viewer: { ...user },
          comment,
          points: commentPoints
        });
        break;
      }

      case "share": {
        const user = upsertViewer(data.userId, username, data.avatarUrl);
        const sharePoints = POINTS_PER_SHARE;

        addLeaderboardPoints({
          user,
          points: sharePoints,
          shares: 1,
          action: "share"
        });

        console.log(`[SHARE] ${user.username} shared the LIVE (+${sharePoints} pts)`);
        emitEvent("share", {
          viewer: { ...user },
          points: sharePoints
        });
        break;
      }

      default:
        return;
    }
  }

  function updateOverlayConfig(patch = {}) {
    if (!patch || typeof patch !== "object") return overlayConfig;

    const next = {
      ...overlayConfig,
      handAdj: { ...overlayConfig.handAdj },
      writingNameHandPosition: { ...overlayConfig.writingNameHandPosition },
      captionBox: { ...overlayConfig.captionBox },
      vipCaptionBox: { ...overlayConfig.vipCaptionBox }
    };

    if (patch.language !== undefined) {
      const normalizedLang = String(patch.language || "")
        .trim()
        .toLowerCase()
        .slice(0, 2);
      if (normalizedLang === "en" || normalizedLang === "es") {
        next.language = normalizedLang;
      }
    }

    if (patch.speedMultiplier !== undefined) {
      next.speedMultiplier = clampNumber(
        patch.speedMultiplier,
        0.4,
        3.0,
        next.speedMultiplier
      );
    }

    if (patch.soundEnabled !== undefined) {
      next.soundEnabled = Boolean(patch.soundEnabled);
    }

    if (patch.soundVolume !== undefined) {
      next.soundVolume = clampNumber(patch.soundVolume, 0, 1, next.soundVolume);
    }

    if (patch.handAdj !== undefined) {
      next.handAdj = sanitizeHandProfile(patch.handAdj, next.handAdj);
    }

    if (patch.writingNameHandPosition !== undefined) {
      next.writingNameHandPosition = sanitizeHandProfile(
        patch.writingNameHandPosition,
        next.writingNameHandPosition
      );
    }

    if (patch.captionBox !== undefined) {
      next.captionBox = sanitizeCaptionBox(patch.captionBox, next.captionBox);
    }

    if (patch.vipCaptionBox !== undefined) {
      next.vipCaptionBox = sanitizeCaptionBox(patch.vipCaptionBox, next.vipCaptionBox);
    }

    if (patch.captionEditMode !== undefined) {
      next.captionEditMode = Boolean(patch.captionEditMode);
    }

    if (patch.flagBubblesEnabled !== undefined) {
      next.flagBubblesEnabled = Boolean(patch.flagBubblesEnabled);
    }

    if (patch.customBackgroundUrl !== undefined) {
      next.customBackgroundUrl =
        typeof patch.customBackgroundUrl === "string" &&
        /^data:image\//i.test(patch.customBackgroundUrl)
          ? patch.customBackgroundUrl
          : null;
    }

    if (patch.customBackgroundName !== undefined) {
      next.customBackgroundName =
        typeof patch.customBackgroundName === "string" && patch.customBackgroundName.trim()
          ? patch.customBackgroundName.trim().slice(0, 120)
          : null;
    }

    if (patch.customHandUrl !== undefined) {
      next.customHandUrl =
        typeof patch.customHandUrl === "string" &&
        /^data:image\//i.test(patch.customHandUrl)
          ? patch.customHandUrl
          : null;
    }

    if (patch.customAudioUrl !== undefined) {
      next.customAudioUrl =
        typeof patch.customAudioUrl === "string" &&
        /^data:(audio\/|application\/ogg)/i.test(patch.customAudioUrl)
          ? patch.customAudioUrl
          : null;
    }

    if (patch.customAudioName !== undefined) {
      next.customAudioName =
        typeof patch.customAudioName === "string" && patch.customAudioName.trim()
          ? patch.customAudioName.trim().slice(0, 120)
          : null;
    }

    if (patch.customWritingAudioUrl !== undefined) {
      next.customWritingAudioUrl =
        typeof patch.customWritingAudioUrl === "string" &&
        /^data:(audio\/|application\/ogg)/i.test(patch.customWritingAudioUrl)
          ? patch.customWritingAudioUrl
          : null;
    }

    if (patch.customWritingAudioName !== undefined) {
      next.customWritingAudioName =
        typeof patch.customWritingAudioName === "string" && patch.customWritingAudioName.trim()
          ? patch.customWritingAudioName.trim().slice(0, 120)
          : null;
    }

    if (patch.customPaperAudioUrl !== undefined) {
      next.customPaperAudioUrl =
        typeof patch.customPaperAudioUrl === "string" &&
        /^data:(audio\/|application\/ogg)/i.test(patch.customPaperAudioUrl)
          ? patch.customPaperAudioUrl
          : null;
    }

    if (patch.customPaperAudioName !== undefined) {
      next.customPaperAudioName =
        typeof patch.customPaperAudioName === "string" && patch.customPaperAudioName.trim()
          ? patch.customPaperAudioName.trim().slice(0, 120)
          : null;
    }

    overlayConfig = next;
    io.emit("overlay:config", overlayConfig);
    return overlayConfig;
  }

  function resetState() {
    state.viewers.clear();
    state.joins = [];
    state.gifts = [];
    state.gifters.clear();
    state.eventCount = 0;
    state.eventLog = [];
    resetLeaderboard({ automatic: false, silent: true, awardTop3: false });

    io.emit("state:update", publicState());
    io.emit("events:history", state.eventLog);
    emitSystemMessage("Session data was reset.");
  }

  let livefx = null;

  const tiktokProfilesStore =
    options.tiktokProfilesStore ||
    createTikTokProfilesStore({
      userDataDir: options.userDataDir,
      defaultUsername: DEFAULT_TIKTOK_USERNAME,
      defaultEulerApiKey: DEFAULT_EULER_API_KEY
    });

  const initialActiveProfile = tiktokProfilesStore.getActiveProfile();

  const tiktok = new TikTokConnectorManager({
    initialUsername: initialActiveProfile?.username || DEFAULT_TIKTOK_USERNAME,
    initialApiKey: initialActiveProfile?.eulerApiKey || DEFAULT_EULER_API_KEY,
    onEvent: (type, data) => handleEvent(type, data),
    onStatusChange: (status) => {
      io.emit("tiktok:status", status);
      if (livefx) livefx.notifyTikTokStatus();
    },
    onSystemMessage: (message) => {
      emitSystemMessage(message);
    }
  });

  livefx = createLiveFxBackend({ io, tiktok });

  // ----------------------------------------
  // EXPRESS MIDDLEWARE & ROUTES
  // ----------------------------------------

  app.use(express.json({ limit: "25mb" }));
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      viewers: state.viewers.size,
      defaultUsername: DEFAULT_TIKTOK_USERNAME,
      tiktok: tiktok.getStatus(),
      overlayStatus
    });
  });

  app.get("/tiktok-status", (_req, res) => {
    res.json(tiktok.getStatus());
  });

  // Same-origin avatar proxy so TikTok CDN profile images can be read by canvas getImageData() without CORS errors.
  app.get("/api/avatar-proxy", async (req, res) => {
    const parsed = isAllowedRemoteUrl(req.query.url);
    if (!parsed) {
      res.status(400).end("Invalid avatar URL");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(parsed.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
        }
      });

      if (!upstream.ok) {
        res.status(502).end("Upstream image error");
        return;
      }

      const contentType = upstream.headers.get("content-type") || "image/jpeg";
      if (!contentType.toLowerCase().startsWith("image/")) {
        res.status(415).end("Not an image");
        return;
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.send(buffer);
    } catch {
      res.status(502).end("Could not fetch avatar");
    } finally {
      clearTimeout(timer);
    }
  });

  let preferredTikTokUsername = initialActiveProfile?.username || null;
  let preferredSignApiKey = initialActiveProfile?.eulerApiKey || undefined;

  function broadcastTikTokProfiles() {
    const profileState = tiktokProfilesStore.getState();
    io.emit("tiktok:profiles", profileState);
    return profileState;
  }

  function syncPreferredFromActiveProfile() {
    const active = tiktokProfilesStore.getActiveProfile();
    preferredTikTokUsername = active?.username || null;
    preferredSignApiKey = active?.eulerApiKey || undefined;
  }

  async function connectWithProfileRemember(requestedUsername, requestedApiKey) {
    const targetUsername =
      (requestedUsername && String(requestedUsername).trim().replace(/^@/, "")) ||
      preferredTikTokUsername ||
      tiktok.getStatus().username;
    const savedProfile = targetUsername ? tiktokProfilesStore.getProfile(targetUsername) : null;

    let targetKey;
    if (typeof requestedApiKey === "string") {
      targetKey = requestedApiKey.trim();
    } else if (preferredSignApiKey !== undefined && targetUsername === preferredTikTokUsername) {
      targetKey = preferredSignApiKey;
    } else if (savedProfile?.eulerApiKey) {
      targetKey = savedProfile.eulerApiKey;
    } else {
      targetKey = "";
    }

    if (targetUsername) {
      preferredTikTokUsername = targetUsername;
      preferredSignApiKey = targetKey || undefined;
      tiktokProfilesStore.upsertProfile({
        username: targetUsername,
        eulerApiKey: targetKey,
        setActive: true
      });
      broadcastTikTokProfiles();
    }

    return tiktok.connect(targetUsername, targetKey);
  }

  app.get("/api/tiktok/profiles", (_req, res) => {
    res.json(tiktokProfilesStore.getState());
  });

  app.post("/api/tiktok/profiles", (req, res) => {
    const username = req.body?.username;
    const eulerApiKey = req.body?.eulerApiKey;
    const setActive = req.body?.setActive !== false;
    const next = tiktokProfilesStore.upsertProfile({ username, eulerApiKey, setActive });
    syncPreferredFromActiveProfile();
    broadcastTikTokProfiles();
    res.json({ ok: true, ...next });
  });

  app.delete("/api/tiktok/profiles/:username", (req, res) => {
    const next = tiktokProfilesStore.removeProfile(req.params.username);
    syncPreferredFromActiveProfile();
    broadcastTikTokProfiles();
    res.json({ ok: true, ...next });
  });

  app.post("/api/tiktok/connect", async (req, res) => {
    try {
      const username = req.body?.username;
      const signApiKey = req.body?.signApiKey;
      const status = await connectWithProfileRemember(username, signApiKey);
      res.json(status);
    } catch (error) {
      res.status(400).json({
        ...tiktok.getStatus(),
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.post("/api/tiktok/disconnect", async (_req, res) => {
    const status = await tiktok.disconnect();
    res.json(status);
  });

  app.post("/api/reset", (_req, res) => {
    resetState();
    res.json({ ok: true, state: publicState() });
  });

  app.post("/api/leaderboard/reset", (_req, res) => {
    resetLeaderboard({ automatic: false });
    res.json({ ok: true, leaderboard: getLeaderboardPayload() });
  });

  app.get("/reset", (_req, res) => {
    resetState();
    res.redirect("/control.html");
  });

  // ----------------------------------------
  // SOCKET.IO
  // ----------------------------------------

  io.on("connection", (socket) => {
    livefx.attachSocketHandlers(socket);
    socket.emit("state:update", publicState());
    socket.emit("tiktok:status", tiktok.getStatus());
    socket.emit("tiktok:profiles", tiktokProfilesStore.getState());
    socket.emit("events:history", state.eventLog);
    socket.emit("overlay:config", overlayConfig);
    socket.emit("overlay:status", overlayStatus);
    socket.emit("leaderboard:update", getLeaderboardPayload());

    socket.on("simulate:event", ({ type, data } = {}) => {
      handleEvent(type, data || {});
    });

    socket.on("request:state", () => {
      socket.emit("state:update", publicState());
      socket.emit("tiktok:status", tiktok.getStatus());
      socket.emit("tiktok:profiles", tiktokProfilesStore.getState());
      socket.emit("events:history", state.eventLog);
      socket.emit("overlay:config", overlayConfig);
      socket.emit("overlay:status", overlayStatus);
      socket.emit("leaderboard:update", getLeaderboardPayload());
    });

    socket.on("reset:state", () => {
      resetState();
    });

    socket.on("leaderboard:reset", (options = {}) => {
      resetLeaderboard({
        automatic: false,
        awardTop3: options?.awardTop3 !== false
      });
    });

    socket.on("overlay:config:update", (patch) => {
      updateOverlayConfig(patch);
    });

    socket.on("overlay:command", (command) => {
      if (!command || typeof command !== "object") return;
      io.emit("overlay:command", command);
    });

    socket.on("overlay:status:report", (report) => {
      if (!report || typeof report !== "object") return;
      overlayStatus = {
        statusText: String(report.statusText || "Ready for TikTok Live").slice(0, 120),
        isDrawing: Boolean(report.isDrawing),
        queueLength: Math.max(0, Math.round(Number(report.queueLength) || 0)),
        effectiveSpeed: clampNumber(report.effectiveSpeed, 0.4, 5.0, overlayConfig.speedMultiplier),
        queueBoost: clampNumber(report.queueBoost, 1, 4.0, 1),
        animationRunning: Boolean(report.animationRunning),
        animationPaused: Boolean(report.animationPaused)
      };
      setLeaderboardPaused(overlayStatus.animationPaused);
      io.emit("overlay:status", overlayStatus);
    });

    socket.on("tiktok:prefs", (prefs = {}) => {
      if (prefs && typeof prefs === "object") {
        if (typeof prefs.username === "string") {
          const clean = prefs.username.trim().replace(/^@/, "");
          if (clean) preferredTikTokUsername = clean;
        }
        if (typeof prefs.signApiKey === "string") {
          preferredSignApiKey = prefs.signApiKey.trim() || undefined;
        }
      }
    });

    socket.on("tiktok:profiles:save", (payload = {}, callback) => {
      const next = tiktokProfilesStore.upsertProfile({
        username: payload?.username,
        eulerApiKey: payload?.eulerApiKey,
        setActive: payload?.setActive !== false
      });
      syncPreferredFromActiveProfile();
      broadcastTikTokProfiles();
      if (typeof callback === "function") callback({ ok: true, ...next });
    });

    socket.on("tiktok:profiles:select", (payload = {}, callback) => {
      const next = tiktokProfilesStore.selectProfile(payload?.username);
      syncPreferredFromActiveProfile();
      broadcastTikTokProfiles();
      if (typeof callback === "function") callback({ ok: true, ...next });
    });

    socket.on("tiktok:profiles:delete", (payload = {}, callback) => {
      const next = tiktokProfilesStore.removeProfile(payload?.username);
      syncPreferredFromActiveProfile();
      broadcastTikTokProfiles();
      if (typeof callback === "function") callback({ ok: true, ...next });
    });

    socket.on("tiktok:connect", async (payload, callback) => {
      try {
        const status = await connectWithProfileRemember(payload?.username, payload?.signApiKey);
        if (typeof callback === "function") callback({ ok: true, status });
      } catch (error) {
        if (typeof callback === "function") {
          callback({
            ok: false,
            status: tiktok.getStatus(),
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }
    });

    socket.on("tiktok:disconnect", async (callback) => {
      const status = await tiktok.disconnect();
      if (typeof callback === "function") callback({ ok: true, status });
    });
  });

  function listen() {
    return new Promise((resolve, reject) => {
      const tryListen = (portToUse, allowFallback) => {
        const onError = (error) => {
          if (error.code === "EADDRINUSE" && allowFallback) {
            console.warn(`[SERVER] Port ${portToUse} is in use; selecting an available local port...`);
            tryListen(0, false);
            return;
          }
          reject(error);
        };

        server.once("error", onError);
        server.listen(portToUse, host, () => {
          server.removeListener("error", onError);
          const address = server.address();
          const boundPort = typeof address === "object" && address ? address.port : portToUse;
          const baseUrl = `http://${host}:${boundPort}`;

          console.log("------------------------------------");
          console.log("MYSTIC LIVE SCROLL");
          console.log("------------------------------------");
          console.log(`Overlay: ${baseUrl}`);
          console.log(`Control: ${baseUrl}/control.html`);
          console.log("TikTok:  Disconnected until you click Connect");
          console.log("------------------------------------");

          resolve({ port: boundPort, url: baseUrl });
        });
      };

      tryListen(requestedPort, options.allowPortFallback !== false);
    });
  }

  let closing = false;
  async function close() {
    if (closing) return;
    closing = true;
    if (leaderboardResetTimer) {
      clearTimeout(leaderboardResetTimer);
      leaderboardResetTimer = null;
    }
    livefx.dispose();
    await tiktok.disconnect({ silent: true });
    io.close();
    if (server.listening) {
      await new Promise((resolve) => server.close(() => resolve()));
    }
  }

  return {
    app,
    server,
    io,
    tiktok,
    listen,
    close
  };
}

if (require.main === module) {
  const instance = createMysticServer();
  instance.listen().catch((error) => {
    console.error("[SERVER START FAILED]", error);
    process.exit(1);
  });

  const shutdown = async () => {
    console.log("\nShutting down Mystic Live Scroll...");
    await instance.close();
    process.exit(0);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

module.exports = { createMysticServer };
