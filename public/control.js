const socket = io();
const $ = (id) => document.getElementById(id);
const i18n = window.MysticI18n;
const t = (key, vars) => (i18n ? i18n.t(key, vars) : key);

const DEFAULT_USERNAME = "fran.tardencilla";
const USERNAME_STORAGE_KEY = "mystic.tiktokUsername";
const EULER_KEY_STORAGE_KEY = "mystic.eulerApiKey";
const CALIBRATION_STORAGE_KEY = "mystic.overlayCalibration";
const LANGUAGE_STORAGE_KEY = "mystic.language";
const ACTIVE_TAB_STORAGE_KEY = "mystic.activeTab";
const AVATAR_COLORS = ["#7c3aed", "#ec4899", "#06b6d4", "#f59e0b", "#10b981", "#ef4444"];

const DEFAULT_DRAW_HAND = { dx: 61, dy: 20, scale: 1.09, rot: 7 };
const DEFAULT_NAME_HAND = { dx: 10, dy: 11, scale: 1.09, rot: 7 };
const DEFAULT_CAPTION_BOX = { x: 35.2, y: 81.6, width: 63, scale: 1.0 };
const DEFAULT_VIP_CAPTION_BOX = { x: 14, y: 10.5, width: 72, scale: 0.86 };

const initialLang = i18n
  ? i18n.normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY) || "en")
  : "en";
if (i18n) i18n.setLanguage(initialLang);

let currentTikTokStatus = "disconnected";
let lastTikTokInfo = null;
let savedTikTokProfiles = [];
let activeTikTokProfile = "";
let profilesHydrated = false;
let eulerKeyVisible = false;
let lastServerConnected = null;
let lastLiveState = null;
let eventHistory = [];
let selectedCategory = "medium";
let selectedSampleIdx = 0;
let uploadedDataUrl = null;
let overlayConfig = {
  language: initialLang,
  speedMultiplier: 0.65,
  soundEnabled: true,
  soundVolume: 0.65,
  handAdj: { ...DEFAULT_DRAW_HAND },
  writingNameHandPosition: { ...DEFAULT_NAME_HAND },
  captionBox: { ...DEFAULT_CAPTION_BOX },
  vipCaptionBox: { ...DEFAULT_VIP_CAPTION_BOX },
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

// ---------------------------------------------------------------------------
// 1. PERSISTED SETTINGS (TikTok accounts + hand calibration)
// ---------------------------------------------------------------------------
const savedUsername = localStorage.getItem(USERNAME_STORAGE_KEY);
if (savedUsername && savedUsername.trim()) {
  $("tiktok-username").value = savedUsername.trim().replace(/^@/, "");
}

function pushTikTokPrefs() {
  const username = ($("tiktok-username")?.value || "").trim().replace(/^@/, "");
  const signApiKey = ($("euler-api-key")?.value || "").trim();
  if (!username) return;
  socket.emit("tiktok:prefs", {
    username,
    signApiKey
  });
}

function syncEulerToggleLabel() {
  const btn = $("euler-key-toggle");
  if (!btn) return;
  btn.textContent = eulerKeyVisible ? t("s1.hideKey") : t("s1.showKey");
}

function applyProfileToInputs(profile) {
  if (!profile) return;
  const cleanUser = String(profile.username || "").trim().replace(/^@/, "");
  const cleanKey = typeof profile.eulerApiKey === "string" ? profile.eulerApiKey.trim() : "";
  $("tiktok-username").value = cleanUser;
  $("euler-api-key").value = cleanKey;
  if (cleanUser) localStorage.setItem(USERNAME_STORAGE_KEY, cleanUser);
  if (cleanKey) localStorage.setItem(EULER_KEY_STORAGE_KEY, cleanKey);
  else localStorage.removeItem(EULER_KEY_STORAGE_KEY);
  pushTikTokPrefs();
}

function renderTikTokProfiles() {
  const list = $("tiktok-profiles-list");
  if (!list) return;
  list.innerHTML = "";

  const busy = currentTikTokStatus === "connecting" || currentTikTokStatus === "connected";
  const currentInputUser = ($("tiktok-username")?.value || "").trim().replace(/^@/, "").toLowerCase();

  if (!savedTikTokProfiles.length) {
    const empty = document.createElement("span");
    empty.className = "saved-accounts-empty";
    empty.textContent = t("s1.noSavedAccounts");
    list.appendChild(empty);
    return;
  }

  for (const profile of savedTikTokProfiles) {
    const isActive =
      currentInputUser
        ? profile.username.toLowerCase() === currentInputUser
        : profile.username.toLowerCase() === activeTikTokProfile.toLowerCase();

    const chip = document.createElement("div");
    chip.className = `account-chip${isActive ? " active" : ""}`;
    chip.setAttribute("role", "listitem");

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "account-chip-select";
    selectBtn.disabled = busy;
    selectBtn.title = profile.hasKey
      ? `@${profile.username} · ${profile.keyHint}`
      : `@${profile.username} · ${t("s1.defaultKeyHint")}`;

    const nameSpan = document.createElement("span");
    nameSpan.className = "account-chip-name";
    nameSpan.textContent = `@${profile.username}`;
    selectBtn.appendChild(nameSpan);

    const keySpan = document.createElement("span");
    keySpan.className = `account-chip-key${profile.hasKey ? "" : " no-key"}`;
    keySpan.textContent = profile.hasKey ? profile.keyHint : t("s1.defaultKeyHint");
    selectBtn.appendChild(keySpan);

    selectBtn.addEventListener("click", () => {
      if (currentTikTokStatus === "connecting" || currentTikTokStatus === "connected") return;
      activeTikTokProfile = profile.username;
      applyProfileToInputs(profile);
      renderTikTokProfiles();
      socket.emit("tiktok:profiles:select", { username: profile.username });
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "account-chip-remove";
    removeBtn.disabled = busy;
    removeBtn.textContent = "×";
    removeBtn.title = t("s1.removeAccount", { username: profile.username });
    removeBtn.setAttribute("aria-label", t("s1.removeAccount", { username: profile.username }));
    removeBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (currentTikTokStatus === "connecting" || currentTikTokStatus === "connected") return;
      socket.emit("tiktok:profiles:delete", { username: profile.username });
    });

    chip.appendChild(selectBtn);
    chip.appendChild(removeBtn);
    list.appendChild(chip);
  }
}

function handleTikTokProfilesUpdate(payload) {
  savedTikTokProfiles = Array.isArray(payload?.profiles) ? payload.profiles : [];
  activeTikTokProfile = typeof payload?.activeUsername === "string" ? payload.activeUsername : "";

  if (!profilesHydrated) {
    profilesHydrated = true;
    const active =
      savedTikTokProfiles.find(
        (p) => p.username.toLowerCase() === activeTikTokProfile.toLowerCase()
      ) || savedTikTokProfiles[0];
    if (active) {
      applyProfileToInputs(active);
    } else if (!$("tiktok-username").value.trim()) {
      $("tiktok-username").value = DEFAULT_USERNAME;
    }
  }

  renderTikTokProfiles();
}

$("tiktok-username").addEventListener("input", () => {
  localStorage.setItem(USERNAME_STORAGE_KEY, $("tiktok-username").value);
  renderTikTokProfiles();
  pushTikTokPrefs();
});

const savedEulerKey = localStorage.getItem(EULER_KEY_STORAGE_KEY);
if (savedEulerKey && savedEulerKey.trim()) {
  $("euler-api-key").value = savedEulerKey.trim();
}
$("euler-api-key").addEventListener("input", () => {
  const val = $("euler-api-key").value.trim();
  if (val) localStorage.setItem(EULER_KEY_STORAGE_KEY, val);
  else localStorage.removeItem(EULER_KEY_STORAGE_KEY);
  pushTikTokPrefs();
});

$("euler-key-toggle")?.addEventListener("click", () => {
  eulerKeyVisible = !eulerKeyVisible;
  $("euler-api-key").type = eulerKeyVisible ? "text" : "password";
  syncEulerToggleLabel();
});

$("tiktok-profile-new")?.addEventListener("click", () => {
  if (currentTikTokStatus === "connecting" || currentTikTokStatus === "connected") return;
  activeTikTokProfile = "";
  $("tiktok-username").value = "";
  $("euler-api-key").value = "";
  localStorage.removeItem(USERNAME_STORAGE_KEY);
  localStorage.removeItem(EULER_KEY_STORAGE_KEY);
  renderTikTokProfiles();
  $("tiktok-username").focus();
});

$("tiktok-profile-save")?.addEventListener("click", () => {
  if (currentTikTokStatus === "connecting" || currentTikTokStatus === "connected") return;
  const rawUser = $("tiktok-username").value.trim().replace(/^@/, "");
  const rawKey = $("euler-api-key").value.trim();
  if (!rawUser) {
    renderTikTokStatus({
      status: "error",
      connected: false,
      message: t("s1.enterUsernameError")
    });
    $("tiktok-username").focus();
    return;
  }
  $("tiktok-username").value = rawUser;
  localStorage.setItem(USERNAME_STORAGE_KEY, rawUser);
  if (rawKey) localStorage.setItem(EULER_KEY_STORAGE_KEY, rawKey);
  else localStorage.removeItem(EULER_KEY_STORAGE_KEY);

  socket.emit(
    "tiktok:profiles:save",
    { username: rawUser, eulerApiKey: rawKey, setActive: true },
    () => {
      const saveBtn = $("tiktok-profile-save");
      if (saveBtn) {
        saveBtn.textContent = t("s1.savedAccount");
        setTimeout(() => {
          saveBtn.textContent = t("s1.saveAccount");
        }, 1400);
      }
    }
  );
});

$("tiktok-username").addEventListener("keydown", (event) => {
  if (
    event.key === "Enter" &&
    currentTikTokStatus !== "connected" &&
    currentTikTokStatus !== "connecting"
  ) {
    connectTikTok();
  }
});

function loadSavedCalibration() {
  try {
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (
        parsed.vipCaptionBox &&
        parsed.vipCaptionBox.x === 7 &&
        parsed.vipCaptionBox.y === 8 &&
        parsed.vipCaptionBox.width === 86 &&
        parsed.vipCaptionBox.scale === 1
      ) {
        parsed.vipCaptionBox = { ...DEFAULT_VIP_CAPTION_BOX };
      }
      return parsed;
    }
  } catch {}
  return null;
}

