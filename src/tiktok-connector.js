const fs = require("fs");
const path = require("path");

const DEFAULT_TIKTOK_USERNAME = (process.env.TIKTOK_USER || "fran.tardencilla")
  .trim()
  .replace(/^@/, "") || "fran.tardencilla";

function loadLocalEulerApiKey() {
  try {
    const keysPath = path.resolve(__dirname, "..", "api-keys.json");
    if (!fs.existsSync(keysPath)) return "";
    const parsed = JSON.parse(fs.readFileSync(keysPath, "utf8"));
    return typeof parsed?.eulerApiKey === "string" ? parsed.eulerApiKey.trim() : "";
  } catch {
    return "";
  }
}

const DEFAULT_EULER_API_KEY = (
  process.env.EULER_API_KEY ||
  process.env.TIKTOK_SIGN_API_KEY ||
  loadLocalEulerApiKey()
).trim();

function cleanName(value) {
  return String(value || "Invitado")
    .trim()
    .slice(0, 32) || "Invitado";
}

function extractAvatarUrl(source) {
  if (!source || typeof source !== "object") return null;

  const rawUrl =
    (typeof source.profilePictureUrl === "string" && source.profilePictureUrl) ||
    (Array.isArray(source.profilePicture?.url) && typeof source.profilePicture.url[0] === "string"
      ? source.profilePicture.url[0]
      : "") ||
    (Array.isArray(source.avatarThumb?.urlList) && typeof source.avatarThumb.urlList[0] === "string"
      ? source.avatarThumb.urlList[0]
      : "") ||
    (typeof source.avatarUrl === "string" && source.avatarUrl) ||
    "";

  if (
    rawUrl &&
    (/^https?:\/\//i.test(rawUrl) ||
      /^data:image\//i.test(rawUrl) ||
      /^\/assets\/[a-z0-9._/-]+$/i.test(rawUrl))
  ) {
    return rawUrl;
  }
  return null;
}

function getTikTokUser(data = {}) {
  const candidates = [data.user, data.sender, data].filter(
    (item) => item && typeof item === "object"
  );

  let username = "";
  let userId = "";
  let avatarUrl = null;

  for (const source of candidates) {
    if (!username) {
      const rawName = source.nickname || source.uniqueId || source.name;
      if (typeof rawName === "string" && rawName.trim()) {
        username = cleanName(rawName);
      }
    }
    if (!userId) {
      const rawId = source.userId || source.id || source.uniqueId;
      if (rawId !== undefined && rawId !== null && String(rawId).trim()) {
        userId = String(rawId).trim().slice(0, 80);
      }
    }
    if (!avatarUrl) {
      avatarUrl = extractAvatarUrl(source);
    }
  }

  return {
    username: username || "Invitado",
    userId: userId || username || "guest",
    avatarUrl
  };
}

class TikTokConnectorManager {
  constructor({ onEvent, onStatusChange, onSystemMessage, initialUsername, initialApiKey } = {}) {
    this.onEvent = onEvent || (() => {});
    this.onStatusChange = onStatusChange || (() => {});
    this.onSystemMessage = onSystemMessage || (() => {});

    const startUser = String(initialUsername || DEFAULT_TIKTOK_USERNAME)
      .trim()
      .replace(/^@/, "") || DEFAULT_TIKTOK_USERNAME;
    const startKey =
      typeof initialApiKey === "string" && initialApiKey.trim()
        ? initialApiKey.trim()
        : DEFAULT_EULER_API_KEY;

    this.activeConnection = null;
    this.seenDebugTypes = {};
    this.eulerApiKey = startKey;
    this.status = {
      status: "disconnected",
      connected: false,
      username: startUser,
      roomId: null,
      eulerConfigured: Boolean(this.eulerApiKey),
      message: "TikTok connector not started. Click Connect when ready."
    };
  }

  getStatus() {
    return { ...this.status };
  }

  _setStatus(patch) {
    this.status = { ...this.status, ...patch };
    this.onStatusChange(this.getStatus());
  }

  _debug(type, data) {
    if (process.env.DEBUG_TIKTOK !== "1") return;
    this.seenDebugTypes[type] = (this.seenDebugTypes[type] || 0) + 1;
    if (this.seenDebugTypes[type] > 2) return;

    console.log(
      `[DEBUG ${type}]`,
      JSON.stringify(
        data,
        (_k, v) => (typeof v === "bigint" ? v.toString() : v),
        2
      ).slice(0, 1500)
    );
  }

  async connect(requestedUsername, requestedApiKey) {
    const cleanUsername = String(
      requestedUsername !== undefined && requestedUsername !== null
        ? requestedUsername
        : this.status.username || DEFAULT_TIKTOK_USERNAME
    )
      .trim()
      .replace(/^@/, "");

    if (typeof requestedApiKey === "string") {
      this.eulerApiKey = requestedApiKey.trim() || DEFAULT_EULER_API_KEY;
    }

    if (!cleanUsername) {
      const msg = "Enter a TikTok @username before connecting.";
      this._setStatus({
        status: "error",
        connected: false,
        roomId: null,
        eulerConfigured: Boolean(this.eulerApiKey),
        message: msg
      });
      throw new Error(msg);
    }

    await this.disconnect({ silent: true });

    this._setStatus({
      status: "connecting",
      connected: false,
      username: cleanUsername,
      roomId: null,
      eulerConfigured: Boolean(this.eulerApiKey),
      message: `Connecting to @${cleanUsername} via EulerStream…`
    });
    this.onSystemMessage(`Connecting to TikTok LIVE @${cleanUsername} via EulerStream…`);

    try {
      const {
        TikTokLiveConnection,
        WebcastEvent,
        ControlEvent,
        SignConfig
      } = await import("tiktok-live-connector");

      if (SignConfig && this.eulerApiKey) {
        SignConfig.apiKey = this.eulerApiKey;
      }

      console.log(
        `[TIKTOK] Connecting to @${cleanUsername} (${this.eulerApiKey ? "EulerStream API key active" : "no API key"})...`
      );

      // Keep enableExtendedGiftInfo: false because fetching the room gift list calls
      // EulerStream's fetchWebcastSignatureFromEulerRoute (Business plan only).
      // Live WebcastEvent.GIFT payloads still include giftDetails (giftName, diamondCount, giftImage).
      const connectionOptions = {
        enableExtendedGiftInfo: false
      };
      if (this.eulerApiKey) {
        connectionOptions.signApiKey = this.eulerApiKey;
      }

      const connection = new TikTokLiveConnection(cleanUsername, connectionOptions);
      this.activeConnection = connection;

      connection.on(ControlEvent.CONNECTED, (data) => {
        if (this.activeConnection !== connection) return;
        const roomId = data?.roomId ? String(data.roomId) : null;
        this._setStatus({
          status: "connected",
          connected: true,
          username: cleanUsername,
          roomId,
          message: `Connected to @${cleanUsername}`
        });
        console.log(`[TIKTOK] Connected to @${cleanUsername} (Room ID: ${roomId || "Unknown"})`);
        this.onSystemMessage(`Connected to TikTok LIVE @${cleanUsername}.`);
      });

      connection.on(ControlEvent.DISCONNECTED, () => {
        if (this.activeConnection !== connection) return;
        this.activeConnection = null;
        this._setStatus({
          status: "disconnected",
          connected: false,
          roomId: null,
          message: `Disconnected from @${cleanUsername}`
        });
        console.log(`[TIKTOK] Disconnected from @${cleanUsername}`);
        this.onSystemMessage(`Disconnected from @${cleanUsername}.`);
      });

      connection.on(ControlEvent.ERROR, (error) => {
        if (this.activeConnection !== connection) return;
        const rawMsg =
          error && typeof error === "object"
            ? String(error.info || error.message || error)
            : String(error);
        const shortMsg = `TikTok error: ${rawMsg.slice(0, 140)}`;
        console.error("[TIKTOK ERROR]", error);
        this._setStatus({
          status: "error",
          connected: false,
          message: shortMsg
        });
        this.onSystemMessage(shortMsg);
      });

      // Viewers joining the LIVE (name + profile image)
      connection.on(WebcastEvent.MEMBER, (data) => {
        if (this.activeConnection !== connection) return;
        this._debug("member", data);
        const viewer = getTikTokUser(data);
        this.onEvent("join", viewer);
      });

      // Viewers sending likes (name + profile image + count delta from proto v3)
      connection.on(WebcastEvent.LIKE, (data) => {
        if (this.activeConnection !== connection) return;
        this._debug("like", data);
        const viewer = getTikTokUser(data);
        const rawCount = data?.count ?? data?.likeCount;
        const likeCount = Math.max(1, Math.min(500, Number(rawCount) || 1));
        this.onEvent("like", {
          ...viewer,
          likeCount
        });
      });

      // Viewers commenting in chat (WebcastEvent.CHAT)
      connection.on(WebcastEvent.CHAT, (data) => {
        if (this.activeConnection !== connection) return;
        this._debug("chat", data);
        const viewer = getTikTokUser(data);
        const rawComment =
          data?.comment ??
          data?.content ??
          data?.text ??
          data?.message ??
          "";
        const comment = String(rawComment).trim().slice(0, 140);
        this.onEvent("chat", {
          ...viewer,
          comment
        });
      });

      // Viewers sharing the LIVE (WebcastEvent.SHARE)
      connection.on(WebcastEvent.SHARE, (data) => {
        if (this.activeConnection !== connection) return;
        this._debug("share", data);
        const viewer = getTikTokUser(data);
        this.onEvent("share", {
          ...viewer
        });
      });

      // Viewers sending gifts (name + profile image + gift details)
      connection.on(WebcastEvent.GIFT, (data) => {
        if (this.activeConnection !== connection) return;
        this._debug("gift", data);

        const details =
          data.giftDetails ||
          data.gift ||
          data.extendedGiftInfo ||
          {};

        const rawGiftType = data.giftType ?? details.giftType ?? details.type;
        const giftType = Number(rawGiftType);
        const isComboGift = giftType === 1 || details.combo === true;
        if (isComboGift && !data.repeatEnd) {
          return;
        }

        const viewer = getTikTokUser(data);
        const quantity = Math.max(
          1,
          Number(data.repeatCount) || Number(data.comboCount) || 1
        );
        const giftId = data.giftId ?? details.id ?? null;
        const giftName =
          details.giftName ||
          details.name ||
          data.giftName ||
          `Gift ${giftId || ""}`.trim();
        const score = Number(details.diamondCount ?? data.diamondCount) || 1;
        const giftPictureUrl =
          (typeof details.giftPictureUrl === "string" && details.giftPictureUrl) ||
          (Array.isArray(details.giftImage?.url) && typeof details.giftImage.url[0] === "string"
            ? details.giftImage.url[0]
            : "") ||
          (Array.isArray(details.image?.url) && typeof details.image.url[0] === "string"
            ? details.image.url[0]
            : "") ||
          (Array.isArray(details.icon?.urlList) && typeof details.icon.urlList[0] === "string"
            ? details.icon.urlList[0]
            : "") ||
          (typeof data.giftPictureUrl === "string" && data.giftPictureUrl) ||
          null;

        this.onEvent("gift", {
          ...viewer,
          giftId,
          quantity,
          giftName,
          giftPictureUrl,
          score
        });
      });

      const state = await connection.connect();
      if (this.activeConnection === connection && this.status.status === "connecting") {
        const roomId = state?.roomId ? String(state.roomId) : null;
        this._setStatus({
          status: "connected",
          connected: true,
          username: cleanUsername,
          roomId,
          message: `Connected to @${cleanUsername}`
        });
      }

      return this.getStatus();
    } catch (error) {
      const rawMsg = error instanceof Error ? error.message : String(error);
      const friendlyMsg =
        rawMsg.includes("Cannot find module") || rawMsg.includes("ERR_MODULE_NOT_FOUND")
          ? "tiktok-live-connector is not installed yet. Run bash start to install dependencies."
          : `Could not connect to @${cleanUsername}: ${rawMsg.slice(0, 140)}`;

      this.activeConnection = null;
      this._setStatus({
        status: "error",
        connected: false,
        roomId: null,
        message: friendlyMsg
      });
      this.onSystemMessage(friendlyMsg);
      throw new Error(friendlyMsg);
    }
  }

  async disconnect({ silent = false } = {}) {
    const conn = this.activeConnection;
    this.activeConnection = null;

    if (conn) {
      try {
        if (typeof conn.removeAllListeners === "function") {
          conn.removeAllListeners();
        }
        if (typeof conn.disconnect === "function") {
          await conn.disconnect();
        }
      } catch (error) {
        console.error("[TIKTOK DISCONNECT ERROR]", error);
      }
    }

    const wasActive =
      this.status.status === "connected" || this.status.status === "connecting";

    if (!silent) {
      const msg = this.status.username
        ? `Disconnected from @${this.status.username}`
        : "TikTok connector disconnected";

      this._setStatus({
        status: "disconnected",
        connected: false,
        roomId: null,
        message: msg
      });

      if (wasActive) {
        this.onSystemMessage(msg);
      }
    }

    return this.getStatus();
  }
}

module.exports = {
  DEFAULT_TIKTOK_USERNAME,
  DEFAULT_EULER_API_KEY,
  TikTokConnectorManager,
  cleanName,
  extractAvatarUrl
};