function saveCalibrationLocally() {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, overlayConfig.language || "en");
    localStorage.setItem(
      CALIBRATION_STORAGE_KEY,
      JSON.stringify({
        language: overlayConfig.language || "en",
        speedMultiplier: overlayConfig.speedMultiplier,
        soundEnabled: overlayConfig.soundEnabled,
        soundVolume: overlayConfig.soundVolume,
        handAdj: overlayConfig.handAdj,
        writingNameHandPosition: overlayConfig.writingNameHandPosition,
        captionBox: overlayConfig.captionBox,
        vipCaptionBox: overlayConfig.vipCaptionBox
      })
    );
  } catch {}
}

function syncLanguageToggleButtons(lang) {
  const code = i18n ? i18n.normalizeLanguage(lang) : "en";
  ["en", "es"].forEach((opt) => {
    const btn = $(`lang-btn-${opt}`);
    if (!btn) return;
    const isActive = opt === code;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function renderServerPill() {
  const pill = $("server-pill");
  if (!pill) return;
  if (lastServerConnected === true) {
    pill.className = "pill connected";
    pill.textContent = t("topbar.server.connected");
  } else if (lastServerConnected === false) {
    pill.className = "pill disconnected";
    pill.textContent = t("topbar.server.disconnected");
  } else {
    pill.className = "pill disconnected";
    pill.textContent = t("topbar.server.connecting");
  }
}

function applyControlLanguage(lang, { broadcast = false } = {}) {
  const code = i18n ? i18n.setLanguage(lang) : "en";
  overlayConfig.language = code;
  localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  document.title = t("app.title.control");
  if (i18n) i18n.applyTranslations(document, code);
  syncLanguageToggleButtons(code);

  // Re-render all dynamic labels in the active language
  renderServerPill();
  renderTikTokStatus(lastTikTokInfo || { status: currentTikTokStatus, connected: currentTikTokStatus === "connected" });
  renderTikTokProfiles();
  syncEulerToggleLabel();
  renderSpeedLabel();
  $("sound-toggle-btn").textContent = overlayConfig.soundEnabled ? t("s2.asmrOn") : t("s2.asmrOff");
  if ($("caption-drag-toggle-btn")) {
    $("caption-drag-toggle-btn").textContent = overlayConfig.captionEditMode
      ? t("cal.dragOn")
      : t("cal.dragOff");
  }
  if ($("flag-bubbles-toggle-btn")) {
    $("flag-bubbles-toggle-btn").textContent =
      overlayConfig.flagBubblesEnabled === false ? t("s3.flagBubblesOff") : t("s3.flagBubblesOn");
  }
  $("background-status").textContent = overlayConfig.customBackgroundUrl
    ? t("assets.bgChanged", { name: overlayConfig.customBackgroundName || t("assets.bgCustomFallback") })
    : t("assets.bgDefault");
  $("audio-status").textContent = overlayConfig.customAudioUrl
    ? t("assets.audioCustom", { name: overlayConfig.customAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.audioDefault");
  $("writing-audio-status").textContent = overlayConfig.customWritingAudioUrl
    ? t("assets.writeAudioCustom", { name: overlayConfig.customWritingAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.writeAudioDefault");
  $("paper-audio-status").textContent = overlayConfig.customPaperAudioUrl
    ? t("assets.paperAudioCustom", { name: overlayConfig.customPaperAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.paperAudioDefault");
  if (typeof renderOverlayStatus === "function" && lastOverlayStatus) {
    renderOverlayStatus(lastOverlayStatus);
  }
  if (typeof updateSimGiftPreview === "function") {
    updateSimGiftPreview();
  }
  if (typeof updateSimBatchButtonLabel === "function") {
    updateSimBatchButtonLabel();
  }
  if (typeof renderLiveTables === "function" && lastLiveState) {
    renderLiveTables(lastLiveState);
  }
  if (typeof renderEventFeed === "function") {
    renderEventFeed();
  }

  if (broadcast) {
    saveCalibrationLocally();
    socket.emit("overlay:config:update", { language: code });
  }
}

["en", "es"].forEach((code) => {
  const btn = $(`lang-btn-${code}`);
  if (btn) {
    btn.addEventListener("click", () => {
      if (overlayConfig.language !== code) {
        applyControlLanguage(code, { broadcast: true });
      }
    });
  }
});

// ---------------------------------------------------------------------------
// 1B. STUDIO TAB NAVIGATION (Grouped Controls with Subcategories)
// ---------------------------------------------------------------------------
const STUDIO_TAB_IDS = ["tiktok", "calibration", "assets", "simulator", "livefx", "monitor"];

function setActiveStudioTab(tabId, { persist = true } = {}) {
  const target = STUDIO_TAB_IDS.includes(tabId) ? tabId : "tiktok";
  document.querySelectorAll(".studio-tab[data-tab]").forEach((btn) => {
    const isActive = btn.getAttribute("data-tab") === target;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive ? "true" : "false");
  });
  document.querySelectorAll(".tab-panel[data-tab-panel]").forEach((panel) => {
    const isActive = panel.getAttribute("data-tab-panel") === target;
    panel.classList.toggle("active", isActive);
    panel.hidden = !isActive;
  });
  if (persist) {
    try {
      localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, target);
    } catch {}
  }
}

document.querySelectorAll(".studio-tab[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveStudioTab(btn.getAttribute("data-tab"));
  });
  btn.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const idx = STUDIO_TAB_IDS.indexOf(btn.getAttribute("data-tab"));
    if (idx === -1) return;
    const nextIdx =
      event.key === "ArrowRight"
        ? (idx + 1) % STUDIO_TAB_IDS.length
        : (idx - 1 + STUDIO_TAB_IDS.length) % STUDIO_TAB_IDS.length;
    const nextTab = STUDIO_TAB_IDS[nextIdx];
    setActiveStudioTab(nextTab);
    const nextBtn = $(`tab-btn-${nextTab}`);
    if (nextBtn) nextBtn.focus();
  });
});

setActiveStudioTab(localStorage.getItem(ACTIVE_TAB_STORAGE_KEY) || "tiktok", { persist: false });

// ---------------------------------------------------------------------------
// 2. ELECTRON DESKTOP ACTIONS
// ---------------------------------------------------------------------------
const desktopApi = window.mysticDesktop;
if (desktopApi && desktopApi.isDesktop) {
  $("quit-app").classList.remove("hidden");
  $("quit-app").onclick = () => desktopApi.quitApplication();
  $("open-overlay").onclick = () => desktopApi.focusOverlay();
} else {
  $("open-overlay").onclick = () => window.open("/", "_blank", "noopener");
}

// ---------------------------------------------------------------------------
// 3. TIKTOK CONNECTOR CONTROLS
// ---------------------------------------------------------------------------
function renderTikTokStatus(info) {
  lastTikTokInfo = info || lastTikTokInfo;
  const status = info?.status || (info?.connected ? "connected" : "disconnected");
  currentTikTokStatus = status;

  const pill = $("tiktok-pill");
  pill.className = `pill ${status}`;
  const statusLabel = t(`topbar.tiktok.status.${status}`);
  pill.textContent = t("topbar.tiktok.prefix", { status: statusLabel });

  $("tiktok-message").textContent =
    info?.message ||
    (status === "connected"
      ? t("s1.defaultConnected", { username: info?.username || DEFAULT_USERNAME })
      : t("s1.defaultDisconnected"));

  const roomBadge = $("tiktok-room");
  if (status === "connected" && info?.roomId) {
    roomBadge.textContent = t("s1.room", { roomId: info.roomId });
    roomBadge.classList.remove("hidden");
  } else {
    roomBadge.textContent = "";
    roomBadge.classList.add("hidden");
  }

  const busy = status === "connecting" || status === "connected";
  $("tiktok-username").disabled = busy;
  $("euler-api-key").disabled = busy;
  if ($("tiktok-profile-new")) $("tiktok-profile-new").disabled = busy;
  if ($("tiktok-profile-save")) $("tiktok-profile-save").disabled = busy;
  $("tiktok-connect").disabled = busy;
  $("tiktok-connect").textContent = status === "connecting" ? t("s1.connecting") : t("s1.connect");
  $("tiktok-disconnect").disabled = status !== "connected" && status !== "connecting";
  if ($("euler-badge")) {
    $("euler-badge").textContent = info?.eulerConfigured ? t("s1.eulerActive") : t("s1.eulerNoKey");
  }
  renderTikTokProfiles();
}

function connectTikTok() {
  const raw = $("tiktok-username").value.trim().replace(/^@/, "");
  const customEulerKey = $("euler-api-key").value.trim();
  if (!raw) {
    renderTikTokStatus({
      status: "error",
      connected: false,
      message: t("s1.enterUsernameError")
    });
    $("tiktok-username").focus();
    return;
  }

  localStorage.setItem(USERNAME_STORAGE_KEY, raw);
  if (customEulerKey) localStorage.setItem(EULER_KEY_STORAGE_KEY, customEulerKey);
  else localStorage.removeItem(EULER_KEY_STORAGE_KEY);
  $("tiktok-username").value = raw;

  renderTikTokStatus({
    status: "connecting",
    connected: false,
    username: raw,
    eulerConfigured: Boolean(customEulerKey || lastTikTokInfo?.eulerConfigured),
    message: t("s1.connectingMsg", { username: raw })
  });

  socket.emit(
    "tiktok:connect",
    { username: raw, signApiKey: customEulerKey },
    (response) => {
    if (!response) return;
    if (response.status) {
      renderTikTokStatus(response.status);
    } else if (!response.ok) {
      renderTikTokStatus({
        status: "error",
        connected: false,
        username: raw,
        message: response.error || t("s1.connectFailed")
      });
    }
  });
}

function disconnectTikTok() {
  $("tiktok-disconnect").disabled = true;
  socket.emit("tiktok:disconnect", (response) => {
    if (response?.status) renderTikTokStatus(response.status);
  });
}

$("tiktok-connect").onclick = connectTikTok;
$("tiktok-disconnect").onclick = disconnectTikTok;

// ---------------------------------------------------------------------------
// 4. OVERLAY PREVIEW, SPEED, SOUND, HAND CALIBRATION & ASSET CONTROLS
// ---------------------------------------------------------------------------
function pushConfigPatch(patch) {
  overlayConfig = {
    ...overlayConfig,
    ...patch,
    handAdj: patch.handAdj ? { ...patch.handAdj } : overlayConfig.handAdj,
    writingNameHandPosition: patch.writingNameHandPosition
      ? { ...patch.writingNameHandPosition }
      : overlayConfig.writingNameHandPosition
  };
  saveCalibrationLocally();
  socket.emit("overlay:config:update", patch);
}

let lastOverlayStatus = {
  queueLength: 0,
  effectiveSpeed: 0.65,
  queueBoost: 1
};

function renderSpeedLabel() {
  const base = Number(overlayConfig.speedMultiplier) || 0.65;
  const eff = Number(lastOverlayStatus.effectiveSpeed) || base;
  const boost = Number(lastOverlayStatus.queueBoost) || 1;
  $("speed-value-label").textContent =
    boost > 1.01
      ? t("s2.speedAuto", { base: base.toFixed(2), eff: eff.toFixed(2) })
      : `${base.toFixed(2)}x`;
}

function syncConfigUI(cfg) {
  if (!cfg) return;
  const prevLang = overlayConfig.language;
  overlayConfig = {
    ...overlayConfig,
    ...cfg,
    language: i18n
      ? i18n.normalizeLanguage(cfg.language || overlayConfig.language || "en")
      : cfg.language || overlayConfig.language || "en",
    handAdj: { ...overlayConfig.handAdj, ...(cfg.handAdj || {}) },
    writingNameHandPosition: {
      ...overlayConfig.writingNameHandPosition,
      ...(cfg.writingNameHandPosition || {})
    },
    captionBox: {
      ...DEFAULT_CAPTION_BOX,
      ...overlayConfig.captionBox,
      ...(cfg.captionBox || {})
    },
    vipCaptionBox: {
      ...DEFAULT_VIP_CAPTION_BOX,
      ...overlayConfig.vipCaptionBox,
      ...(cfg.vipCaptionBox || {})
    }
  };
  if (overlayConfig.language !== prevLang) {
    applyControlLanguage(overlayConfig.language, { broadcast: false });
  }
  saveCalibrationLocally();

  if (document.activeElement !== $("speed-slider")) {
    $("speed-slider").value = overlayConfig.speedMultiplier;
  }
  renderSpeedLabel();
  const volPct = Math.round((overlayConfig.soundVolume ?? 0.65) * 100);
  if (document.activeElement !== $("volume-slider")) {
    $("volume-slider").value = volPct;
  }
  $("volume-value-label").textContent = `${volPct}%`;
  $("sound-toggle-btn").textContent = overlayConfig.soundEnabled ? t("s2.asmrOn") : t("s2.asmrOff");

  const draw = overlayConfig.handAdj;
  $("hx").value = Math.round(draw.dx);
  $("hx-v").textContent = Math.round(draw.dx);
  $("hy").value = Math.round(draw.dy);
  $("hy-v").textContent = Math.round(draw.dy);
  $("hs").value = Math.round(draw.scale * 100);
  $("hs-v").textContent = Math.round(draw.scale * 100);
  $("hr").value = Math.round(draw.rot);
  $("hr-v").textContent = Math.round(draw.rot);

  const name = overlayConfig.writingNameHandPosition;
  $("nhx").value = Math.round(name.dx);
  $("nhx-v").textContent = Math.round(name.dx);
  $("nhy").value = Math.round(name.dy);
  $("nhy-v").textContent = Math.round(name.dy);
  $("nhs").value = Math.round(name.scale * 100);
  $("nhs-v").textContent = Math.round(name.scale * 100);
  $("nhr").value = Math.round(name.rot);
  $("nhr-v").textContent = Math.round(name.rot);

  const cap = overlayConfig.captionBox || DEFAULT_CAPTION_BOX;
  if ($("capx") && document.activeElement !== $("capx")) $("capx").value = cap.x;
  if ($("capx-v")) $("capx-v").textContent = Math.round(cap.x);
  if ($("capy") && document.activeElement !== $("capy")) $("capy").value = cap.y;
  if ($("capy-v")) $("capy-v").textContent = Math.round(cap.y);
  if ($("capw") && document.activeElement !== $("capw")) $("capw").value = cap.width;
  if ($("capw-v")) $("capw-v").textContent = Math.round(cap.width);
  if ($("caps") && document.activeElement !== $("caps")) $("caps").value = Math.round(cap.scale * 100);
  if ($("caps-v")) $("caps-v").textContent = Math.round(cap.scale * 100);
  if ($("caption-drag-toggle-btn")) {
    $("caption-drag-toggle-btn").textContent = overlayConfig.captionEditMode
      ? t("cal.dragOn")
      : t("cal.dragOff");
  }
  if ($("flag-bubbles-toggle-btn")) {
    $("flag-bubbles-toggle-btn").textContent =
      overlayConfig.flagBubblesEnabled === false ? t("s3.flagBubblesOff") : t("s3.flagBubblesOn");
  }

  $("background-status").textContent = overlayConfig.customBackgroundUrl
    ? t("assets.bgChanged", { name: overlayConfig.customBackgroundName || t("assets.bgCustomFallback") })
    : t("assets.bgDefault");

  if (overlayConfig.customHandUrl) {
    $("reset-hand-btn").classList.remove("hidden");
  } else {
    $("reset-hand-btn").classList.add("hidden");
  }

  $("audio-status").textContent = overlayConfig.customAudioUrl
    ? t("assets.audioCustom", { name: overlayConfig.customAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.audioDefault");

  $("writing-audio-status").textContent = overlayConfig.customWritingAudioUrl
    ? t("assets.writeAudioCustom", { name: overlayConfig.customWritingAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.writeAudioDefault");

  $("paper-audio-status").textContent = overlayConfig.customPaperAudioUrl
    ? t("assets.paperAudioCustom", { name: overlayConfig.customPaperAudioName || t("assets.uploadedAudioFallback") })
    : t("assets.paperAudioDefault");
}

function bindHandCalibration(controls, resetBtn, profileKey, defaults) {
  const map = {
    [controls.x]: ["dx", 1],
    [controls.y]: ["dy", 1],
    [controls.size]: ["scale", 0.01],
    [controls.rotation]: ["rot", 1]
  };

  Object.entries(map).forEach(([id, [field, mult]]) => {
    $(id).addEventListener("input", (event) => {
      const val = Number(event.target.value);
      $(`${id}-v`).textContent = val;
      const updated = { ...overlayConfig[profileKey], [field]: val * mult };
      pushConfigPatch({ [profileKey]: updated });
    });
  });

  $(resetBtn).addEventListener("click", () => {
    const updated = { ...defaults };
    pushConfigPatch({ [profileKey]: updated });
    syncConfigUI(overlayConfig);
  });
}

bindHandCalibration(
  { x: "hx", y: "hy", size: "hs", rotation: "hr" },
  "reset-pos-btn",
  "handAdj",
  DEFAULT_DRAW_HAND
);

bindHandCalibration(
  { x: "nhx", y: "nhy", size: "nhs", rotation: "nhr" },
  "reset-name-pos-btn",
  "writingNameHandPosition",
  DEFAULT_NAME_HAND
);

function pushCaptionBoxFromSliders() {
  const nextBox = {
    x: Number((parseFloat($("capx")?.value) || 0).toFixed(1)),
    y: Number((parseFloat($("capy")?.value) || 0).toFixed(1)),
    width: Number((parseFloat($("capw")?.value) || 63).toFixed(1)),
    scale: Number(((parseFloat($("caps")?.value) || 100) / 100).toFixed(2))
  };
  if ($("capx-v")) $("capx-v").textContent = Math.round(nextBox.x);
  if ($("capy-v")) $("capy-v").textContent = Math.round(nextBox.y);
  if ($("capw-v")) $("capw-v").textContent = Math.round(nextBox.width);
  if ($("caps-v")) $("caps-v").textContent = Math.round(nextBox.scale * 100);
  pushConfigPatch({ captionBox: nextBox });
}

["capx", "capy", "capw", "caps"].forEach((id) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener("input", pushCaptionBoxFromSliders);
  el.addEventListener("change", pushCaptionBoxFromSliders);
});

if ($("caption-drag-toggle-btn")) {
  $("caption-drag-toggle-btn").addEventListener("click", () => {
    const next = !overlayConfig.captionEditMode;
    overlayConfig.captionEditMode = next;
    $("caption-drag-toggle-btn").textContent = next ? t("cal.dragOn") : t("cal.dragOff");
    pushConfigPatch({ captionEditMode: next });
    if (next && desktopApi && desktopApi.isDesktop) {
      desktopApi.focusOverlay();
    }
  });
}

if ($("reset-caption-box-btn")) {
  $("reset-caption-box-btn").addEventListener("click", () => {
    pushConfigPatch({ captionBox: { ...DEFAULT_CAPTION_BOX } });
  });
}

if ($("flag-bubbles-toggle-btn")) {
  $("flag-bubbles-toggle-btn").addEventListener("click", () => {
    const next = overlayConfig.flagBubblesEnabled === false;
    overlayConfig.flagBubblesEnabled = next;
    $("flag-bubbles-toggle-btn").textContent = next ? t("s3.flagBubblesOn") : t("s3.flagBubblesOff");
    pushConfigPatch({ flagBubblesEnabled: next });
  });
}

function sendCountryTestComment() {
  const inputEl = $("sim-country-comment");
  const raw = String(inputEl?.value || "").trim();
  if (!raw) return;
  const user = getSelectedSimUser();
  // Allow testing multiple comments at once separated by ";"
  const parts = raw
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  parts.forEach((comment, idx) => {
    setTimeout(() => {
      socket.emit("simulate:event", {
        type: "chat",
        data: {
          ...user,
          comment
        }
      });
    }, idx * 180);
  });
}

if ($("sim-country-btn")) {
  $("sim-country-btn").addEventListener("click", sendCountryTestComment);
}
if ($("sim-country-comment")) {
  $("sim-country-comment").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      sendCountryTestComment();
    }
  });
}

if ($("sim-country-burst-btn")) {
  $("sim-country-burst-btn").addEventListener("click", () => {
    const burstComments = [
      { username: "Carlos_NI", comment: "Saludos desde Nicaragua bro!" },
      { username: "Sofia_MX", comment: "Hola desde México, me encanta!" },
      { username: "Mateo_CO", comment: "Apoyando desde Colombia!" },
      { username: "Alex_USA", comment: "Watching from USA!" },
      { username: "Lucia_ES", comment: "Qué crack, saludos de España!" }
    ];
    burstComments.forEach((item, idx) => {
      setTimeout(() => {
        socket.emit("simulate:event", {
          type: "chat",
          data: {
            username: item.username,
            userId: item.username.toLowerCase(),
            avatarUrl: SAMPLE_PROFILES[idx % SAMPLE_PROFILES.length].src,
            comment: item.comment
          }
        });
      }, idx * 210);
    });
  });
}

function handleSpeedSliderUpdate(event) {
  const speed = Math.max(0.4, Math.min(3.0, parseFloat(event.target.value) || 0.65));
  overlayConfig.speedMultiplier = speed;
  renderSpeedLabel();
  pushConfigPatch({ speedMultiplier: speed });
}

$("speed-slider").addEventListener("input", handleSpeedSliderUpdate);
$("speed-slider").addEventListener("change", handleSpeedSliderUpdate);

$("volume-slider").addEventListener("input", (event) => {
  const pct = Math.max(0, Math.min(100, Number(event.target.value) || 0));
  $("volume-value-label").textContent = `${pct}%`;
  pushConfigPatch({ soundVolume: pct / 100 });
});

$("sound-toggle-btn").addEventListener("click", () => {
  const next = !overlayConfig.soundEnabled;
  $("sound-toggle-btn").textContent = next ? t("s2.asmrOn") : t("s2.asmrOff");
  pushConfigPatch({ soundEnabled: next });
  if (next) {
    socket.emit("overlay:command", { action: "test-sound" });
  }
});

$("test-sound-btn").addEventListener("click", () => {
  if (!overlayConfig.soundEnabled) {
    pushConfigPatch({ soundEnabled: true });
    $("sound-toggle-btn").textContent = t("s2.asmrOn");
  }
  socket.emit("overlay:command", { action: "test-sound" });
});

$("audio-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("audio/") && file.type !== "application/ogg") {
    $("audio-status").textContent = t("assets.audioInvalid");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pushConfigPatch({
      customAudioUrl: reader.result,
      customAudioName: file.name
    });
    $("audio-status").textContent = t("assets.audioCustom", { name: file.name });
    if (overlayConfig.soundEnabled) {
      socket.emit("overlay:command", { action: "test-sound" });
    }
  };
  reader.onerror = () => {
    $("audio-status").textContent = t("assets.audioReadError");
  };
  reader.readAsDataURL(file);
});

$("reset-audio-btn").addEventListener("click", () => {
  $("audio-upload").value = "";
  pushConfigPatch({
    customAudioUrl: null,
    customAudioName: null
  });
  $("audio-status").textContent = t("assets.audioDefault");
});

$("test-writing-sound-btn").addEventListener("click", () => {
  if (!overlayConfig.soundEnabled) {
    pushConfigPatch({ soundEnabled: true });
    $("sound-toggle-btn").textContent = t("s2.asmrOn");
  }
  socket.emit("overlay:command", { action: "test-writing-sound" });
});

$("writing-audio-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("audio/") && file.type !== "application/ogg") {
    $("writing-audio-status").textContent = t("assets.audioInvalid");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pushConfigPatch({
      customWritingAudioUrl: reader.result,
      customWritingAudioName: file.name
    });
    $("writing-audio-status").textContent = t("assets.writeAudioCustom", { name: file.name });
    if (overlayConfig.soundEnabled) {
      socket.emit("overlay:command", { action: "test-writing-sound" });
    }
  };
  reader.onerror = () => {
    $("writing-audio-status").textContent = t("assets.audioReadError");
  };
  reader.readAsDataURL(file);
});

$("reset-writing-audio-btn").addEventListener("click", () => {
  $("writing-audio-upload").value = "";
  pushConfigPatch({
    customWritingAudioUrl: null,
    customWritingAudioName: null
  });
  $("writing-audio-status").textContent = t("assets.writeAudioDefault");
});

$("test-paper-sound-btn").addEventListener("click", () => {
  if (!overlayConfig.soundEnabled) {
    pushConfigPatch({ soundEnabled: true });
    $("sound-toggle-btn").textContent = t("s2.asmrOn");
  }
  socket.emit("overlay:command", { action: "test-paper-sound" });
});

$("paper-audio-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("audio/") && file.type !== "application/ogg") {
    $("paper-audio-status").textContent = t("assets.audioInvalid");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pushConfigPatch({
      customPaperAudioUrl: reader.result,
      customPaperAudioName: file.name
    });
    $("paper-audio-status").textContent = t("assets.paperAudioCustom", { name: file.name });
    if (overlayConfig.soundEnabled) {
      socket.emit("overlay:command", { action: "test-paper-sound" });
    }
  };
  reader.onerror = () => {
    $("paper-audio-status").textContent = t("assets.audioReadError");
  };
  reader.readAsDataURL(file);
});

$("reset-paper-audio-btn").addEventListener("click", () => {
  $("paper-audio-upload").value = "";
  pushConfigPatch({
    customPaperAudioUrl: null,
    customPaperAudioName: null
  });
  $("paper-audio-status").textContent = t("assets.paperAudioDefault");
});

$("pause-animation-btn").addEventListener("click", () => {
  socket.emit("overlay:command", { action: "pause-toggle" });
});

$("clear-queue-btn").addEventListener("click", () => {
  socket.emit("overlay:command", { action: "clear-queue" });
});

$("background-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    $("background-status").textContent = t("assets.bgInvalid");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pushConfigPatch({
      customBackgroundUrl: reader.result,
      customBackgroundName: file.name
    });
    $("background-status").textContent = t("assets.bgChanged", { name: file.name });
  };
  reader.onerror = () => {
    $("background-status").textContent = t("assets.bgReadError");
  };
  reader.readAsDataURL(file);
});

$("reset-background-btn").addEventListener("click", () => {
  $("background-upload").value = "";
  pushConfigPatch({
    customBackgroundUrl: null,
    customBackgroundName: null
  });
  $("background-status").textContent = t("assets.bgDefault");
});

$("custom-hand-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pushConfigPatch({ customHandUrl: reader.result });
    $("reset-hand-btn").classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

$("reset-hand-btn").addEventListener("click", () => {
  $("custom-hand-upload").value = "";
  pushConfigPatch({ customHandUrl: null });
  $("reset-hand-btn").classList.add("hidden");
});

function renderOverlayStatus(info) {
  if (!info) return;
  lastOverlayStatus = {
    ...info,
    queueLength: info.queueLength || 0,
    effectiveSpeed: info.effectiveSpeed || overlayConfig.speedMultiplier,
    queueBoost: info.queueBoost || 1
  };
  renderSpeedLabel();
  $("overlay-status-label").textContent = info.statusText || t("status.ready");
  $("overlay-status-dot").className = `dot ${info.isDrawing ? "drawing" : "ready"}`;
  $("queue-badge").textContent = t("s2.queueBadge", { count: info.queueLength || 0 });
  const tabQueuePill = $("tab-queue-pill");
  if (tabQueuePill) {
    const qLen = info.queueLength || 0;
    tabQueuePill.textContent = String(qLen);
    tabQueuePill.classList.toggle("hidden", qLen === 0);
  }

  const pauseBtn = $("pause-animation-btn");
  pauseBtn.disabled = false;
  pauseBtn.textContent = info.animationPaused ? t("s2.resumeLive") : t("s2.pauseLive");
  pauseBtn.classList.toggle("primary", Boolean(info.animationPaused));
  pauseBtn.classList.toggle("secondary-btn", !info.animationPaused);
}

// ---------------------------------------------------------------------------
// 5. BUILT-IN PROCEDURAL SAMPLE PORTRAITS & SIMULATOR
// ---------------------------------------------------------------------------
function createProceduralPortraitDataUrl(variant) {
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 420;
  const ctx = c.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 400, 420);
  if (variant === 0) {
    bg.addColorStop(0, "#f3e5d8");
    bg.addColorStop(1, "#d6bfa9");
  } else if (variant === 1) {
    bg.addColorStop(0, "#dce4ec");
    bg.addColorStop(1, "#aebdca");
  } else {
    bg.addColorStop(0, "#efe1d1");
    bg.addColorStop(1, "#c9ae93");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 400, 420);

  ctx.fillStyle = variant === 0 ? "#4a2e1b" : variant === 1 ? "#1e242b" : "#6b341e";
  ctx.beginPath();
  if (variant === 0) ctx.ellipse(200, 215, 118, 145, 0, 0, Math.PI * 2);
  else if (variant === 1) ctx.ellipse(200, 175, 92, 95, 0, 0, Math.PI * 2);
  else ctx.ellipse(200, 225, 126, 152, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = variant === 0 ? "#8c3b2b" : variant === 1 ? "#293542" : "#2f5d50";
  ctx.beginPath();
  ctx.ellipse(200, 415, 145, 95, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = variant === 1 ? "#c68b67" : "#e0a987";
  ctx.fillRect(172, 275, 56, 70);

  ctx.fillStyle = "rgba(95, 50, 30, 0.35)";
  ctx.beginPath();
  ctx.ellipse(200, 286, 36, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const skinGrad = ctx.createRadialGradient(182, 185, 18, 200, 205, 115);
  if (variant === 1) {
    skinGrad.addColorStop(0, "#e2ab87");
    skinGrad.addColorStop(1, "#b5744e");
  } else {
    skinGrad.addColorStop(0, "#f8d3ba");
    skinGrad.addColorStop(1, "#d49572");
  }
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(200, 205, 78, 98, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(215, 95, 85, 0.22)";
  ctx.beginPath();
  ctx.ellipse(160, 222, 18, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(240, 222, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = variant === 1 ? "#17191c" : "#3b2214";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(152, 174);
  ctx.quadraticCurveTo(170, 166, 186, 173);
  ctx.moveTo(214, 173);
  ctx.quadraticCurveTo(230, 166, 248, 174);
  ctx.stroke();

  [170, 230].forEach((ex) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(ex, 190, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant === 0 ? "#5c3a21" : variant === 1 ? "#2b241f" : "#3a5a40";
    ctx.beginPath();
    ctx.arc(ex, 190, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(ex, 190, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ex - 2, 188, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1f1612";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ex, 191, 14, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  });

  ctx.strokeStyle = "rgba(130, 75, 48, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(198, 192);
  ctx.lineTo(194, 224);
  ctx.quadraticCurveTo(200, 230, 207, 224);
  ctx.stroke();

  ctx.fillStyle = variant === 1 ? "#a85d52" : "#c96862";
  ctx.beginPath();
  ctx.moveTo(174, 250);
  ctx.quadraticCurveTo(200, 243, 226, 250);
  ctx.quadraticCurveTo(200, 268, 174, 250);
  ctx.fill();

  ctx.strokeStyle = "#6e2d29";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(176, 251);
  ctx.quadraticCurveTo(200, 256, 224, 251);
  ctx.stroke();

  ctx.fillStyle = variant === 0 ? "#3d2414" : variant === 1 ? "#181d24" : "#572815";
  ctx.beginPath();
  ctx.moveTo(122, 190);
  ctx.quadraticCurveTo(135, 102, 205, 102);
  ctx.quadraticCurveTo(272, 105, 278, 195);
  ctx.quadraticCurveTo(255, 140, 212, 134);
  ctx.quadraticCurveTo(155, 138, 122, 190);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 220, 185, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(200, 172, 72, Math.PI * 1.15, Math.PI * 1.82);
  ctx.stroke();

  return c.toDataURL("image/png");
}

const SAMPLE_PROFILES = [
  { name: "@Fran_tardencilla", category: "medium", src: "/assets/default-portrait.jpg" },
  { name: "@Leo_Creates", category: "viewer", src: createProceduralPortraitDataUrl(1) },
  { name: "@Maya_Studio", category: "big", src: createProceduralPortraitDataUrl(2) }
];

function setCategoryUI(category) {
  const allowed = ["viewer", "small", "medium", "big", "super_big"];
  selectedCategory = allowed.includes(category) ? category : "medium";
  if ($("tier-category-select")) {
    $("tier-category-select").value = selectedCategory;
  }
}

function renderSampleSelector() {
  const grid = $("sample-grid");
  grid.innerHTML = "";
  SAMPLE_PROFILES.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isSelected =
      selectedSampleIdx === idx && !uploadedDataUrl && !$("avatar-url-input").value.trim();
    btn.className = `sample-card${isSelected ? " selected" : ""}`;
    btn.innerHTML = `<img src="${item.src}" alt="${escapeHtml(item.name)}"><span>${escapeHtml(item.name)}</span>`;
    btn.onclick = () => {
      selectedSampleIdx = idx;
      uploadedDataUrl = null;
      $("avatar-url-input").value = "";
      $("username-input").value = item.name;
      setCategoryUI(item.category);
      renderSampleSelector();
    };
    grid.appendChild(btn);
  });
}

if ($("tier-category-select")) {
  $("tier-category-select").addEventListener("change", (event) => {
    setCategoryUI(event.target.value);
  });
}

$("file-upload").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    uploadedDataUrl = ev.target.result;
    $("avatar-url-input").value = "";
    renderSampleSelector();
  };
  reader.readAsDataURL(file);
});

$("avatar-url-input").addEventListener("input", () => {
  if ($("avatar-url-input").value.trim()) {
    uploadedDataUrl = null;
  }
  renderSampleSelector();
});

const SAMPLE_ROSE_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path d="M60 66 C60 88 58 102 54 112" stroke="#15803d" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M59 86 C42 82 36 72 48 68 C54 66 59 74 59 86 Z" fill="#22c55e" stroke="#14532d" stroke-width="2.5"/><path d="M60 92 C76 88 84 78 72 74 C66 72 60 80 60 92 Z" fill="#22c55e" stroke="#14532d" stroke-width="2.5"/><circle cx="60" cy="46" r="24" fill="#e11d48" stroke="#881337" stroke-width="3"/><path d="M46 44 C48 28 72 28 74 44 C76 58 44 58 46 44 Z" fill="#f43f5e" stroke="#881337" stroke-width="2.5"/><path d="M53 45 C55 36 65 36 67 45 C68 52 52 52 53 45 Z" fill="#fda4af" stroke="#9f1239" stroke-width="2"/></svg>`
  );

const SAMPLE_HEART_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path d="M60 100 C24 76 16 48 32 32 C44 20 56 28 60 38 C64 28 76 20 88 32 C104 48 96 76 60 100 Z" fill="#ec4899" stroke="#9d174d" stroke-width="4"/><circle cx="42" cy="44" r="6" fill="#fbcfe8" opacity="0.8"/><path d="M84 22 L87 30 L95 33 L87 36 L84 44 L81 36 L73 33 L81 30 Z" fill="#fbbf24"/></svg>`
  );

const SAMPLE_GALAXY_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-24 60 60)" fill="none" stroke="#a855f7" stroke-width="8"/><circle cx="60" cy="60" r="22" fill="#3b82f6" stroke="#1e3a8a" stroke-width="3"/><circle cx="52" cy="52" r="7" fill="#93c5fd"/><ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-24 60 60)" fill="none" stroke="#f472b6" stroke-width="3" stroke-dasharray="10 6"/><circle cx="28" cy="34" r="4" fill="#fbbf24"/><circle cx="92" cy="32" r="3.5" fill="#fbbf24"/><circle cx="88" cy="86" r="4.5" fill="#fbbf24"/></svg>`
  );

const SAMPLE_CROWN_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path d="M18 86 L24 38 L46 58 L60 26 L74 58 L96 38 L102 86 Z" fill="#facc15" stroke="#92400e" stroke-width="4" stroke-linejoin="round"/><rect x="18" y="84" width="84" height="14" rx="5" fill="#d97706" stroke="#78350f" stroke-width="3.5"/><circle cx="60" cy="24" r="7" fill="#fef08a" stroke="#92400e" stroke-width="2.5"/><circle cx="24" cy="36" r="5.5" fill="#fef08a" stroke="#92400e" stroke-width="2"/><circle cx="96" cy="36" r="5.5" fill="#fef08a" stroke="#92400e" stroke-width="2"/><circle cx="60" cy="70" r="6" fill="#ef4444"/></svg>`
  );

const SAMPLE_DOUGHNUT_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="42" fill="#d97706" stroke="#78350f" stroke-width="4"/><path d="M22 56 C26 30 44 20 60 20 C78 20 96 32 98 54 C94 64 84 58 78 66 C72 72 64 62 56 68 C48 74 38 62 30 66 C24 68 20 62 22 56 Z" fill="#f472b6" stroke="#be185d" stroke-width="3"/><circle cx="60" cy="60" r="15" fill="#fdfbf7" stroke="#78350f" stroke-width="3.5"/><rect x="40" y="34" width="9" height="4" rx="2" transform="rotate(-25 44 36)" fill="#fde047"/><rect x="68" y="32" width="9" height="4" rx="2" transform="rotate(20 72 34)" fill="#38bdf8"/><rect x="80" y="48" width="9" height="4" rx="2" transform="rotate(-15 84 50)" fill="#4ade80"/><rect x="34" y="48" width="9" height="4" rx="2" transform="rotate(35 38 50)" fill="#ffffff"/></svg>`
  );

const SAMPLE_MONEY_GUN_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect x="20" y="44" width="66" height="28" rx="8" fill="#ef4444" stroke="#7f1d1d" stroke-width="4"/><path d="M36 72 L28 100 L48 100 L54 72 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="3.5"/><rect x="78" y="34" width="24" height="14" rx="3" transform="rotate(-18 90 41)" fill="#22c55e" stroke="#14532d" stroke-width="2.5"/><rect x="82" y="54" width="24" height="14" rx="3" transform="rotate(14 94 61)" fill="#4ade80" stroke="#14532d" stroke-width="2.5"/><text x="90" y="44" font-size="10" font-weight="bold" fill="#14532d" text-anchor="middle">$</text></svg>`
  );

const SAMPLE_PERFUME_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect x="46" y="18" width="28" height="14" rx="4" fill="#fbbf24" stroke="#78350f" stroke-width="3"/><rect x="52" y="32" width="16" height="10" fill="#d97706" stroke="#78350f" stroke-width="2.5"/><rect x="30" y="42" width="60" height="62" rx="16" fill="#f9a8d4" stroke="#9d174d" stroke-width="3.5"/><rect x="40" y="56" width="40" height="32" rx="6" fill="#fff1f2" stroke="#be185d" stroke-width="2"/><circle cx="60" cy="72" r="7" fill="#ec4899"/><circle cx="88" cy="24" r="3" fill="#fde047"/><circle cx="96" cy="34" r="2.5" fill="#fde047"/></svg>`
  );

const SAMPLE_PAPER_CRANE_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><polygon points="16,58 58,46 44,82" fill="#38bdf8" stroke="#0369a1" stroke-width="3" stroke-linejoin="round"/><polygon points="58,46 104,34 74,78" fill="#7dd3fc" stroke="#0369a1" stroke-width="3" stroke-linejoin="round"/><polygon points="44,82 58,46 74,78 60,96" fill="#e0f2fe" stroke="#0369a1" stroke-width="3" stroke-linejoin="round"/><polygon points="16,58 26,38 36,52" fill="#0ea5e9" stroke="#0369a1" stroke-width="2.5" stroke-linejoin="round"/><polygon points="104,34 112,26 96,38" fill="#0284c7"/></svg>`
  );

const SAMPLE_SUNGLASSES_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path d="M12 50 L108 50" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/><rect x="14" y="46" width="40" height="30" rx="10" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/><rect x="66" y="46" width="40" height="30" rx="10" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/><path d="M54 56 Q60 50 66 56" fill="none" stroke="#f59e0b" stroke-width="4"/><line x1="22" y1="54" x2="34" y2="68" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/><line x1="74" y1="54" x2="86" y2="68" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/></svg>`
  );

const SAMPLE_CORGI_GIFT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><polygon points="26,52 18,18 48,34" fill="#f59e0b" stroke="#78350f" stroke-width="3.5" stroke-linejoin="round"/><polygon points="94,52 102,18 72,34" fill="#f59e0b" stroke="#78350f" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="60" cy="68" rx="38" ry="32" fill="#f59e0b" stroke="#78350f" stroke-width="3.5"/><ellipse cx="60" cy="76" rx="24" ry="20" fill="#fffbeb"/><circle cx="46" cy="62" r="5" fill="#1c1917"/><circle cx="74" cy="62" r="5" fill="#1c1917"/><ellipse cx="60" cy="73" rx="6.5" ry="4.5" fill="#1c1917"/><path d="M52 82 Q60 90 68 82" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/></svg>`
  );

const SIM_GIFT_CATALOG = {
  rose: { giftName: "Rose", giftPictureUrl: SAMPLE_ROSE_GIFT, unitCoins: 1 },
  finger_heart: { giftName: "Finger Heart", giftPictureUrl: SAMPLE_HEART_GIFT, unitCoins: 5 },
  perfume: { giftName: "Perfume", giftPictureUrl: SAMPLE_PERFUME_GIFT, unitCoins: 20 },
  doughnut: { giftName: "Doughnut", giftPictureUrl: SAMPLE_DOUGHNUT_GIFT, unitCoins: 30 },
  paper_crane: { giftName: "Paper Crane", giftPictureUrl: SAMPLE_PAPER_CRANE_GIFT, unitCoins: 99 },
  hand_hearts: { giftName: "Hand Hearts", giftPictureUrl: SAMPLE_HEART_GIFT, unitCoins: 100 },
  sunglasses: { giftName: "Sunglasses", giftPictureUrl: SAMPLE_SUNGLASSES_GIFT, unitCoins: 199 },
  corgi: { giftName: "Corgi", giftPictureUrl: SAMPLE_CORGI_GIFT, unitCoins: 299 },
  money_gun: { giftName: "Money Gun", giftPictureUrl: SAMPLE_MONEY_GUN_GIFT, unitCoins: 500 },
  galaxy: { giftName: "Galaxy", giftPictureUrl: SAMPLE_GALAXY_GIFT, unitCoins: 1000 }
};

function getTierNameForCoins(coins) {
  if (coins >= 500) return t("tier.super_big.label");
  if (coins >= 100) return t("tier.big.label");
  if (coins >= 20) return t("tier.medium.label");
  if (coins >= 1) return t("tier.small.label");
  return t("tier.viewer.short");
}

function updateSimGiftPreview() {
  const selectEl = $("sim-gift-select");
  const qtyEl = $("sim-gift-qty");
  const previewEl = $("sim-gift-preview");
  if (!selectEl || !qtyEl || !previewEl) return;
  const item = SIM_GIFT_CATALOG[selectEl.value] || SIM_GIFT_CATALOG.rose;
  const qty = Math.max(1, Math.min(999, Math.round(Number(qtyEl.value) || 1)));
  const total = qty * item.unitCoins;
  previewEl.textContent = t("s3.giftPreview", {
    qty,
    gift: item.giftName,
    total: total.toLocaleString(),
    tier: getTierNameForCoins(total)
  });
}

if ($("sim-gift-select")) {
  $("sim-gift-select").addEventListener("change", updateSimGiftPreview);
}
if ($("sim-gift-qty")) {
  $("sim-gift-qty").addEventListener("input", updateSimGiftPreview);
}
updateSimGiftPreview();

const SIM_GIFT_PRESETS = {
  small: { giftName: "Rose", giftPictureUrl: SAMPLE_ROSE_GIFT, score: 10 },
  medium: { giftName: "Doughnut", giftPictureUrl: SAMPLE_DOUGHNUT_GIFT, score: 30 },
  big: { giftName: "Hand Hearts", giftPictureUrl: SAMPLE_HEART_GIFT, score: 199 },
  super_big: { giftName: "Money Gun", giftPictureUrl: SAMPLE_MONEY_GUN_GIFT, score: 500 }
};

function emitSimulatedPerson({ username, userId, avatarUrl, category }) {
  if (category === "viewer") {
    socket.emit("simulate:event", {
      type: "join",
      data: { username, userId, avatarUrl }
    });
    return;
  }
  const preset = SIM_GIFT_PRESETS[category] || SIM_GIFT_PRESETS.small;
  socket.emit("simulate:event", {
    type: "gift",
    data: {
      username,
      userId,
      avatarUrl,
      giftCategory: category,
      giftName: preset.giftName,
      giftPictureUrl: preset.giftPictureUrl,
      quantity: 1,
      score: preset.score
    }
  });
}

$("draw-now-btn").onclick = () => {
  const customUrl = $("avatar-url-input").value.trim();
  const avatarUrl = customUrl || uploadedDataUrl || SAMPLE_PROFILES[selectedSampleIdx].src;
  const rawName = ($("username-input").value.trim() || "@Fran_tardencilla").replace(/^@/, "");
  emitSimulatedPerson({
    username: rawName,
    userId: rawName.toLowerCase(),
    avatarUrl,
    category: selectedCategory
  });
};

if ($("sim-send-gift-btn")) {
  $("sim-send-gift-btn").onclick = () => {
    const user = getSelectedSimUser();
    const key = $("sim-gift-select")?.value || "rose";
    const item = SIM_GIFT_CATALOG[key] || SIM_GIFT_CATALOG.rose;
    const qty = Math.max(1, Math.min(999, Math.round(Number($("sim-gift-qty")?.value) || 1)));
    socket.emit("simulate:event", {
      type: "gift",
      data: {
        ...user,
        giftName: item.giftName,
        giftPictureUrl: item.giftPictureUrl,
        quantity: qty,
        score: item.unitCoins
      }
    });
  };
}

if ($("sim-stack-test-btn")) {
  $("sim-stack-test-btn").onclick = () => {
    const user = getSelectedSimUser();
    // Queue a viewer first so the overlay is busy while the stacked gifts merge in queue
    emitSimulatedPerson({
      username: "Leo_Creates",
      userId: "leo_creates",
      avatarUrl: SAMPLE_PROFILES[1].src,
      category: "viewer"
    });
    setTimeout(() => {
      socket.emit("simulate:event", {
        type: "gift",
        data: {
          ...user,
          giftName: SIM_GIFT_CATALOG.rose.giftName,
          giftPictureUrl: SIM_GIFT_CATALOG.rose.giftPictureUrl,
          quantity: 8,
          score: SIM_GIFT_CATALOG.rose.unitCoins
        }
      });
    }, 120);
    setTimeout(() => {
      socket.emit("simulate:event", {
        type: "gift",
        data: {
          ...user,
          giftName: SIM_GIFT_CATALOG.doughnut.giftName,
          giftPictureUrl: SIM_GIFT_CATALOG.doughnut.giftPictureUrl,
          quantity: 7,
          score: SIM_GIFT_CATALOG.doughnut.unitCoins
        }
      });
    }, 320);
  };
}

$("simulate-burst-btn").onclick = () => {
  emitSimulatedPerson({
    username: "Leo_Creates",
    userId: "leo_creates",
    avatarUrl: SAMPLE_PROFILES[1].src,
    category: "viewer"
  });
  emitSimulatedPerson({
    username: "Maya_Studio",
    userId: "maya_studio",
    avatarUrl: SAMPLE_PROFILES[2].src,
    category: "small"
  });
  emitSimulatedPerson({
    username: "Aria_Vibes_VIP",
    userId: "aria_vibes_vip",
    avatarUrl: SAMPLE_PROFILES[0].src,
    category: "big"
  });
};

const SIM_BATCH_NAME_POOL = [
  "Leo_Creates",
  "Maya_Studio",
  "Noah_Sketch",
  "Aria_Vibes_VIP",
  "Luna_Legend",
  "Mateo_Draw",
  "Sofia_Art",
  "Diego_Live",
  "Camila_Ink",
  "Lucas_Glow",
  "Valentina_FX",
  "Gael_Sketch",
  "Elena_Color",
  "Thiago_VIP",
  "Isabella_Pro"
];
let simBatchCounter = 0;

function getSimBatchCount({ clampInput = false } = {}) {
  const input = $("simulate-batch-count");
  const parsed = Math.round(Number(input?.value));
  const count = Number.isFinite(parsed) && parsed > 0 ? Math.max(1, Math.min(50, parsed)) : 5;
  if (clampInput && input && String(count) !== String(input.value)) {
    input.value = String(count);
  }
  return count;
}

function updateSimBatchButtonLabel() {
  const btn = $("simulate-five-btn");
  if (!btn) return;
  const count = getSimBatchCount();
  btn.textContent = count === 1 ? t("s3.addUserOne") : t("s3.addUsers", { count });
}

if ($("simulate-batch-count")) {
  $("simulate-batch-count").addEventListener("input", updateSimBatchButtonLabel);
  $("simulate-batch-count").addEventListener("change", () => {
    getSimBatchCount({ clampInput: true });
    updateSimBatchButtonLabel();
  });
}
updateSimBatchButtonLabel();

$("simulate-five-btn").onclick = () => {
  const mode = $("simulate-five-type")?.value || "all_tiers";
  const count = getSimBatchCount({ clampInput: true });
  updateSimBatchButtonLabel();
  const allTierOrder = ["viewer", "small", "medium", "big", "super_big"];

  for (let idx = 0; idx < count; idx++) {
    const seq = simBatchCounter++;
    const baseName = SIM_BATCH_NAME_POOL[seq % SIM_BATCH_NAME_POOL.length];
    const cycle = Math.floor(seq / SIM_BATCH_NAME_POOL.length);
    const username = cycle === 0 ? baseName : `${baseName}_${cycle + 1}`;
    const avatarUrl = SAMPLE_PROFILES[seq % SAMPLE_PROFILES.length].src;
    const category = mode === "all_tiers" ? allTierOrder[idx % allTierOrder.length] : mode;

    emitSimulatedPerson({
      username,
      userId: username.toLowerCase(),
      avatarUrl,
      category
    });
  }
};

function getSelectedSimUser() {
  const customUrl = $("avatar-url-input").value.trim();
  const avatarUrl = customUrl || uploadedDataUrl || SAMPLE_PROFILES[selectedSampleIdx].src;
  const rawName = ($("username-input").value.trim() || "@Fran_tardencilla").replace(/^@/, "");
  return {
    username: rawName,
    userId: rawName.toLowerCase(),
    avatarUrl
  };
}

$("simulate-like-btn").onclick = () => {
  const user = getSelectedSimUser();
  socket.emit("simulate:event", {
    type: "like",
    data: {
      ...user,
      likeCount: 15
    }
  });
};

$("simulate-chat-btn").onclick = () => {
  const user = getSelectedSimUser();
  socket.emit("simulate:event", {
    type: "chat",
    data: {
      ...user,
      comment: "¡Qué tuanis el dibujo! 🔥"
    }
  });
};

$("simulate-share-btn").onclick = () => {
  const user = getSelectedSimUser();
  socket.emit("simulate:event", {
    type: "share",
    data: user
  });
};

$("end-round-award-btn").onclick = () => {
  socket.emit("leaderboard:reset", { awardTop3: true });
};

$("test-top3-sound-btn").onclick = () => {
  if (!overlayConfig.soundEnabled) {
    pushConfigPatch({ soundEnabled: true });
    $("sound-toggle-btn").textContent = "ASMR: On";
  }
  socket.emit("overlay:command", { action: "test-top3-sound" });
};

$("reset-leaderboard-btn").onclick = () => {
  socket.emit("leaderboard:reset", { awardTop3: false });
};

$("reset").onclick = () => {
  if (confirm("Reset all joins, gifts, and event history?")) {
    socket.emit("reset:state");
  }
};

// ---------------------------------------------------------------------------
// 6. TABLES & EVENT MONITOR
// ---------------------------------------------------------------------------
function makeFallbackAvatar(username) {
  const clean = String(username || "I").trim() || "I";
  const initial = clean.slice(0, 1).toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="60" font-weight="700">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function formatTime(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return "";
  }
}

function formatEvent(event) {
  const guest = t("event.guest");
  switch (event.type) {
    case "join":
      return t("event.join", { user: event.viewer?.username || guest });
    case "like":
      return t("event.like", {
        user: event.viewer?.username || guest,
        count: event.likeCount || 1,
        points: Number(event.points || 0).toLocaleString()
      });
    case "chat":
      return t("event.chat", {
        user: event.viewer?.username || guest,
        comment: event.comment ? ` "${event.comment}"` : "",
        points: Number(event.points || 0).toLocaleString()
      });
    case "share":
      return t("event.share", {
        user: event.viewer?.username || guest,
        points: Number(event.points || 0).toLocaleString()
      });
    case "top3_reward": {
      const catKey = event.category ? `tier.${event.category}.label` : "tier.small.label";
      return t("event.top3Reward", {
        rank: event.rank || 1,
        user: event.viewer?.username || guest,
        points: Number(event.points || 0).toLocaleString(),
        category: t(catKey)
      });
    }
    case "gift": {
      const catKey = event.gift?.category ? `tier.${event.gift.category}.label` : null;
      const catLabel = catKey ? t(catKey) : event.gift?.categoryLabel || "Gift";
      return t("event.gift", {
        category: catLabel,
        user: event.viewer?.username || guest,
        qty: event.gift?.quantity || 1,
        gift: event.gift?.name || "Gift",
        coins: Number(event.gift?.score || 0).toLocaleString()
      });
    }
    case "system":
      return event.message || t("event.systemFallback");
    default:
      return `${event.type}`;
  }
}

function renderAvatar(avatarUrl, username) {
  const src = avatarUrl || makeFallbackAvatar(username);
  return `<img class="avatar-thumb" src="${escapeHtml(src)}" alt="" loading="lazy">`;
}

function renderEventFeed() {
  const feed = $("event-feed");
  if (!eventHistory.length) {
    feed.className = "event-feed empty";
    feed.textContent = t("s5.noEvents");
    return;
  }

  feed.className = "event-feed";
  feed.innerHTML = eventHistory
    .slice(0, 60)
    .map(
      (ev) =>
        `<div class="event-row type-${escapeHtml(ev.type)}"><span class="event-time">${escapeHtml(formatTime(ev.at))}</span><span class="event-text">${escapeHtml(formatEvent(ev))}</span></div>`
    )
    .join("");
}

function renderLiveTables(state) {
  if (!state) return;
  lastLiveState = state;
  const joins = state.joins || [];
  const gifters = state.gifters || [];

  $("viewer-count").textContent = state.viewerCount || 0;
  $("join-count").textContent = joins.length;
  $("gifter-count").textContent = gifters.length;

  $("join-table").className = "table" + (joins.length ? "" : " empty");
  $("join-table").innerHTML = joins.length
    ? `<div class="table-row head join-row"><span>${escapeHtml(t("s4.colViewer"))}</span><span>${escapeHtml(t("s4.colJoined"))}</span></div>` +
      joins
        .slice(0, 12)
        .map(
          (j) =>
            `<div class="table-row join-row"><span class="user-cell">${renderAvatar(j.avatarUrl, j.username)}<span>${escapeHtml(j.username)}</span></span><span class="muted">${escapeHtml(formatTime(j.joinedAt))}</span></div>`
        )
        .join("")
    : escapeHtml(t("s4.noJoins"));

  $("gifter-table").className = "table" + (gifters.length ? "" : " empty");
  $("gifter-table").innerHTML = gifters.length
    ? `<div class="table-row head"><span>${escapeHtml(t("s4.colGifter"))}</span><span>${escapeHtml(t("s4.colGifts"))}</span><span>${escapeHtml(t("s4.colPoints"))}</span></div>` +
      gifters
        .map(
          (g) =>
            `<div class="table-row"><span class="user-cell">${renderAvatar(g.avatarUrl, g.username)}<span>${escapeHtml(g.username)}</span></span><span>${g.gifts}</span><span>${Number(g.score).toLocaleString()}</span></div>`
        )
        .join("")
    : escapeHtml(t("s4.noGifts"));
}

// ---------------------------------------------------------------------------
// 7. SOCKET.IO SYNC
// ---------------------------------------------------------------------------
socket.on("connect", () => {
  lastServerConnected = true;
  renderServerPill();
  socket.emit("request:state");
  pushTikTokPrefs();

  const savedCal = loadSavedCalibration();
  const initialPatch = {
    ...(savedCal || {}),
    language: overlayConfig.language || initialLang
  };
  socket.emit("overlay:config:update", initialPatch);
});

socket.on("disconnect", () => {
  lastServerConnected = false;
  renderServerPill();
});

socket.on("tiktok:status", (info) => renderTikTokStatus(info));
socket.on("tiktok:profiles", (payload) => handleTikTokProfilesUpdate(payload));
socket.on("overlay:config", (cfg) => syncConfigUI(cfg));
socket.on("overlay:status", (info) => renderOverlayStatus(info));

socket.on("events:history", (history) => {
  eventHistory = Array.isArray(history) ? history : [];
  renderEventFeed();
});

socket.on("live:event", (event) => {
  eventHistory.unshift(event);
  if (eventHistory.length > 80) eventHistory = eventHistory.slice(0, 80);
  renderEventFeed();
});

socket.on("state:update", (state) => renderLiveTables(state));

// Initial UI setup
renderSampleSelector();
setCategoryUI("medium");
applyControlLanguage(initialLang, { broadcast: false });
